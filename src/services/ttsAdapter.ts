import { logStart, logEnd, logError, generateRequestId } from '@/utils/logger';
import { parseHttpError, isTimeoutError, createTimeoutError, createUnknownError } from '@/utils/errors';

export interface TtsRequest {
  text: string;
  speaker: string;
  uid: string;
}

export interface TtsResponse {
  audioUri: string;
  audioSize?: number;
}

export interface TtsAdapter {
  synthesize(request: TtsRequest): Promise<TtsResponse>;
}

const TTS_API_KEY = process.env.TTS_API_KEY;
const TTS_API_URL = process.env.TTS_API_URL || 'https://openspeech.bytedance.com/api/v3/tts/create';
const TTS_PROVIDER = 'seed-audio-1.0' as const;
const TIMEOUT = parseInt(process.env.API_TIMEOUT_TTS || '30000', 10);
// 没有 API Key 时自动启用 Mock 模式
const USE_MOCK_MODE = !TTS_API_KEY || process.env.TTS_USE_MOCK === 'true';

// 模拟适配器：无凭据时返回空，前端会跳过语音按钮渲染
export class MockTtsAdapter implements TtsAdapter {
  async synthesize(_request: TtsRequest): Promise<TtsResponse> {
    const requestId = generateRequestId();
    const startTime = Date.now();

    try {
      logStart('tts', 'mock', requestId);

      // 模拟网络延迟
      await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 500));

      const duration = Date.now() - startTime;
      logEnd('tts', 'mock', requestId, duration, 200);

      // 返回空音频 URL，前端 ChatContext 会检测 audioUri 为空时不显示语音按钮
      return { audioUri: '', audioSize: 0 };
    } catch (error) {
      const duration = Date.now() - startTime;
      const unknownErr = createUnknownError(error);
      logError('tts', 'mock', requestId, unknownErr.message, duration);
      throw new Error(unknownErr.message);
    }
  }
}

// 火山引擎 Doubao 音频生成 1.0 请求体
interface VolcanoAudioGenRequest {
  model: string;
  text_prompt: string;
  references: Array<{ speaker: string }>;
  audio_config: {
    format: string;
    sample_rate: number;
    speech_rate?: number;
    loudness_rate?: number;
    pitch_rate?: number;
  };
}

// 火山引擎响应体
interface VolcanoAudioGenResponse {
  code: number;
  message: string;
  audio: string; // base64 编码的音频
  duration?: number;
  original_duration?: number;
  url?: string;
}

export class VolcanoAudioGenAdapter implements TtsAdapter {
  async synthesize(request: TtsRequest): Promise<TtsResponse> {
    const requestId = generateRequestId();
    const startTime = Date.now();

    try {
      logStart('tts', TTS_PROVIDER, requestId);

      if (!TTS_API_KEY) {
        throw new Error('Missing TTS_API_KEY');
      }

      // 构建 Doubao 音频生成 1.0 请求
      const volcRequest: VolcanoAudioGenRequest = {
        model: 'seed-audio-1.0',
        text_prompt: request.text,
        references: [
          { speaker: request.speaker },
        ],
        audio_config: {
          format: 'mp3',
          sample_rate: 24000,
          speech_rate: 0,
          loudness_rate: 0,
          pitch_rate: 0,
        },
      };

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), TIMEOUT);

      const response = await fetch(TTS_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Api-Key': TTS_API_KEY,
          'X-Api-Request-Id': requestId,
        },
        body: JSON.stringify(volcRequest),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const duration = Date.now() - startTime;

      if (!response.ok) {
        const error = parseHttpError(response.status);
        logError('tts', TTS_PROVIDER, requestId, error.message, duration);
        throw new Error(error.message);
      }

      const data: VolcanoAudioGenResponse = await response.json();

      // 业务层错误码处理
      // 注意：成功响应里可能没有 code 字段（undefined），只有出错时才会返回非0的 code
      // 所以只有当 code 字段存在且不为0时，才算业务失败
      if (data.code !== undefined && data.code !== 0) {
        const errMsg = `Volcano TTS business error: code=${data.code}, message=${data.message}`;
        logError('tts', TTS_PROVIDER, requestId, errMsg, duration);
        throw new Error(errMsg);
      }

      if (!data.audio) {
        const errMsg = 'Volcano TTS returned empty audio data';
        logError('tts', TTS_PROVIDER, requestId, errMsg, duration);
        throw new Error(errMsg);
      }

      // base64 音频转 data URI，前端可直接播放
      const audioUri = `data:audio/mp3;base64,${data.audio}`;
      const audioSize = Math.ceil((data.audio.length * 3) / 4);

      logEnd('tts', TTS_PROVIDER, requestId, duration, response.status);

      return { audioUri, audioSize };
    } catch (error) {
      const duration = Date.now() - startTime;

      if (isTimeoutError(error)) {
        const timeoutErr = createTimeoutError();
        logError('tts', TTS_PROVIDER, requestId, timeoutErr.message, duration);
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

      console.error(`[TtsAdapter] Detailed error info:`, {
        url: TTS_API_URL,
        hasApiKey: !!TTS_API_KEY,
        model: 'seed-audio-1.0',
        speaker: request.speaker,
        error: errorDetails,
      });

      const unknownErr = createUnknownError(error);
      logError('tts', TTS_PROVIDER, requestId, `${unknownErr.message} - ${errorDetails}`, duration);
      throw new Error(unknownErr.message);
    }
  }
}

export const createTtsAdapter = (): TtsAdapter => {
  if (USE_MOCK_MODE) {
    console.log('[TtsAdapter] Using mock mode for TTS (no TTS_API_KEY configured)');
    return new MockTtsAdapter();
  }
  return new VolcanoAudioGenAdapter();
};
