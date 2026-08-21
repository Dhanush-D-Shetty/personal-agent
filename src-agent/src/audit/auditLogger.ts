import { AuditEvent, AuditEventType, AuditEventStatus } from './types.js';
import { SecretSanitizer } from './sanitizer.js';
import { SQLiteAuditStore } from './sqliteStore.js';
import { Logger } from '../utils/logger.js';

export class AuditLogger {
  private static instance: AuditLogger;
  private logger = new Logger('AuditLogger');
  private store: SQLiteAuditStore;
  private broadcastHandler?: (event: AuditEvent) => void;

  private constructor() {
    this.store = new SQLiteAuditStore();
  }

  public static getInstance(): AuditLogger {
    if (!AuditLogger.instance) {
      AuditLogger.instance = new AuditLogger();
    }
    return AuditLogger.instance;
  }

  public setBroadcastHandler(handler: (event: AuditEvent) => void): void {
    this.broadcastHandler = handler;
  }

  public log(
    eventType: AuditEventType,
    description: string,
    options: {
      toolName?: string;
      status?: AuditEventStatus;
      durationMs?: number;
      metadata?: Record<string, any>;
      error?: string;
    } = {}
  ): AuditEvent {
    // 1. Sanitize description, metadata, and error details
    const sanitizedDescription = SecretSanitizer.sanitizeString(description);
    const sanitizedMetadata = options.metadata ? SecretSanitizer.sanitizeObject(options.metadata) : undefined;
    const sanitizedError = options.error ? SecretSanitizer.sanitizeString(options.error) : undefined;

    const event: AuditEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
      eventType,
      description: sanitizedDescription,
      toolName: options.toolName,
      status: options.status || 'INFO',
      durationMs: options.durationMs,
      metadata: sanitizedMetadata,
      error: sanitizedError,
    };

    // 2. Log to console logger
    this.logger.info(`[${event.eventType}] [${event.status}] ${event.description}`);

    // 3. Persist to SQLite store
    this.store.save(event);

    // 4. Broadcast real-time event over WebSocket
    if (this.broadcastHandler) {
      this.broadcastHandler(event);
    }

    return event;
  }

  public getRecentLogs(limit = 100): AuditEvent[] {
    return this.store.getRecentLogs(limit);
  }

  public queryByEventType(eventType: string): AuditEvent[] {
    return this.store.queryByEventType(eventType);
  }
}
