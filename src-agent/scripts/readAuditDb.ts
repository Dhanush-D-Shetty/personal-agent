import fs from 'fs';
import path from 'path';

function readAuditDb() {
  const dbPath = path.join(process.cwd(), 'audit_logs.db.sqlite');

  console.log(`\n==================================================`);
  console.log(`📂 SQLite Audit Database File Path:`);
  console.log(`   ${dbPath}`);
  console.log(`==================================================\n`);

  if (!fs.existsSync(dbPath)) {
    console.log('⚠️ Database file does not exist yet. Run an action in the agent to generate logs.');
    return;
  }

  const content = fs.readFileSync(dbPath, 'utf-8');
  const lines = content.split('\n');

  let count = 0;
  console.log('📜 Recent Audit Records:\n');

  for (const line of lines) {
    if (line.startsWith('{') && line.endsWith('}')) {
      try {
        const record = JSON.parse(line);
        count++;
        console.log(`[${count}] Timestamp: ${record.timestamp}`);
        console.log(`    Event Type: ${record.eventType} | Status: ${record.status} ${record.durationMs ? `(${record.durationMs}ms)` : ''}`);
        console.log(`    Description: ${record.description}`);
        if (record.toolName) console.log(`    Tool Name: ${record.toolName}`);
        if (record.metadata) console.log(`    Metadata: ${JSON.stringify(record.metadata)}`);
        if (record.error) console.log(`    Error: ${record.error}`);
        console.log('--------------------------------------------------');
      } catch {
        // ignore non-json lines
      }
    }
  }

  console.log(`\n✅ Total Audit Records in SQLite DB: ${count}\n`);
}

readAuditDb();
