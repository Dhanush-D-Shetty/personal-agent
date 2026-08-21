import { ToolRegistry } from './registry.js';
import { ToolRequest, ToolResult, ToolContext, ToolRiskLevel } from './types.js';
import { ToolPermissionError } from './errors.js';
import { Logger } from '../utils/logger.js';
import { ApprovalManager } from '../approval/approvalManager.js';
import { AuditLogger } from '../audit/auditLogger.js';

export class ToolExecutor {
  private registry: ToolRegistry;
  private approvalManager = ApprovalManager.getInstance();
  private auditLogger = AuditLogger.getInstance();
  private logger = new Logger('ToolExecutor');

  constructor(registry: ToolRegistry = ToolRegistry.getInstance()) {
    this.registry = registry;
  }

  public async execute(request: ToolRequest, context: ToolContext): Promise<ToolResult> {
    const startTime = Date.now();
    this.logger.info(`Pipeline Start: Request #${request.id} for tool "${request.toolName}"`);

    this.auditLogger.log('TOOL_REQUESTED', `Using ${request.toolName}...`, {
      toolName: request.toolName,
      status: 'PENDING',
      metadata: { args: request.args },
    });

    try {
      // Step 1: Tool Lookup
      const tool = this.registry.get(request.toolName);

      // Step 2: Input Validation
      this.logger.info(`Step 2/7: Validating input for "${tool.name}"...`);
      tool.validateInput(request.args);

      // Step 3: Permission Check
      this.logger.info(`Step 3/7: Checking permissions for "${tool.name}"...`);
      this.checkPermission(tool.name, context);

      // Step 4: Risk Evaluation
      this.logger.info(`Step 4/7: Evaluating risk level (${tool.riskLevel}) for "${tool.name}"...`);
      const requiresApproval = this.approvalManager.requiresApproval(tool.riskLevel);

      // Step 5: Approval Check if Required
      if (requiresApproval) {
        this.logger.warn(`Step 5/7: Tool "${tool.name}" has risk level ${tool.riskLevel} requiring approval.`);
        
        let approved = false;

        if (context.onApprovalRequired) {
          approved = await context.onApprovalRequired(request, tool.riskLevel);
        } else {
          // Delegate directly to ApprovalManager singleton
          approved = await this.approvalManager.requestApproval(
            tool.name,
            request.args,
            tool.riskLevel
          );
        }

        if (!approved) {
          throw new ToolPermissionError(
            `Execution rejected: User denied permission to run "${tool.name}".`
          );
        }
        this.logger.info(`User approval GRANTED for tool "${tool.name}".`);
      } else {
        this.logger.info(`Step 5/7: Approval bypassed for low-risk tool "${tool.name}".`);
      }

      // Step 6: Tool Execution
      this.logger.info(`Step 6/7: Executing tool "${tool.name}"...`);
      this.auditLogger.log('TOOL_STARTED', `Executing ${tool.name}...`, {
        toolName: tool.name,
        status: 'INFO',
        metadata: { args: request.args },
      });

      const rawResult = await tool.execute(request.args, context);

      // Step 7: Result Validation
      this.logger.info(`Step 7/7: Validating output from "${tool.name}"...`);
      const executionTimeMs = Date.now() - startTime;

      const finalResult: ToolResult = {
        success: rawResult.success,
        output: rawResult.output,
        error: rawResult.error,
        metadata: rawResult.metadata,
        executionTimeMs,
      };

      if (finalResult.success) {
        this.auditLogger.log('TOOL_COMPLETED', `${tool.name} completed successfully.`, {
          toolName: tool.name,
          status: 'SUCCESS',
          durationMs: executionTimeMs,
          metadata: { outputSnippet: String(finalResult.output).substring(0, 150) },
        });
      } else {
        this.auditLogger.log('TOOL_FAILED', `${tool.name} failed: ${finalResult.error}`, {
          toolName: tool.name,
          status: 'FAILED',
          durationMs: executionTimeMs,
          error: finalResult.error,
        });
      }

      this.logger.info(`Pipeline Complete: "${tool.name}" completed in ${executionTimeMs}ms (Success: ${finalResult.success})`);
      return finalResult;
    } catch (err: any) {
      const executionTimeMs = Date.now() - startTime;
      const errorMessage = err.message || String(err);
      this.logger.error(`Pipeline Failed: ${errorMessage}`);

      this.auditLogger.log('TOOL_FAILED', `Tool "${request.toolName}" failed to execute.`, {
        toolName: request.toolName,
        status: 'FAILED',
        durationMs: executionTimeMs,
        error: errorMessage,
      });

      return {
        success: false,
        output: '',
        error: errorMessage,
        executionTimeMs,
      };
    }
  }

  private checkPermission(toolName: string, context: ToolContext): void {
    if (context.userPermissions && context.userPermissions.length > 0) {
      const isAllowed = context.userPermissions.includes(toolName) || context.userPermissions.includes('*');
      if (!isAllowed) {
        throw new ToolPermissionError(
          `Permission Denied: User session lacks permission to invoke tool "${toolName}".`
        );
      }
    }
  }

  private evaluateRisk(riskLevel: ToolRiskLevel): boolean {
    switch (riskLevel) {
      case 'HIGH':
      case 'CRITICAL':
        return true;
      case 'READ_ONLY':
      case 'LOW':
      case 'MEDIUM':
      default:
        return false;
    }
  }
}
