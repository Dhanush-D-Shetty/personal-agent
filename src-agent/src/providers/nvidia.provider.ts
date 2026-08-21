import { AIProvider } from './base.provider.js';
import { LLMMessage, LLMResponse, LLMStreamChunk, ProviderConfig } from './types.js';
import { AppError } from '../utils/errorHandler.js';
import https from 'https';
import { URL } from 'url';

export class NvidiaProvider extends AIProvider {
  public readonly id = 'nvidia';
  public readonly name = 'NVIDIA NIM API';
  private readonly baseUrl = 'https://integrate.api.nvidia.com/v1/chat/completions';

  constructor(config: ProviderConfig) {
    super(config);
    if (!this.config.apiKey) {
      throw new AppError(
        'NVIDIA API Key is missing. Please configure NVIDIA_API_KEY in your .env file or settings.',
        'MISSING_NVIDIA_API_KEY'
      );
    }
  }

  public async chatStream(
    messages: LLMMessage[],
    _tools: any[],
    onChunk?: (chunk: LLMStreamChunk) => void
  ): Promise<LLMResponse> {
    const formattedMessages = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const modelName = this.config.model || 'meta/llama-3.3-70b-instruct';

    this.logger.info(`Sending streaming chat request to NVIDIA API [Model: ${modelName}]...`);

    const payload = {
      model: modelName,
      messages: formattedMessages,
      temperature: this.config.temperature ?? 0.7,
      max_tokens: this.config.maxTokens ?? 2048,
      stream: true,
    };

    return new Promise<LLMResponse>((resolve, reject) => {
      const urlObj = new URL(this.baseUrl);
      const postData = JSON.stringify(payload);

      const req = https.request(
        urlObj,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.config.apiKey}`,
            Accept: 'text/event-stream',
            'Content-Length': Buffer.byteLength(postData),
          },
        },
        (res) => {
          if (res.statusCode && res.statusCode >= 400) {
            let errorBody = '';
            res.on('data', (c) => (errorBody += c.toString('utf-8')));
            res.on('end', () => {
              reject(
                new AppError(
                  `NVIDIA API HTTP Error [${res.statusCode}]: ${errorBody}`,
                  'NVIDIA_API_ERROR'
                )
              );
            });
            return;
          }

          let fullText = '';
          let buffer = '';

          res.on('data', (chunkBuffer) => {
            const chunkStr = chunkBuffer.toString('utf-8');
            buffer += chunkStr;
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed || trimmed === 'data: [DONE]') continue;

              if (trimmed.startsWith('data: ')) {
                try {
                  const json = JSON.parse(trimmed.slice(6));
                  const deltaContent = json.choices?.[0]?.delta?.content || '';
                  if (deltaContent) {
                    fullText += deltaContent;
                    if (onChunk) {
                      onChunk({ type: 'text', content: deltaContent });
                    }
                  }
                } catch {
                  // ignore parse errors for partial chunks
                }
              }
            }
          });

          res.on('end', () => {
            if (onChunk) {
              onChunk({ type: 'done' });
            }
            resolve({ text: fullText });
          });

          res.on('error', (err) => reject(err));
        }
      );

      req.on('error', (err) => {
        reject(new AppError(`Network Error connecting to NVIDIA API: ${err.message}`, 'NETWORK_ERROR'));
      });

      req.write(postData);
      req.end();
    });
  }

  public async chat(messages: LLMMessage[]): Promise<LLMResponse> {
    return this.chatStream(messages, []);
  }
}
