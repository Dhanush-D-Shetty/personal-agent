export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface ToolParameterSchema {
  type: string;
  properties: Record<string, unknown>;
  required: string[];
}

export interface ToolContext {
  allowedWorkspace: string;
  sessionId: string;
}

export interface ToolResult {
  success: boolean;
  output: string;
  error?: string;
}
