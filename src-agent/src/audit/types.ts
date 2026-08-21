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

export type AuditEventStatus = 'SUCCESS' | 'FAILED' | 'PENDING' | 'REJECTED' | 'INFO' | 'WARNING';

export interface AuditEvent {
  id: string;
  timestamp: string;
  eventType: AuditEventType;
  description: string;
  toolName?: string;
  status: AuditEventStatus;
  durationMs?: number;
  metadata?: Record<string, any>;
  error?: string;
}
