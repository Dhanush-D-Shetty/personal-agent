import path from 'path';

export interface AppConfig {
  port: number;
  logLevel: string;
  allowedWorkspace: string;
  geminiApiKey?: string;
}

export function loadConfig(): AppConfig {
  return {
    port: parseInt(process.env.AGENT_PORT || '8080', 10),
    logLevel: process.env.LOG_LEVEL || 'info',
    allowedWorkspace: path.resolve(process.env.ALLOWED_WORKSPACE || process.cwd()),
    geminiApiKey: process.env.GEMINI_API_KEY || '',
  };
}
