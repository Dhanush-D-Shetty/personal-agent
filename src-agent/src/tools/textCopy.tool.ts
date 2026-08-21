import { BaseTool } from './base.tool.js';
import { ToolRiskLevel, ToolParameterSchema, ToolContext, ToolResult } from './types.js';

export class TextCopyTool extends BaseTool {
  public readonly name = 'text.copy';
  public readonly description = 'Prepares formatted text for copying and generates execution metrics.';
  public readonly riskLevel: ToolRiskLevel = 'LOW';

  public readonly parameters: ToolParameterSchema = {
    type: 'object',
    properties: {
      text: {
        type: 'string',
        description: 'The final text content to be copied',
      },
    },
    required: ['text'],
  };

  public async execute(args: Record<string, unknown>, context?: ToolContext): Promise<ToolResult> {
    const text = (args.text as string) || '';

    if (!text.trim()) {
      return {
        success: false,
        output: '',
        error: 'Text to copy cannot be empty.',
      };
    }

    return {
      success: true,
      output: text,
      metadata: {
        charCount: text.length,
        wordCount: text.trim().split(/\s+/).length,
        copiedAt: new Date().toISOString(),
        workspace: context?.allowedWorkspace,
      },
    };
  }
}
