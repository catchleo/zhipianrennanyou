export type ErrorType = 'auth' | 'rate_limit' | 'timeout' | 'server' | 'unknown';

export interface ApiError {
  code: number;
  message: string;
  type: ErrorType;
}

export const getErrorMessage = (type: ErrorType): string => {
  const messages: Record<ErrorType, string> = {
    auth: '登录状态失效，请刷新重试',
    rate_limit: '请求过于频繁，请稍后再试',
    timeout: '网络连接超时，请重试',
    server: '服务维护中，请稍后再试',
    unknown: '发生未知错误，请重试',
  };
  return messages[type];
};

export const parseHttpError = (statusCode: number): ApiError => {
  let type: ErrorType;
  let message: string;

  switch (statusCode) {
    case 401:
      type = 'auth';
      message = getErrorMessage('auth');
      break;
    case 403:
      type = 'auth';
      message = '当前服务暂时不可用';
      break;
    case 429:
      type = 'rate_limit';
      message = getErrorMessage('rate_limit');
      break;
    case 500:
    case 502:
    case 503:
    case 504:
      type = 'server';
      message = getErrorMessage('server');
      break;
    default:
      type = 'unknown';
      message = getErrorMessage('unknown');
  }

  return { code: statusCode, message, type };
};

export const isTimeoutError = (error: unknown): boolean => {
  if (error instanceof Error) {
    return error.message.includes('timeout') || error.message.includes('Timeout');
  }
  return false;
};

export const createTimeoutError = (): ApiError => ({
  code: 408,
  message: getErrorMessage('timeout'),
  type: 'timeout',
});

export const createUnknownError = (error?: unknown): ApiError => ({
  code: 500,
  message: error instanceof Error ? error.message : getErrorMessage('unknown'),
  type: 'unknown',
});