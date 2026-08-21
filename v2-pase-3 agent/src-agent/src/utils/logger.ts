export type LogLevel = 'info' | 'warn' | 'error' | 'debug';

export class Logger {
  private scope: string;

  constructor(scope: string) {
    this.scope = scope;
  }

  private formatMessage(level: LogLevel, message: string): string {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] [${level.toUpperCase()}] [${this.scope}]: ${message}`;
  }

  public info(message: string): void {
    console.log(this.formatMessage('info', message));
  }

  public warn(message: string): void {
    console.warn(this.formatMessage('warn', message));
  }

  public error(message: string, error?: unknown): void {
    console.error(this.formatMessage('error', message));
    if (error) {
      console.error(error);
    }
  }

  public debug(message: string): void {
    if (process.env.LOG_LEVEL === 'debug') {
      console.debug(this.formatMessage('debug', message));
    }
  }
}
