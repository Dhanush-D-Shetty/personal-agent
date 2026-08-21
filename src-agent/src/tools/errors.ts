import { AppError } from '../utils/errorHandler.js';

export class ToolError extends AppError {
  constructor(message: string, code = 'TOOL_ERROR') {
    super(message, code);
    this.name = 'ToolError';
  }
}

export class ToolInputValidationError extends ToolError {
  constructor(message: string) {
    super(message, 'TOOL_INPUT_VALIDATION_ERROR');
    this.name = 'ToolInputValidationError';
  }
}

export class ToolPermissionError extends ToolError {
  constructor(message: string) {
    super(message, 'TOOL_PERMISSION_ERROR');
    this.name = 'ToolPermissionError';
  }
}

export class ToolExecutionError extends ToolError {
  constructor(message: string) {
    super(message, 'TOOL_EXECUTION_ERROR');
    this.name = 'ToolExecutionError';
  }
}

export class ToolNotFoundError extends ToolError {
  constructor(toolName: string) {
    super(`Tool "${toolName}" is not registered in the ToolRegistry.`, 'TOOL_NOT_FOUND');
    this.name = 'ToolNotFoundError';
  }
}
