export type FunctionType = 'chat' | 'image' | 'tts';
export type ProviderType = 'gemini-3-flash-preview' | 'doubao-seedream-5-0-260128' | 'mock' | 'doubao-seed-2-0-pro-260215' | 'volcano-bigtts' | 'seed-audio-1.0';
export type StageType = 'start' | 'end' | 'error';

export interface LogEntry {
  timestamp: Date;
  function: FunctionType;
  provider: ProviderType;
  stage: StageType;
  duration?: number;
  statusCode?: number;
  error?: string;
  requestId?: string;
}

export const generateRequestId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

export const log = (entry: LogEntry): void => {
  const logMessage = JSON.stringify({
    timestamp: entry.timestamp.toISOString(),
    function: entry.function,
    provider: entry.provider,
    stage: entry.stage,
    duration: entry.duration,
    statusCode: entry.statusCode,
    error: entry.error,
    requestId: entry.requestId,
  });

  if (entry.stage === 'error') {
    console.error(`[API_ERROR] ${logMessage}`);
  } else if (entry.stage === 'end') {
    console.info(`[API_END] ${logMessage}`);
  } else {
    console.debug(`[API_START] ${logMessage}`);
  }
};

export const logStart = (
  func: FunctionType,
  provider: ProviderType,
  requestId: string
): void => {
  log({
    timestamp: new Date(),
    function: func,
    provider,
    stage: 'start',
    requestId,
  });
};

export const logEnd = (
  func: FunctionType,
  provider: ProviderType,
  requestId: string,
  duration: number,
  statusCode: number
): void => {
  log({
    timestamp: new Date(),
    function: func,
    provider,
    stage: 'end',
    duration,
    statusCode,
    requestId,
  });
};

export const logError = (
  func: FunctionType,
  provider: ProviderType,
  requestId: string,
  error: string,
  duration?: number
): void => {
  log({
    timestamp: new Date(),
    function: func,
    provider,
    stage: 'error',
    error,
    duration,
    requestId,
  });
};