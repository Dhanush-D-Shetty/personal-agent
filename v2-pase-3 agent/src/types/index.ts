export type AgentState = 
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'executing'
  | 'waiting_approval'
  | 'completed'
  | 'error';

export type MessageRole = 'user' | 'assistant' | 'system' | 'tool';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  toolName?: string;
  toolResult?: string;
}

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface ActivityItemData {
  id: string;
  timestamp: string;
  toolName: string;
  actionDescription: string;
  riskLevel: RiskLevel;
  status: 'PENDING' | 'RUNNING' | 'SUCCESS' | 'FAILED' | 'REJECTED';
  details?: string;
}

export interface ApprovalRequest {
  id: string;
  toolName: string;
  riskLevel: RiskLevel;
  description: string;
  arguments: Record<string, any>;
}

export interface AppSettings {
  workspacePath: string;
  llmModel: string;
  autoStartOnBoot: boolean;
  ttsVoiceEnabled: boolean;
  theme: 'dark' | 'light';
}
