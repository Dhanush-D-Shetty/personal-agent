import { BaseTool } from './base.tool.js';
import { ToolRiskLevel, ToolParameterSchema, ToolContext, ToolResult } from './types.js';

export class SystemPingTool extends BaseTool {
  public readonly name = 'system.ping';
  public readonly description = 'Harmless diagnostic tool to test the AI tool execution pipeline.';
  public readonly riskLevel: ToolRiskLevel = 'READ_ONLY';

  public readonly parameters: ToolParameterSchema = {
    type: 'object',
    properties: {
      message: {
        type: 'string',
        description: 'Optional ping payload message',
      },
    },
    required: [],
  };

  public async execute(args: Record<string, unknown>, context: ToolContext): Promise<ToolResult> {
    const payloadMsg = (args.message as string) || 'hello assistant';

    return {
      success: true,
      output: `pong: ${payloadMsg} (Workspace: ${context.allowedWorkspace})`,
      metadata: {
        timestamp: new Date().toISOString(),
        nodeVersion: process.version,
        sessionId: context.sessionId,
      },
    };
  }
}
