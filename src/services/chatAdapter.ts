import { logStart, logEnd, logError, generateRequestId } from '@/utils/logger';
import { parseHttpError, isTimeoutError, createTimeoutError, createUnknownError } from '@/utils/errors';

export interface ChatRequest {
  systemPrompt: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface ChatResponse {
  reply: string;
}

export interface ChatAdapter {
  chat(request: ChatRequest): Promise<ChatResponse>;
}

const CHAT_API_KEY = process.env.CHAT_API_KEY;
const CHAT_API_URL = process.env.CHAT_API_URL;
const CHAT_MODEL = process.env.CHAT_MODEL;
const TIMEOUT = parseInt(process.env.API_TIMEOUT_CHAT || '25000', 10);
const USE_MOCK_MODE = !CHAT_API_KEY || !CHAT_API_URL || process.env.USE_MOCK_MODE === 'true';

// 模拟回复数据
const mockReplies = [
  '你好呀～今天心情怎么样？',
  '我也很想你呢～',
  '外面天气很好，要不要一起出去走走？',
  '哈哈，你真可爱～',
  '好的呀，我都听你的～',
  '[IMAGE: 坐在咖啡馆里，阳光透过窗户洒进来，手里拿着一本书，温柔地微笑着]今天在咖啡馆看书，突然想到你了～',
  '嗯，我在呢～',
  '工作辛苦了，记得休息一下哦～',
  '晚上想吃什么？我来做给你～',
];

// 模拟适配器
export class MockChatAdapter implements ChatAdapter {
  async chat(request: ChatRequest): Promise<ChatResponse> {
    const requestId = generateRequestId();
    const startTime = Date.now();

    try {
      logStart('chat', 'mock', requestId);

      await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));

      const userMessage = request.messages[request.messages.length - 1]?.content || '';
      
      let reply = mockReplies[Math.floor(Math.random() * mockReplies.length)];
      
      if (userMessage.includes('你好') || userMessage.includes('嗨') || userMessage.includes('hello')) {
        reply = '你好呀～很高兴见到你！';
      } else if (userMessage.includes('想你') || userMessage.includes('喜欢你')) {
        reply = '我也很想你呢～[IMAGE: 看着镜头微笑，背景是温馨的房间，穿着白色衬衫]';
      } else if (userMessage.includes('吃饭') || userMessage.includes('饿')) {
        reply = '要不要一起去吃好吃的？我知道一家不错的餐厅～';
      } else if (userMessage.includes('晚安') || userMessage.includes('睡觉')) {
        reply = '晚安～做个好梦，梦里也要有我哦～';
      }

      const duration = Date.now() - startTime;
      logEnd('chat', 'mock', requestId, duration, 200);

      return { reply };
    } catch (error) {
      const duration = Date.now() - startTime;
      const unknownErr = createUnknownError(error);
      logError('chat', 'mock', requestId, unknownErr.message, duration);
      throw new Error(unknownErr.message);
    }
  }
}

// 火山引擎ARK适配器
interface ArkMessageContent {
  type: 'input_text';
  text: string;
}

interface ArkInputItem {
  role: 'user' | 'assistant' | 'system';
  content: ArkMessageContent[];
}

interface ArkRequest {
  model: string;
  input: ArkInputItem[];
}

interface ArkOutputItem {
  type: string;
  role?: string;
  content?: Array<{
    type: string;
    text: string;
  }>;
}

interface ArkResponse {
  output: ArkOutputItem[];
  status: string;
}

export class ArkChatAdapter implements ChatAdapter {
  async chat(request: ChatRequest): Promise<ChatResponse> {
    const requestId = generateRequestId();
    const startTime = Date.now();

    try {
      logStart('chat', 'doubao-seed-2-0-pro-260215', requestId);

      if (!CHAT_API_KEY || !CHAT_API_URL || !CHAT_MODEL) {
        throw new Error('Missing API configuration');
      }

      // 构建火山引擎ARK格式的请求
      const arkInput: ArkInputItem[] = [];

      // 添加系统提示词
      if (request.systemPrompt) {
        arkInput.push({
          role: 'system',
          content: [{ type: 'input_text', text: request.systemPrompt }],
        });
      }

      // 添加对话历史
      for (const msg of request.messages) {
        arkInput.push({
          role: msg.role === 'user' ? 'user' : 'assistant',
          content: [{ type: 'input_text', text: msg.content }],
        });
      }

      const arkRequest: ArkRequest = {
        model: CHAT_MODEL,
        input: arkInput,
      };

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), TIMEOUT);

      const response = await fetch(CHAT_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${CHAT_API_KEY}`,
        },
        body: JSON.stringify(arkRequest),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const duration = Date.now() - startTime;

      if (!response.ok) {
        const error = parseHttpError(response.status);
        logError('chat', 'doubao-seed-2-0-pro-260215', requestId, error.message, duration);
        throw new Error(error.message);
      }

      const data: ArkResponse = await response.json();

      // 从响应中提取消息内容
      const messageOutput = data.output.find(item => item.type === 'message' && item.role === 'assistant');
      const reply = messageOutput?.content?.find(contentItem => contentItem.type === 'output_text')?.text || '';

      if (!reply) {
        throw new Error('Empty response from API');
      }

      logEnd('chat', 'doubao-seed-2-0-pro-260215', requestId, duration, response.status);

      return { reply };
    } catch (error) {
      const duration = Date.now() - startTime;

      if (isTimeoutError(error)) {
        const timeoutErr = createTimeoutError();
        logError('chat', 'doubao-seed-2-0-pro-260215', requestId, timeoutErr.message, duration);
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

      console.error(`[ChatAdapter] Detailed error info:`, {
        url: CHAT_API_URL,
        hasApiKey: !!CHAT_API_KEY,
        hasModel: !!CHAT_MODEL,
        error: errorDetails,
      });

      const unknownErr = createUnknownError(error);
      logError('chat', 'doubao-seed-2-0-pro-260215', requestId, `${unknownErr.message} - ${errorDetails}`, duration);
      throw new Error(unknownErr.message);
    }
  }
}

export const createChatAdapter = (): ChatAdapter => {
  if (USE_MOCK_MODE) {
    console.log('[ChatAdapter] Using mock mode for chat');
    return new MockChatAdapter();
  }
  return new ArkChatAdapter();
};