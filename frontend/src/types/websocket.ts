export interface InitMessage {
  type: 'init';
  sourceLang: 'auto' | 'ja' | 'th';
  targetLang: 'ja' | 'th';
  sampleRate: number;
  format: string;
}

export interface StopMessage {
  type: 'stop';
}

export interface ReadyMessage {
  type: 'ready';
}

export interface WindowMessage {
  type: 'window';
  windowStartMs: number;
  windowEndMs: number;
  transcript: string;
  translation: string;
  isFinal: boolean;
}

export interface ClosedMessage {
  type: 'closed';
}

export interface ErrorMessage {
  type: 'error';
  message: string;
}

export type WebSocketMessage = InitMessage | StopMessage | ReadyMessage | WindowMessage | ClosedMessage | ErrorMessage;

export interface TranslationWindow {
  id: string;
  windowStartMs: number;
  windowEndMs: number;
  transcript: string;
  translation: string;
  isFinal: boolean;
  timestamp: Date;
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'ready' | 'error';
export type SessionStatus = 'idle' | 'starting' | 'live' | 'stopping' | 'stopped';
export type LanguageDirection = 'ja-th' | 'th-ja' | 'auto-th' | 'auto-ja';
