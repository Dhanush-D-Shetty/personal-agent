import { ToolRiskLevel, ToolParameterSchema, ToolContext, ToolResult } from './types.js';
import { Logger } from '../utils/logger.js';
import { ToolInputValidationError } from './errors.js';

export interface Tool {
  readonly name: string;
  readonly description: string;
  readonly riskLevel: ToolRiskLevel;
  readonly parameters: ToolParameterSchema;
  validateInput(args: Record<string, unknown>): void;
  execute(args: Record<string, unknown>, context: ToolContext): Promise<ToolResult>;
}

export abstract class BaseTool implements Tool {
  public abstract readonly name: string;
  public abstract readonly description: string;
  public abstract readonly riskLevel: ToolRiskLevel;
  public abstract readonly parameters: ToolParameterSchema;

  protected logger: Logger;

  constructor() {
    this.logger = new Logger(`Tool:${this.constructor.name}`);
  }

  public validateInput(args: Record<string, unknown>): void {
    if (!args || typeof args !== 'object') {
      throw new ToolInputValidationError(`Arguments for tool "${this.name}" must be a valid object.`);
    }

    if (this.parameters && this.parameters.required) {
      for (const requiredField of this.parameters.required) {
        if (args[requiredField] === undefined || args[requiredField] === null) {
          throw new ToolInputValidationError(
            `Missing required parameter "${requiredField}" for tool "${this.name}".`
          );
        }
      }
    }
  }

  public abstract execute(
    args: Record<string, unknown>,
    context: ToolContext
  ): Promise<ToolResult>;

  protected validateWorkspaceBoundary(args: Record<string, unknown>, context: ToolContext): void {
    if (args.path && typeof args.path === 'string') {
      const targetPath = args.path.toLowerCase();
      const workspace = context.allowedWorkspace.toLowerCase();

      if (!targetPath.startsWith(workspace)) {
        throw new ToolInputValidationError(
          `Security Exception: Target path "${args.path}" is outside allowed workspace boundary "${context.allowedWorkspace}"`
        );
      }
    }
  }
}
