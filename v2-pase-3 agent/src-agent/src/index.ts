import { loadConfig } from './config/index.js';
import { Logger } from './utils/logger.js';
import { handleUncaughtError } from './utils/errorHandler.js';

const logger = new Logger('AgentMain');

process.on('uncaughtException', (error) => {
  handleUncaughtError(error);
});

process.on('unhandledRejection', (reason) => {
  handleUncaughtError(reason);
});

function bootstrap() {
  const config = loadConfig();
  logger.info(`Personal AI Agent sidecar core initializing...`);
  logger.info(`Allowed Workspace set to: ${config.allowedWorkspace}`);
  logger.info(`Listening port configured to: ${config.port}`);
  logger.info(`Agent runtime skeleton successfully booted.`);
}

bootstrap();
