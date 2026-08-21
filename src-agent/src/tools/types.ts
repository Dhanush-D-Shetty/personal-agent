export type ToolRiskLevel = 'READ_ONLY' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ToolParameterSchema {
  type: string;
  properties: Record<string, {
    type: string;
    description: string;
    enum?: string[];
  }>;
  required: string[];
}

export interface ToolPermission {
  name: string;
  scope: string;
  requiresApproval: boolean;
}

export interface ToolRequest {
  id: string;
  toolName: string;
  args: Record<string, unknown>;
  requestedBy: string;
  timestamp: string;
}

export interface ToolResult {
  success: boolean;
  output: string;
  error?: string;
  metadata?: Record<string, unknown>;
  executionTimeMs?: number;
}

export interface ToolContext {
  allowedWorkspace: string;
  sessionId: string;
  userPermissions?: string[];
  onApprovalRequired?: (request: ToolRequest, riskLevel: ToolRiskLevel) => Promise<boolean>;
}
