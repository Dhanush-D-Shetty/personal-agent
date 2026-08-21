import path from 'path';
import dotenv from 'dotenv';

export interface AppConfig {
  port: number;
  logLevel: string;
  allowedWorkspace: string;
  aiProvider: string;
  aiModel: string;
  geminiApiKey?: string;
  nvidiaApiKey?: string;
}

export function loadConfig(): AppConfig {
  // Ensure .env is explicitly loaded from the workspace root
  const rootEnvPath = path.resolve(process.cwd(), '.env');
  dotenv.config({ path: rootEnvPath });

  return {
    port: parseInt(process.env.AGENT_PORT || '8080', 10),
    logLevel: process.env.LOG_LEVEL || 'info',
    allowedWorkspace: path.resolve(process.env.ALLOWED_WORKSPACE || process.cwd()),
    aiProvider: process.env.AI_PROVIDER || 'gemini',
    aiModel: process.env.AI_MODEL || 'gemini-1.5-flash',
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    nvidiaApiKey: process.env.NVIDIA_API_KEY || '',
  };
}
