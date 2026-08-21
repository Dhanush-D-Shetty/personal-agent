import { TextGenerateTool } from './textGenerate.tool.js';
import { TextCopyTool } from './textCopy.tool.js';
import assert from 'assert';

async function runTests() {
  console.log('Running Text & Clipboard Tool Unit Tests...');
  const mockContext = {
    allowedWorkspace: 'C:/git/workspace',
    sessionId: 'test-session-123',
  };

  // Test 1: TextGenerateTool Metadata & Functionality
  const genTool = new TextGenerateTool();
  assert.strictEqual(genTool.name, 'text.generate');
  assert.strictEqual(genTool.riskLevel, 'LOW');

  const rawText = 'um hi team uh the campaign has been scheduled until tomorrow morning at 9 AM';
  const genResult = await genTool.run({ rawText, style: 'professional' }, mockContext);
  assert.strictEqual(genResult.success, true);

  const genData = JSON.parse(genResult.output);
  assert.strictEqual(genData.rawText, rawText);
  assert.strictEqual(genData.cleanedText, 'Hi team the campaign has been scheduled until tomorrow morning at 9 AM.');
  console.log('✓ [PASS] TextGenerateTool filler cleanup & formatting test passed');

  // Test 2: TextGenerateTool Error Handling
  const emptyResult = await genTool.run({ rawText: '' }, mockContext);
  assert.strictEqual(emptyResult.success, false);
  assert.ok(emptyResult.error.includes('cannot be empty'));
  console.log('✓ [PASS] TextGenerateTool validation test passed');

  // Test 3: TextCopyTool Execution
  const copyTool = new TextCopyTool();
  assert.strictEqual(copyTool.name, 'text.copy');
  assert.strictEqual(copyTool.riskLevel, 'LOW');

  const copyText = 'Hi team, the campaign has been scheduled until tomorrow morning at 9 AM.';
  const copyResult = await copyTool.run({ text: copyText }, mockContext);
  assert.strictEqual(copyResult.success, true);

  const copyData = JSON.parse(copyResult.output);
  assert.strictEqual(copyData.copied, true);
  assert.strictEqual(copyData.characterCount, copyText.length);
  console.log('✓ [PASS] TextCopyTool clipboard metric test passed');

  console.log('🎉 All tool unit tests passed successfully!');
}

runTests().catch((err) => {
  console.error('❌ Test suite execution failed:', err);
  process.exit(1);
});
