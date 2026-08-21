import { Logger } from './logger.js';

const logger = new Logger('ErrorHandler');

export class AppError extends Error {
  public readonly code: string;
  public readonly isOperational: boolean;

  constructor(message: string, code = 'INTERNAL_ERROR', isOperational = true) {
    super(message);
    this.code = code;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function handleUncaughtError(error: unknown): void {
  if (error instanceof AppError) {
    logger.error(`Operational error caught [${error.code}]: ${error.message}`);
  } else if (error instanceof Error) {
    logger.error(`Unhandled exception: ${error.message}`, error.stack);
  } else {
    logger.error('Unknown error encountered', error);
  }
}
