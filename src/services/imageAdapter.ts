import { logStart, logEnd, logError, generateRequestId } from '@/utils/logger';
import { parseHttpError, isTimeoutError, createTimeoutError, createUnknownError } from '@/utils/errors';

export interface ImageRequest {
  prompt: string;
  uid: string;
}

export interface ImageResponse {
  imageUri: string;
}

export interface ImageAdapter {
  generate(request: ImageRequest): Promise<ImageResponse>;
}

const IMAGE_API_KEY = process.env.IMAGE_API_KEY;
const IMAGE_API_URL = process.env.IMAGE_API_URL;
const IMAGE_MODEL = process.env.IMAGE_MODEL;
const TIMEOUT = parseInt(process.env.API_TIMEOUT_IMAGE || '50000', 10);
const USE_MOCK_MODE = !IMAGE_API_KEY || !IMAGE_API_URL || process.env.USE_MOCK_MODE === 'true';

// 模拟图片URL（使用占位图片服务）
const mockImages = [
  'https://neeko-copilot.bytedance.net/api/text_to_image?prompt=anime%20boy%20gentle%20smile%20white%20shirt%20warm%20lighting%20cozy%20room&image_size=portrait_4_3',
  'https://neeko-copilot.bytedance.net/api/text_to_image?prompt=anime%20boy%20reading%20book%20cafe%20sunlight%20window&image_size=portrait_4_3',
  'https://neeko-copilot.bytedance.net/api/text_to_image?prompt=anime%20boy%20playing%20guitar%20music%20studio%20warm%20tones&image_size=portrait_4_3',
  'https://neeko-copilot.bytedance.net/api/text_to_image?prompt=anime%20boy%20walking%20park%20autumn%20leaves%20sunset&image_size=portrait_4_3',
  'https://neeko-copilot.bytedance.net/api/text_to_image?prompt=anime%20boy%20cooking%20kitchen%20apron%20warm%20light&image_size=portrait_4_3',
];

// 模拟适配器
export class MockImageAdapter implements ImageAdapter {
  async generate(_request: ImageRequest): Promise<ImageResponse> {
    const requestId = generateRequestId();
    const startTime = Date.now();

    try {
      logStart('image', 'mock', requestId);

      // 模拟网络延迟
      await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 2000));

      const imageUri = mockImages[Math.floor(Math.random() * mockImages.length)];

      const duration = Date.now() - startTime;
      logEnd('image', 'mock', requestId, duration, 200);

      return { imageUri };
    } catch (error) {
      const duration = Date.now() - startTime;
      const unknownErr = createUnknownError(error);
      logError('image', 'mock', requestId, unknownErr.message, duration);
      throw new Error(unknownErr.message);
    }
  }
}

// 火山引擎ARK适配器
interface VolcEngineRequest {
  model: string;
  prompt: string;
  response_format: string;
  size: string;
  stream: boolean;
  watermark: boolean;
}

interface VolcEngineImageData {
  url: string;
  size: string;
}

interface VolcEngineResponse {
  model: string;
  created: number;
  data: VolcEngineImageData[];
  usage: {
    generated_images: number;
    output_tokens: number;
    total_tokens: number;
  };
}

export class VolcEngineImageAdapter implements ImageAdapter {
  async generate(request: ImageRequest): Promise<ImageResponse> {
    const requestId = generateRequestId();
    const startTime = Date.now();

    try {
      logStart('image', 'doubao-seedream-5-0-260128', requestId);

      if (!IMAGE_API_KEY || !IMAGE_API_URL || !IMAGE_MODEL) {
        throw new Error('Missing API configuration');
      }

      const volcRequest: VolcEngineRequest = {
        model: IMAGE_MODEL,
        prompt: request.prompt,
        response_format: 'url',
        size: '2K',
        stream: false,
        watermark: false,
      };

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), TIMEOUT);

      const response = await fetch(IMAGE_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${IMAGE_API_KEY}`,
        },
        body: JSON.stringify(volcRequest),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const duration = Date.now() - startTime;

      if (!response.ok) {
        const error = parseHttpError(response.status);
        logError('image', 'doubao-seedream-5-0-260128', requestId, error.message, duration);
        throw new Error(error.message);
      }

      const data: VolcEngineResponse = await response.json();
      const imageUri = data.data[0]?.url || '';

      if (!imageUri) {
        const errorMsg = 'Image generation returned empty result';
        logError('image', 'doubao-seedream-5-0-260128', requestId, errorMsg, duration);
        throw new Error(errorMsg);
      }

      logEnd('image', 'doubao-seedream-5-0-260128', requestId, duration, response.status);

      return { imageUri };
    } catch (error) {
      const duration = Date.now() - startTime;

      if (isTimeoutError(error)) {
        const timeoutErr = createTimeoutError();
        logError('image', 'doubao-seedream-5-0-260128', requestId, timeoutErr.message, duration);
        throw new Error(timeoutErr.message);
      }

      let errorDetails = '';
      if (error instanceof Error) {
        errorDetails = `Error: ${error.message}. Stack: ${error.stack?.substring(0, 500)}`;
      } else if (typeof error === 'object' && error !== null) {
        errorDetails = JSON.stringify(error);
      } else {
        errorDetails = String(error);
      }

      console.error(`[ImageAdapter] Detailed error info:`, {
        url: IMAGE_API_URL,
        hasApiKey: !!IMAGE_API_KEY,
        hasModel: !!IMAGE_MODEL,
        error: errorDetails,
      });

      const unknownErr = createUnknownError(error);
      logError('image', 'doubao-seedream-5-0-260128', requestId, `${unknownErr.message} - ${errorDetails}`, duration);
      throw new Error(unknownErr.message);
    }
  }
}

export const createImageAdapter = (): ImageAdapter => {
  if (USE_MOCK_MODE) {
    console.log('[ImageAdapter] Using mock mode for image generation');
    return new MockImageAdapter();
  }
  return new VolcEngineImageAdapter();
};