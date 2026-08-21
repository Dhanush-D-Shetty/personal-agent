import { RiskLevel, ToolParameterSchema, ToolContext, ToolResult } from './types.js';
import { Logger } from '../utils/logger.js';
import { AppError } from '../utils/errorHandler.js';

export abstract class BaseTool {
  public abstract readonly name: string;
  public abstract readonly description: string;
  public abstract readonly riskLevel: RiskLevel;
  public abstract readonly parameters: ToolParameterSchema;

  protected logger: Logger;

  constructor() {
    this.logger = new Logger(`Tool:${this.constructor.name}`);
  }

  public async run(args: Record<string, unknown>, context: ToolContext): Promise<ToolResult> {
    this.logger.info(`Executing tool "${this.name}" [Risk: ${this.riskLevel}]`);
    try {
      this.validateWorkspaceBoundary(args, context);
      return await this.execute(args, context);
    } catch (error: unknown) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      this.logger.error(`Execution failed for tool "${this.name}": ${errorMsg}`);
      return {
        success: false,
        output: '',
        error: errorMsg,
      };
    }
  }

  protected abstract execute(
    args: Record<string, unknown>,
    context: ToolContext
  ): Promise<ToolResult>;

  protected validateWorkspaceBoundary(args: Record<string, unknown>, context: ToolContext): void {
    if (args.path && typeof args.path === 'string') {
      const targetPath = args.path.toLowerCase();
      const workspace = context.allowedWorkspace.toLowerCase();

      if (!targetPath.startsWith(workspace)) {
        throw new AppError(
          `Security Exception: Target path "${args.path}" outside allowed workspace boundary "${context.allowedWorkspace}"`,
          'SECURITY_SANDBOX_VIOLATION'
        );
      }
    }
  }
}
