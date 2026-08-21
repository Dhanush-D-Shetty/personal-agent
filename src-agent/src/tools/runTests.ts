import assert from 'assert';
import { ToolRegistry } from './registry.js';
import { ToolExecutor } from './executor.js';
import { SystemPingTool } from './systemPing.tool.js';
import { TextGenerateTool } from './textGenerate.tool.js';
import { TextCopyTool } from './textCopy.tool.js';
import {
  BrowserOpenTool,
  BrowserNavigateTool,
  BrowserSearchTool,
  BrowserReadTool,
  BrowserBackTool,
  BrowserForwardTool,
  BrowserScreenshotTool,
} from './browserTools.js';
import { BaseTool } from './base.tool.js';
import { ToolRiskLevel, ToolParameterSchema, ToolContext, ToolResult } from './types.js';
import { BrowserManager } from '../browser/browserManager.js';

class HighRiskMockTool extends BaseTool {
  public readonly name = 'system.high_risk_action';
  public readonly description = 'High risk tool requiring approval.';
  public readonly riskLevel: ToolRiskLevel = 'HIGH';
  public readonly parameters: ToolParameterSchema = {
    type: 'object',
    properties: {
      action: { type: 'string', description: 'Action name' },
    },
    required: ['action'],
  };

  public async execute(args: Record<string, unknown>): Promise<ToolResult> {
    return {
      success: true,
      output: `Executed high risk action: ${args.action}`,
    };
  }
}

async function runTests() {
  console.log('🧪 Starting AI Tool System & Browser Tools Unit Tests...\n');

  const registry = new ToolRegistry();
  const executor = new ToolExecutor(registry);

  // Register all tools
  registry.register(new SystemPingTool());
  registry.register(new TextGenerateTool());
  registry.register(new TextCopyTool());
  registry.register(new HighRiskMockTool());
  registry.register(new BrowserOpenTool());
  registry.register(new BrowserNavigateTool());
  registry.register(new BrowserSearchTool());
  registry.register(new BrowserReadTool());
  registry.register(new BrowserBackTool());
  registry.register(new BrowserForwardTool());
  registry.register(new BrowserScreenshotTool());

  const testContext: ToolContext = {
    allowedWorkspace: process.cwd(),
    sessionId: 'test-browser-session',
  };

  // Test 1: Registry check
  console.log('Test 1: Checking ToolRegistry counts...');
  assert.strictEqual(registry.listTools().length, 11);
  assert.strictEqual(registry.has('browser.open'), true);
  assert.strictEqual(registry.has('browser.search'), true);
  assert.strictEqual(registry.has('browser.screenshot'), true);
  console.log('✅ Test 1 Passed: All 7 browser tools registered cleanly.');

  // Test 2: browser.open
  console.log('\nTest 2: Testing browser.open tool...');
  const openRes = await executor.execute(
    {
      id: 'b-req-1',
      toolName: 'browser.open',
      args: { url: 'https://example.com' },
      requestedBy: 'user',
      timestamp: new Date().toISOString(),
    },
    testContext
  );
  assert.strictEqual(openRes.success, true);
  assert.ok(openRes.output.includes('Opened'));
  console.log(`✅ Test 2 Passed: browser.open output: "${openRes.output}"`);

  // Test 3: browser.read
  console.log('\nTest 3: Testing browser.read tool...');
  const readRes = await executor.execute(
    {
      id: 'b-req-2',
      toolName: 'browser.read',
      args: { maxLength: 1000 },
      requestedBy: 'user',
      timestamp: new Date().toISOString(),
    },
    testContext
  );
  assert.strictEqual(readRes.success, true);
  assert.ok(readRes.output.includes('Page Title'));
  assert.ok(readRes.output.includes('Example Domain'));
  console.log('✅ Test 3 Passed: browser.read successfully extracted page content.');

  // Test 4: browser.search
  console.log('\nTest 4: Testing browser.search tool for "Vue 3 Composition API"...');
  const searchRes = await executor.execute(
    {
      id: 'b-req-3',
      toolName: 'browser.search',
      args: { query: 'Vue 3 Composition API' },
      requestedBy: 'user',
      timestamp: new Date().toISOString(),
    },
    testContext
  );
  assert.strictEqual(searchRes.success, true);
  assert.ok(searchRes.output.includes('Google Search Results'));
  console.log('✅ Test 4 Passed: browser.search completed Google search query.');

  // Test 5: browser.screenshot
  console.log('\nTest 5: Testing browser.screenshot tool...');
  const screenshotRes = await executor.execute(
    {
      id: 'b-req-4',
      toolName: 'browser.screenshot',
      args: { fullPage: true },
      requestedBy: 'user',
      timestamp: new Date().toISOString(),
    },
    testContext
  );
  assert.strictEqual(screenshotRes.success, true);
  assert.ok(screenshotRes.output.includes('Screenshot captured successfully'));
  console.log(`✅ Test 5 Passed: ${screenshotRes.output}`);

  // Test 6: Security Sandbox Check
  console.log('\nTest 6: Testing security boundary check for file:// protocol rejection...');
  const securityRes = await executor.execute(
    {
      id: 'b-req-5',
      toolName: 'browser.navigate',
      args: { url: 'file:///C:/Windows/System32/calc.exe' },
      requestedBy: 'user',
      timestamp: new Date().toISOString(),
    },
    testContext
  );
  assert.strictEqual(securityRes.success, false);
  assert.ok(securityRes.error!.includes('Disallowed') || securityRes.error!.includes('Security'));
  console.log('✅ Test 6 Passed: Security boundary correctly rejected file:// access.');

  // Cleanup browser
  await BrowserManager.getInstance().close();

  console.log('\n🎉 All 6 Browser Tool Integration Tests Passed Successfully!\n');
}

runTests().catch((err) => {
  console.error('❌ Test execution failed:', err);
  process.exit(1);
});
