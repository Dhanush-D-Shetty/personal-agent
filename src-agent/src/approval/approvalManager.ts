import { ToolRiskLevel } from '../tools/types.js';
import { Logger } from '../utils/logger.js';
import { AuditLogger } from '../audit/auditLogger.js';

export interface PendingApprovalRequest {
  approvalId: string;
  toolName: string;
  args: Record<string, any>;
  description: string;
  rationale: string;
  riskLevel: ToolRiskLevel;
  consequences: string;
  timestamp: string;
}

interface PendingApprovalState extends PendingApprovalRequest {
  resolve: (approved: boolean) => void;
  reject: (err: any) => void;
}

export class ApprovalManager {
  private static instance: ApprovalManager;
  private logger = new Logger('ApprovalManager');
  private auditLogger = AuditLogger.getInstance();
  private pendingApprovals = new Map<string, PendingApprovalState>();
  private onApprovalRequestedHandler?: (req: PendingApprovalRequest) => void;

  private constructor() {}

  public static getInstance(): ApprovalManager {
    if (!ApprovalManager.instance) {
      ApprovalManager.instance = new ApprovalManager();
    }
    return ApprovalManager.instance;
  }

  public setOnApprovalRequestedHandler(handler: (req: PendingApprovalRequest) => void): void {
    this.onApprovalRequestedHandler = handler;
  }

  public requiresApproval(riskLevel: ToolRiskLevel): boolean {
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

  public requestApproval(
    toolName: string,
    args: Record<string, any>,
    riskLevel: ToolRiskLevel,
    customRationale?: string
  ): Promise<boolean> {
    const approvalId = `appr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const context = this.generateContext(toolName, args, riskLevel, customRationale);

    this.logger.warn(
      `[Approval Required] Tool "${toolName}" (Risk: ${riskLevel}) generated approval request #${approvalId}`
    );

    this.auditLogger.log('APPROVAL_REQUESTED', `Approval required for tool "${toolName}".`, {
      toolName,
      status: 'PENDING',
      metadata: { approvalId, riskLevel, description: context.description, args },
    });

    return new Promise<boolean>((resolve, reject) => {
      const pending: PendingApprovalState = {
        approvalId,
        toolName,
        args,
        description: context.description,
        rationale: context.rationale,
        riskLevel,
        consequences: context.consequences,
        timestamp: new Date().toLocaleTimeString(),
        resolve,
        reject,
      };

      this.pendingApprovals.set(approvalId, pending);

      // Emit to WebSocket handler if registered
      if (this.onApprovalRequestedHandler) {
        this.onApprovalRequestedHandler({
          approvalId,
          toolName,
          args,
          description: pending.description,
          rationale: pending.rationale,
          riskLevel,
          consequences: pending.consequences,
          timestamp: pending.timestamp,
        });
      }
    });
  }

  public resolveApproval(approvalId: string, approved: boolean): boolean {
    const pending = this.pendingApprovals.get(approvalId);
    if (!pending) {
      this.logger.warn(`Approval request #${approvalId} not found or already processed.`);
      return false;
    }

    this.pendingApprovals.delete(approvalId);

    if (approved) {
      this.logger.info(`User APPROVED request #${approvalId} for tool "${pending.toolName}".`);
      this.auditLogger.log('APPROVAL_GRANTED', `Action approved by user for "${pending.toolName}".`, {
        toolName: pending.toolName,
        status: 'SUCCESS',
        metadata: { approvalId },
      });
      pending.resolve(true);
    } else {
      this.logger.warn(`User DENIED request #${approvalId} for tool "${pending.toolName}".`);
      this.auditLogger.log('APPROVAL_DENIED', `Action denied by user for "${pending.toolName}".`, {
        toolName: pending.toolName,
        status: 'REJECTED',
        metadata: { approvalId },
      });
      pending.resolve(false);
    }

    return true;
  }

  public getPendingApprovals(): PendingApprovalRequest[] {
    return Array.from(this.pendingApprovals.values()).map((p) => ({
      approvalId: p.approvalId,
      toolName: p.toolName,
      args: p.args,
      description: p.description,
      rationale: p.rationale,
      riskLevel: p.riskLevel,
      consequences: p.consequences,
      timestamp: p.timestamp,
    }));
  }

  private generateContext(
    toolName: string,
    args: Record<string, any>,
    riskLevel: ToolRiskLevel,
    customRationale?: string
  ) {
    let description = `Execute tool "${toolName}"`;
    let rationale = customRationale || `Operation requested to fulfill user instruction.`;
    let consequences = `Executing this tool may modify system or browser state.`;

    if (toolName.startsWith('browser.')) {
      description = `Perform browser action: ${toolName}`;
      if (args.url) {
        description = `Navigate browser to "${args.url}"`;
        consequences = `May load external web content, execute web scripts, or change current page.`;
      } else if (args.query) {
        description = `Search browser for "${args.query}"`;
        consequences = `Will perform web search using Playwright browser engine.`;
      }
    } else if (toolName.startsWith('system.')) {
      description = `Execute system level operation: ${toolName}`;
      consequences = `HIGH RISK: Operating system command or environment modification.`;
    } else if (toolName.startsWith('text.')) {
      description = `Generate or copy text content`;
      consequences = `Modifies clipboard state or text buffers.`;
    }

    if (riskLevel === 'CRITICAL') {
      consequences = `CRITICAL RISK: Potential unrecoverable system change, code mutation, or security sensitive web access.`;
    } else if (riskLevel === 'HIGH') {
      consequences = `HIGH RISK: Performs active write operations, navigation, or system resource access.`;
    }

    return { description, rationale, consequences };
  }
}
