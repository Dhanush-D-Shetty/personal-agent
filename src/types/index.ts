export type MessageRole = 'user' | 'assistant' | 'system' | 'tool';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  toolName?: string;
}

export type AgentStatus = 'idle' | 'thinking' | 'executing' | 'error' | 'disconnected';

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  message: string;
  source: string;
}

export interface PermissionRequest {
  id: string;
  toolName: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  arguments: Record<string, any>;
}
