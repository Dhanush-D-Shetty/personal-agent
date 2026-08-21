import { BaseTool } from './base.tool.js';
import { ToolRiskLevel, ToolParameterSchema, ToolContext, ToolResult } from './types.js';

export class TextGenerateTool extends BaseTool {
  public readonly name = 'text.generate';
  public readonly description =
    'Cleans filler words from speech transcripts and formats text into specified styles.';
  public readonly riskLevel: ToolRiskLevel = 'LOW';

  public readonly parameters: ToolParameterSchema = {
    type: 'object',
    properties: {
      rawText: {
        type: 'string',
        description: 'The raw transcribed text containing filler words or spoken artifacts',
      },
      style: {
        type: 'string',
        description: 'Formatting style',
        enum: ['professional', 'email', 'concise', 'casual'],
      },
    },
    required: ['rawText'],
  };

  public async execute(args: Record<string, unknown>, context?: ToolContext): Promise<ToolResult> {
    const rawText = (args.rawText as string) || '';
    const style = (args.style as string) || 'professional';

    if (!rawText.trim()) {
      return {
        success: false,
        output: '',
        error: 'Raw text input cannot be empty.',
      };
    }

    const cleanedText = this.cleanTranscript(rawText, style);

    return {
      success: true,
      output: cleanedText,
      metadata: {
        originalLength: rawText.length,
        cleanedLength: cleanedText.length,
        style,
        workspace: context?.allowedWorkspace,
      },
    };
  }

  public cleanTranscript(text: string, style = 'professional'): string {
    if (!text) return '';

    let cleaned = text
      .replace(/\b(um+|uh+|er+|ah+|like|you know|so+|basically|actually)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleaned.length > 0) {
      cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    }

    if (cleaned.length > 0 && !/[.!?]$/.test(cleaned)) {
      cleaned += '.';
    }

    if (style === 'email') {
      cleaned = `Hi Team,\n\n${cleaned}\n\nBest regards,`;
    } else if (style === 'concise') {
      cleaned = cleaned.replace(/^(Hi|Hello|Hey)\s+team,?\s*/i, '');
    }

    return cleaned;
  }
}
