import fs from 'fs';
import { AuditLogger } from '../src/audit/auditLogger.js';
import { SecretSanitizer } from '../src/audit/sanitizer.js';

async function runAuditLoggerTests() {
  console.log('🧪 Running Activity & Audit Logger Unit Tests...\n');

  // Test 1: Secret Sanitizer Redaction
  console.log('--- Test 1: Secret Sanitizer ---');
  const rawSecretPrompt = 'User prompt with OpenAI key sk-12345678901234567890123456789012 and Gemini key AIzaSyD1234567890123456789012345678901';
  const sanitized = SecretSanitizer.sanitizeString(rawSecretPrompt);

  console.assert(!sanitized.includes('sk-12345678901234567890123456789012'), 'Failed: OpenAI key was not redacted');
  console.assert(!sanitized.includes('AIzaSyD1234567890123456789012345678901'), 'Failed: Gemini key was not redacted');
  console.assert(sanitized.includes('[REDACTED_SECRET]'), 'Failed: Redacted string marker missing');
  console.log('✅ Test 1 Passed: Secret Sanitizer successfully redacts sensitive keys.\n');

  // Test 2: Audit Logger & SQLite Persistence
  console.log('--- Test 2: Audit Logger & SQLite Persistence ---');
  const auditLogger = AuditLogger.getInstance();

  let broadcastReceived = false;
  auditLogger.setBroadcastHandler((evt) => {
    broadcastReceived = true;
    console.log(`📡 Broadcasted WebSocket Audit Event #${evt.id}: [${evt.eventType}] ${evt.description}`);
  });

  const evt1 = auditLogger.log('USER_MESSAGE', 'Find official documentation for Playwright', {
    status: 'INFO',
    metadata: { user: 'Dhanush' },
  });

  const evt2 = auditLogger.log('BROWSER_OPENED', 'Browser opened.', {
    toolName: 'browser.open',
    status: 'SUCCESS',
    durationMs: 450,
    metadata: { url: 'https://playwright.dev' },
  });

  const evt3 = auditLogger.log('GIT_OPERATION', 'Checking Git status...', {
    status: 'INFO',
  });

  console.assert(broadcastReceived === true, 'Failed: WebSocket broadcast handler was not triggered');
  console.assert(evt1.eventType === 'USER_MESSAGE', 'Failed: Incorrect eventType');
  console.assert(evt2.durationMs === 450, 'Failed: Incorrect durationMs');
  console.log('✅ Test 2 Passed: AuditLogger records events and triggers WebSocket broadcasts.\n');

  // Test 3: Query Recent Logs & Event Type Filtering
  console.log('--- Test 3: Querying Audit Logs ---');
  const recentLogs = auditLogger.getRecentLogs(50);
  const browserEvents = auditLogger.queryByEventType('BROWSER_OPENED');

  console.assert(recentLogs.length >= 3, 'Failed: Recent logs count incorrect');
  console.assert(browserEvents.length >= 1, 'Failed: Query by BROWSER_OPENED failed');
  console.assert(browserEvents[0].description === 'Browser opened.', 'Failed: Incorrect event description');
  console.log('✅ Test 3 Passed: Querying recent logs and event type filtering work as expected.\n');

  console.log('🎉 ALL AUDIT & ACTIVITY LOGGER TESTS PASSED SUCCESSFULLY!');
}

runAuditLoggerTests().catch((err) => {
  console.error('❌ Audit Test Failed:', err);
  process.exit(1);
});
