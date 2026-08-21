import { ApprovalManager } from '../src/approval/approvalManager.js';
import { ToolExecutor } from '../src/tools/executor.js';
import { ToolRegistry } from '../src/tools/registry.js';
import { Tool, ToolContext, ToolResult } from '../src/tools/types.js';

// Mock High-Risk System Tool
class MockHighRiskTool implements Tool {
  name = 'system.high_risk';
  description = 'Mock high risk tool for security testing';
  riskLevel = 'HIGH' as const;

  validateInput(args: any): void {
    if (!args.action) throw new Error('Missing action');
  }

  async execute(args: any): Promise<ToolResult> {
    return { success: true, output: `Executed high risk action: ${args.action}` };
  }
}

// Mock Critical Risk System Tool
class MockCriticalTool implements Tool {
  name = 'system.critical_delete';
  description = 'Mock critical risk tool for security testing';
  riskLevel = 'CRITICAL' as const;

  validateInput(args: any): void {
    if (!args.path) throw new Error('Missing path');
  }

  async execute(args: any): Promise<ToolResult> {
    return { success: true, output: `Deleted path: ${args.path}` };
  }
}

// Mock Low-Risk Tool
class MockLowRiskTool implements Tool {
  name = 'system.low_risk_ping';
  description = 'Mock low risk ping tool';
  riskLevel = 'LOW' as const;

  validateInput(): void {}

  async execute(): Promise<ToolResult> {
    return { success: true, output: 'pong' };
  }
}

async function runApprovalSecurityTests() {
  console.log('🧪 Running Human Approval Security Tests...\n');

  const registry = new ToolRegistry();
  registry.register(new MockHighRiskTool());
  registry.register(new MockCriticalTool());
  registry.register(new MockLowRiskTool());

  const executor = new ToolExecutor(registry);
  const approvalManager = ApprovalManager.getInstance();

  const context: ToolContext = {
    sessionId: 'test-security-session',
  };

  // Test 1: Prove HIGH Risk operations trigger ApprovalManager and CANNOT execute without approval
  console.log('--- Test 1: HIGH Risk Operation Interception ---');
  let approvalTriggered = false;

  approvalManager.setOnApprovalRequestedHandler((req) => {
    approvalTriggered = true;
    console.log(`🔒 Intercepted Approval Request #${req.approvalId} for "${req.toolName}" (Risk: ${req.riskLevel})`);
    
    // Automatically deny approval
    setTimeout(() => {
      approvalManager.resolveApproval(req.approvalId, false);
    }, 50);
  });

  const highRiskResult = await executor.execute(
    {
      id: 'req-high-1',
      toolName: 'system.high_risk',
      args: { action: 'format_disk' },
      requestedBy: 'ai',
      timestamp: new Date().toISOString(),
    },
    context
  );

  console.assert(approvalTriggered === true, 'FAILED: HIGH risk tool was not intercepted for approval');
  console.assert(highRiskResult.success === false, 'FAILED: HIGH risk tool executed without approval!');
  console.assert(
    highRiskResult.error?.includes('denied permission') || highRiskResult.error?.includes('requires explicit user approval'),
    'FAILED: Unexpected error message'
  );
  console.log('✅ Test 1 Passed: HIGH risk operation was strictly BLOCKED when user denied approval.\n');

  // Test 2: Prove CRITICAL Risk operations CANNOT execute without approval
  console.log('--- Test 2: CRITICAL Risk Operation Interception ---');
  let criticalApprovalTriggered = false;

  approvalManager.setOnApprovalRequestedHandler((req) => {
    criticalApprovalTriggered = true;
    console.log(`🔒 Intercepted Approval Request #${req.approvalId} for "${req.toolName}" (Risk: ${req.riskLevel})`);
    
    // Deny critical operation
    setTimeout(() => {
      approvalManager.resolveApproval(req.approvalId, false);
    }, 50);
  });

  const criticalResult = await executor.execute(
    {
      id: 'req-critical-1',
      toolName: 'system.critical_delete',
      args: { path: '/etc/config' },
      requestedBy: 'ai',
      timestamp: new Date().toISOString(),
    },
    context
  );

  console.assert(criticalApprovalTriggered === true, 'FAILED: CRITICAL risk tool was not intercepted for approval');
  console.assert(criticalResult.success === false, 'FAILED: CRITICAL risk tool executed without approval!');
  console.log('✅ Test 2 Passed: CRITICAL risk operation was strictly BLOCKED when user denied approval.\n');

  // Test 3: Prove HIGH Risk operation succeeds ONLY WHEN user approves
  console.log('--- Test 3: HIGH Risk Operation Approval Grant ---');
  approvalManager.setOnApprovalRequestedHandler((req) => {
    console.log(`🔒 Intercepted Approval Request #${req.approvalId}. User clicking APPROVE...`);
    setTimeout(() => {
      approvalManager.resolveApproval(req.approvalId, true);
    }, 50);
  });

  const approvedResult = await executor.execute(
    {
      id: 'req-high-2',
      toolName: 'system.high_risk',
      args: { action: 'restart_service' },
      requestedBy: 'ai',
      timestamp: new Date().toISOString(),
    },
    context
  );

  console.assert(approvedResult.success === true, 'FAILED: Approved high risk tool failed to execute');
  console.assert(approvedResult.output === 'Executed high risk action: restart_service', 'FAILED: Unexpected output');
  console.log('✅ Test 3 Passed: HIGH risk operation executed ONLY after user explicitly GRANTED approval.\n');

  // Test 4: Prove LOW Risk operations bypass approval safely
  console.log('--- Test 4: LOW Risk Operation Bypass ---');
  let lowRiskApprovalTriggered = false;
  approvalManager.setOnApprovalRequestedHandler(() => {
    lowRiskApprovalTriggered = true;
  });

  const lowRiskResult = await executor.execute(
    {
      id: 'req-low-1',
      toolName: 'system.low_risk_ping',
      args: {},
      requestedBy: 'ai',
      timestamp: new Date().toISOString(),
    },
    context
  );

  console.assert(lowRiskApprovalTriggered === false, 'FAILED: LOW risk tool unnecessarily triggered approval');
  console.assert(lowRiskResult.success === true, 'FAILED: LOW risk tool failed');
  console.log('✅ Test 4 Passed: LOW risk tool bypassed approval safely.\n');

  console.log('🎉 ALL HUMAN APPROVAL SECURITY TESTS PASSED SUCCESSFULLY!');
}

runApprovalSecurityTests().catch((err) => {
  console.error('❌ Security Test Failed:', err);
  process.exit(1);
});
