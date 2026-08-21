import { WebSocketServer, WebSocket } from 'ws';
import { loadConfig } from './config/index.js';
import { Logger } from './utils/logger.js';
import { handleUncaughtError, AppError } from './utils/errorHandler.js';
import { ProviderFactory } from './providers/factory.js';
import { LLMMessage } from './providers/types.js';
import { BrowserManager } from './browser/browserManager.js';
import {
  ToolRegistry,
  ToolExecutor,
  BrowserOpenTool,
  BrowserNavigateTool,
  BrowserSearchTool,
  BrowserReadTool,
  BrowserBackTool,
  BrowserForwardTool,
  BrowserScreenshotTool,
  BrowserResearchTool,
  SystemPingTool,
  TextGenerateTool,
  TextCopyTool,
  ToolContext,
} from './tools/index.js';
import dotenv from 'dotenv';

import { ApprovalManager } from './approval/approvalManager.js';
import { AuditLogger } from './audit/auditLogger.js';

dotenv.config();

const logger = new Logger('AgentCore');
let currentClientWS: WebSocket | null = null;

process.on('uncaughtException', (error) => {
  handleUncaughtError(error);
});

process.on('unhandledRejection', (reason) => {
  handleUncaughtError(reason);
});

function bootstrap() {
  const config = loadConfig();
  const port = config.port || 8080;

  // Initialize AuditLogger
  const auditLogger = AuditLogger.getInstance();
  auditLogger.setBroadcastHandler((event) => {
    if (currentClientWS && currentClientWS.readyState === WebSocket.OPEN) {
      currentClientWS.send(JSON.stringify({ type: 'audit:event', payload: event }));
    }
  });

  // Initialize ApprovalManager
  const approvalManager = ApprovalManager.getInstance();
  approvalManager.setOnApprovalRequestedHandler((request) => {
    if (currentClientWS && currentClientWS.readyState === WebSocket.OPEN) {
      logger.warn(`Broadcasting approval request #${request.approvalId} for "${request.toolName}" over WebSocket.`);
      currentClientWS.send(JSON.stringify({ type: 'approval:requested', payload: request }));
    }
  });

  // Initialize and register all system & browser tools
  const registry = ToolRegistry.getInstance();
  registry.register(new SystemPingTool());
  registry.register(new TextGenerateTool());
  registry.register(new TextCopyTool());
  registry.register(new BrowserOpenTool());
  registry.register(new BrowserNavigateTool());
  registry.register(new BrowserSearchTool());
  registry.register(new BrowserReadTool());
  registry.register(new BrowserBackTool());
  registry.register(new BrowserForwardTool());
  registry.register(new BrowserScreenshotTool());
  registry.register(new BrowserResearchTool());

  const executor = new ToolExecutor(registry);

  logger.info(`Starting Personal AI Agent Sidecar Core...`);
  logger.info(`Workspace Root: "${config.allowedWorkspace}"`);
  logger.info(`Default AI Provider: "${config.aiProvider}" | Default Model: "${config.aiModel}"`);
  logger.info(`Registered ${registry.listTools().length} tools in ToolRegistry.`);

  // Initialize WebSocket Server
  const wss = new WebSocketServer({ port });
  logger.info(`Agent Core WebSocket server listening on ws://127.0.0.1:${port}`);

  wss.on('connection', (ws: WebSocket) => {
    logger.info(`Client connected to Agent WebSocket.`);
    currentClientWS = ws;

    // Maintain conversation context for this session
    const conversationHistory: LLMMessage[] = [
      {
        role: 'system',
        content:
          'You are a helpful, secure personal desktop AI assistant. Keep responses natural, concise, and helpful.',
      },
    ];

    const activeCancellationFlag = { isCancelled: false };

    ws.on('message', async (data: string) => {
      try {
        const payloadStr = data.toString();
        const event = JSON.parse(payloadStr);

        if (event.type === 'approval:response') {
          const { approvalId, approved } = event.payload || {};
          if (approvalId && typeof approved === 'boolean') {
            logger.info(`Received approval:response for #${approvalId}: approved=${approved}`);
            ApprovalManager.getInstance().resolveApproval(approvalId, approved);
          }
          return;
        }

        if (event.type === 'chat:message') {
          const userPrompt = event.payload?.content;
          const requestedModel = event.payload?.model || config.aiModel;

          if (!userPrompt || typeof userPrompt !== 'string') return;

          activeCancellationFlag.isCancelled = false;
          const currentToken = activeCancellationFlag;

          logger.info(`Received user prompt: "${userPrompt}" (Model: ${requestedModel})`);
          AuditLogger.getInstance().log('USER_MESSAGE', userPrompt, {
            status: 'INFO',
            metadata: { model: requestedModel },
          });

          conversationHistory.push({ role: 'user', content: userPrompt });

          sendWS(ws, 'agent:status', { state: 'thinking', action: 'Analyzing intent...' });

          // Detect Git operations for activity stream logging
          if (/\bgit\b/i.test(userPrompt)) {
            const gitAction = /switch|checkout/i.test(userPrompt)
              ? 'Git branch switched.'
              : /status/i.test(userPrompt)
              ? 'Checking Git status...'
              : 'Performing Git operation...';
            AuditLogger.getInstance().log('GIT_OPERATION', gitAction, {
              status: 'INFO',
              metadata: { prompt: userPrompt },
            });
          }

          const toolContext: ToolContext = {
            allowedWorkspace: config.allowedWorkspace,
            sessionId: 'ws-session-1',
          };

          // Check if prompt matches standard browser tool command triggers
          const lowerPrompt = userPrompt.trim().toLowerCase();
          let handledByTool = false;

          const manager = BrowserManager.getInstance();
          const parsedIntent = manager.parseUserBrowserIntent(userPrompt);

          const openMatch = lowerPrompt.match(/^(?:can you\s+|could you\s+|please\s+|would you\s+)?(?:open|go to|navigate to)\s+(.+)$/i);
          const searchOnMatch = lowerPrompt.match(/^(?:can you\s+|could you\s+|please\s+|would you\s+)?search\s+(?:for\s+)?(.+)\s+on\s+(youtube|google|gpt|chatgpt|github|wikipedia|reddit|amazon)$/i);

          if (parsedIntent && parsedIntent.isResearchWorkflow) {
            handledByTool = true;
            const topic = parsedIntent.researchTopic || userPrompt;
            sendWS(ws, 'agent:status', { state: 'executing', action: `Executing Research Workflow ("${topic}")...` });

            const result = await executor.execute(
              {
                id: `req-${Date.now()}`,
                toolName: 'browser.research',
                args: { topic },
                requestedBy: 'user',
                timestamp: new Date().toISOString(),
              },
              toolContext
            );

            const outputText = result.success ? result.output : `Research failed: ${result.error}`;
            sendWS(ws, 'agent:stream', { chunk: outputText });
            conversationHistory.push({ role: 'assistant', content: outputText });
          } else if (parsedIntent || (openMatch && openMatch[1]) || (searchOnMatch && searchOnMatch[1])) {
            let target = userPrompt;
            if (openMatch && openMatch[1]) {
              target = openMatch[1].trim();
            } else if (searchOnMatch && searchOnMatch[1] && searchOnMatch[2]) {
              target = `${searchOnMatch[2]} and search for ${searchOnMatch[1]}`.trim();
            }
            target = target.replace(/[.?!;]+$/, '').trim();

            if (target) {
              handledByTool = true;

              sendWS(ws, 'agent:status', { state: 'executing', action: `Executing browser.open ("${target}")...` });

              const result = await executor.execute(
                {
                  id: `req-${Date.now()}`,
                  toolName: 'browser.open',
                  args: { url: target },
                  requestedBy: 'user',
                  timestamp: new Date().toISOString(),
                },
                toolContext
              );

              const outputText = result.success ? result.output : `Failed to open browser: ${result.error}`;
              sendWS(ws, 'agent:stream', { chunk: outputText });
              conversationHistory.push({ role: 'assistant', content: outputText });
            }
          } else if (lowerPrompt.startsWith('search for ')) {
            const query = userPrompt.trim().slice(11).trim();
            handledByTool = true;

            sendWS(ws, 'agent:status', { state: 'executing', action: `Executing browser.search ("${query}")...` });

            const result = await executor.execute(
              {
                id: `req-${Date.now()}`,
                toolName: 'browser.search',
                args: { query },
                requestedBy: 'user',
                timestamp: new Date().toISOString(),
              },
              toolContext
            );

            const outputText = result.success ? result.output : `Search failed: ${result.error}`;
            sendWS(ws, 'agent:stream', { chunk: outputText });
            conversationHistory.push({ role: 'assistant', content: outputText });
          } else if (
            lowerPrompt === 'read this webpage' ||
            lowerPrompt === 'read webpage' ||
            lowerPrompt === 'read page'
          ) {
            handledByTool = true;

            sendWS(ws, 'agent:status', { state: 'executing', action: 'Executing browser.read...' });

            const result = await executor.execute(
              {
                id: `req-${Date.now()}`,
                toolName: 'browser.read',
                args: { maxLength: 3000 },
                requestedBy: 'user',
                timestamp: new Date().toISOString(),
              },
              toolContext
            );

            const outputText = result.success ? result.output : `Failed to read page: ${result.error}`;
            sendWS(ws, 'agent:stream', { chunk: outputText });
            conversationHistory.push({ role: 'assistant', content: outputText });
          } else if (
            lowerPrompt.includes('take a screenshot') ||
            lowerPrompt.includes('take screenshot')
          ) {
            handledByTool = true;

            sendWS(ws, 'agent:status', { state: 'executing', action: 'Executing browser.screenshot...' });

            const result = await executor.execute(
              {
                id: `req-${Date.now()}`,
                toolName: 'browser.screenshot',
                args: { fullPage: true },
                requestedBy: 'user',
                timestamp: new Date().toISOString(),
              },
              toolContext
            );

            const outputText = result.success ? result.output : `Failed to capture screenshot: ${result.error}`;
            sendWS(ws, 'agent:stream', { chunk: outputText });
            conversationHistory.push({ role: 'assistant', content: outputText });
          }

          // Conversational LLM stream fallback if not a direct tool command
          if (!handledByTool) {
            const isNvidiaModel =
              requestedModel.startsWith('meta/') ||
              requestedModel.startsWith('nvidia/') ||
              requestedModel.startsWith('mistralai/') ||
              config.aiProvider === 'nvidia';

            const activeProviderType = isNvidiaModel ? 'nvidia' : config.aiProvider;
            const activeApiKey = isNvidiaModel
              ? config.nvidiaApiKey || config.geminiApiKey
              : config.geminiApiKey;

            const provider = ProviderFactory.createProvider(activeProviderType, {
              apiKey: activeApiKey,
              model: requestedModel,
            });

            sendWS(ws, 'agent:status', { state: 'executing', action: `Streaming response from ${provider.name}...` });

            let fullAssistantText = '';
            const response = await provider.chatStream(
              conversationHistory,
              registry.getToolDefinitions(),
              (chunk) => {
                if (currentToken.isCancelled) return;
                if (chunk.type === 'text' && chunk.content) {
                  fullAssistantText += chunk.content;
                  sendWS(ws, 'agent:stream', { chunk: chunk.content });
                }
              }
            );

            if (currentToken.isCancelled) return;
            const finalContent = response.text || fullAssistantText;
            conversationHistory.push({ role: 'assistant', content: finalContent });
            AuditLogger.getInstance().log('AI_RESPONSE', 'AI response generated.', {
              status: 'SUCCESS',
              metadata: { textLength: finalContent.length },
            });
          }

          sendWS(ws, 'agent:status', { state: 'completed' });
          setTimeout(() => {
            if (!currentToken.isCancelled) {
              sendWS(ws, 'agent:status', { state: 'idle' });
            }
          }, 1500);
        } else if (event.type === 'agent:cancel') {
          activeCancellationFlag.isCancelled = true;
          logger.info('Received cancellation command from UI.');
          sendWS(ws, 'agent:stream', { chunk: '\n\n[Task cancelled by user]' });
          sendWS(ws, 'agent:status', { state: 'idle', action: 'Task cancelled' });
        } else if (event.type === 'chat:clear') {
          activeCancellationFlag.isCancelled = true;
          conversationHistory.length = 1;
          logger.info('Conversation history cleared.');
          sendWS(ws, 'agent:status', { state: 'idle', action: 'History cleared' });
        }
      } catch (err: any) {
        logger.error(`Error processing WebSocket request: ${err.message}`, err);

        const errorMessage =
          err instanceof AppError
            ? err.message
            : `System Error: ${err.message || 'An unexpected error occurred.'}`;

        AuditLogger.getInstance().log('SYSTEM_ERROR', errorMessage, {
          status: 'FAILED',
          error: errorMessage,
        });

        sendWS(ws, 'agent:error', { message: errorMessage });
        sendWS(ws, 'agent:status', { state: 'error', action: 'Error occurred' });
      }
    });

    ws.on('close', () => {
      logger.info(`Client disconnected from Agent WebSocket.`);
    });
  });
}

function sendWS(ws: WebSocket, type: string, payload: any) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type, payload, timestamp: new Date().toISOString() }));
  }
}

bootstrap();
