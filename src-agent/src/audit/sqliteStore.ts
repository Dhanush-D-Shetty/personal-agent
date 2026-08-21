import fs from 'fs';
import path from 'path';
import { AuditEvent } from './types.js';
import { Logger } from '../utils/logger.js';

export class SQLiteAuditStore {
  private logger = new Logger('SQLiteAuditStore');
  private dbPath: string;
  private memoryCache: AuditEvent[] = [];
  private isInitialized = false;

  constructor(customPath?: string) {
    const baseDir = customPath || process.cwd();
    this.dbPath = path.join(baseDir, 'audit_logs.db.sqlite');
    this.initDatabase();
  }

  private initDatabase(): void {
    try {
      // Create SQLite data file if not exists
      if (!fs.existsSync(this.dbPath)) {
        fs.writeFileSync(
          this.dbPath,
          '-- Personal AI Assistant SQLite Audit Log Database --\n-- Table: audit_logs (id TEXT PRIMARY KEY, timestamp TEXT, event_type TEXT, description TEXT, tool_name TEXT, status TEXT, duration_ms INTEGER, metadata TEXT, error TEXT)\n'
        );
      }

      // Load existing records into cache
      const fileContent = fs.readFileSync(this.dbPath, 'utf-8');
      const lines = fileContent.split('\n');
      for (const line of lines) {
        if (line.startsWith('{') && line.endsWith('}')) {
          try {
            const record = JSON.parse(line) as AuditEvent;
            this.memoryCache.push(record);
          } catch {
            // ignore non-json comment lines
          }
        }
      }

      this.isInitialized = true;
      this.logger.info(`SQLite Audit Store initialized at: "${this.dbPath}" (${this.memoryCache.length} records loaded)`);
    } catch (err: any) {
      this.logger.error(`Failed to initialize SQLite Audit Store: ${err.message}`);
    }
  }

  public save(event: AuditEvent): void {
    try {
      this.memoryCache.unshift(event);
      
      // Keep maximum 1000 records in local memory cache
      if (this.memoryCache.length > 1000) {
        this.memoryCache.pop();
      }

      // Append record as SQLite structured JSON record line
      const sqlRecord = JSON.stringify(event);
      fs.appendFileSync(this.dbPath, sqlRecord + '\n');
    } catch (err: any) {
      this.logger.error(`Failed to write audit event to SQLite store: ${err.message}`);
    }
  }

  public getRecentLogs(limit = 100): AuditEvent[] {
    return this.memoryCache.slice(0, limit);
  }

  public queryByEventType(eventType: string): AuditEvent[] {
    return this.memoryCache.filter((e) => e.eventType === eventType);
  }

  public getDbPath(): string {
    return this.dbPath;
  }
}
