export type AgentState = 
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'executing'
  | 'waiting_approval'
  | 'completed'
  | 'error';

export type MessageRole = 'user' | 'assistant' | 'system' | 'tool';

export type MessageStatus = 'sending' | 'sent' | 'streaming' | 'completed' | 'interrupted' | 'error';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  status?: MessageStatus;
  model?: string;
  toolName?: string;
  toolResult?: string;
}

export type RiskLevel = 'READ_ONLY' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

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

export interface PendingApprovalRequest {
  approvalId: string;
  toolName: string;
  args: Record<string, any>;
  description: string;
  rationale: string;
  riskLevel: 'READ_ONLY' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  consequences: string;
  timestamp: string;
}

export interface AppSettings {
  workspacePath: string;
  llmModel: string;
  autoStartOnBoot: boolean;
  ttsVoiceEnabled: boolean;
  showDesktopCompanion: boolean;
  theme: 'dark' | 'light';
}

export interface ResearchReference {
  title: string;
  url: string;
  summary: string;
  relevanceExplanation: string;
  isOfficialDoc: boolean;
}

export interface ResearchResult {
  topic: string;
  overallSummary: string;
  references: ResearchReference[];
  timestamp: string;
}

export type AuditEventType =
  | 'USER_MESSAGE'
  | 'AI_RESPONSE'
  | 'TOOL_REQUESTED'
  | 'TOOL_STARTED'
  | 'TOOL_COMPLETED'
  | 'TOOL_FAILED'
  | 'APPROVAL_REQUESTED'
  | 'APPROVAL_GRANTED'
  | 'APPROVAL_DENIED'
  | 'BROWSER_OPENED'
  | 'GIT_OPERATION'
  | 'SYSTEM_ERROR';

export interface AuditEvent {
  id: string;
  timestamp: string;
  eventType: AuditEventType;
  description: string;
  toolName?: string;
  status: 'SUCCESS' | 'FAILED' | 'PENDING' | 'REJECTED' | 'INFO' | 'WARNING';
  durationMs?: number;
  metadata?: Record<string, any>;
  error?: string;
}
