import { AIProvider } from './base.provider.js';
import {
  LLMMessage,
  LLMToolDefinition,
  LLMResponse,
  LLMStreamChunk,
  ProviderConfig,
} from './types.js';
import { AppError } from '../utils/errorHandler.js';
import https from 'https';
import { URL } from 'url';

export class GeminiProvider extends AIProvider {
  public readonly id = 'gemini';
  public readonly name = 'Google Gemini';

  private baseUrl = 'https://generativelanguage.googleapis.com/v1beta';

  constructor(config: ProviderConfig) {
    super(config);
    this.logger.info(`GeminiProvider instantiated using model "${config.model}"`);
  }

  public async chat(
    messages: LLMMessage[],
    tools?: LLMToolDefinition[]
  ): Promise<LLMResponse> {
    this.validateApiKey();

    const modelName = this.config.model || 'gemini-3.6-flash';
    const endpoint = `${this.baseUrl}/models/${modelName}:generateContent?key=${this.config.apiKey}`;
    const payload = this.buildGeminiPayload(messages, tools);

    this.logger.info(`Sending non-streaming chat request to Gemini model "${modelName}"...`);

    const json = await this.makeHttpsRequest(endpoint, payload);
    return this.parseGeminiResponse(json);
  }

  public async chatStream(
    messages: LLMMessage[],
    tools?: LLMToolDefinition[],
    onChunk?: (chunk: LLMStreamChunk) => void
  ): Promise<LLMResponse> {
    this.validateApiKey();

    const modelName = this.config.model || 'gemini-3.6-flash';
    const endpoint = `${this.baseUrl}/models/${modelName}:streamGenerateContent?alt=sse&key=${this.config.apiKey}`;
    const payload = this.buildGeminiPayload(messages, tools);

    this.logger.info(`Starting streaming chat request to Gemini model "${modelName}"...`);

    return new Promise<LLMResponse>((resolve, reject) => {
      const urlObj = new URL(endpoint);
      const postData = JSON.stringify(payload);

      const req = https.request(
        urlObj,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(postData),
          },
        },
        (res) => {
          let fullText = '';

          if (res.statusCode && res.statusCode >= 400) {
            let errorBody = '';
            res.on('data', (chunk) => {
              errorBody += chunk.toString();
            });
            res.on('end', () => {
              reject(this.handleHttpErrorStatus(res.statusCode || 500, errorBody));
            });
            return;
          }

          let buffer = '';

          res.on('data', (chunk) => {
            buffer += chunk.toString();
            const lines = buffer.split('\n');
            buffer = lines.pop() || ''; // keep incomplete last line in buffer

            for (const line of lines) {
              const trimmed = line.trim();
              if (trimmed.startsWith('data: ')) {
                const jsonStr = trimmed.slice(6);
                if (jsonStr === '[DONE]') continue;

                try {
                  const data = JSON.parse(jsonStr);
                  const candidateText =
                    data.candidates?.[0]?.content?.parts?.[0]?.text || '';
                  if (candidateText) {
                    fullText += candidateText;
                    if (onChunk) {
                      onChunk({ type: 'text', content: candidateText });
                    }
                  }
                } catch {
                  // Ignore JSON parse errors on partial stream lines
                }
              }
            }
          });

          res.on('end', () => {
            if (onChunk) {
              onChunk({ type: 'done' });
            }
            resolve({
              text: fullText,
            });
          });
        }
      );

      req.on('error', (err) => {
        reject(
          new AppError(
            `Network error communicating with Google Gemini API: ${err.message}`,
            'NETWORK_ERROR'
          )
        );
      });

      req.write(postData);
      req.end();
    });
  }

  private validateApiKey(): void {
    if (!this.config.apiKey || this.config.apiKey.trim() === '' || this.config.apiKey === 'your_gemini_api_key_here') {
      throw new AppError(
        'Gemini API Key is not configured. Please add a valid GEMINI_API_KEY to your .env file.',
        'MISSING_API_KEY'
      );
    }
  }

  private buildGeminiPayload(
    messages: LLMMessage[],
    tools?: LLMToolDefinition[]
  ): Record<string, any> {
    const contents = messages.map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    const payload: Record<string, any> = { contents };

    if (tools && tools.length > 0) {
      payload.tools = [
        {
          functionDeclarations: tools.map((t) => ({
            name: t.name,
            description: t.description,
            parameters: t.parameters,
          })),
        },
      ];
    }

    return payload;
  }

  private async makeHttpsRequest(endpoint: string, payload: any): Promise<any> {
    return new Promise((resolve, reject) => {
      const urlObj = new URL(endpoint);
      const postData = JSON.stringify(payload);

      const req = https.request(
        urlObj,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(postData),
          },
        },
        (res) => {
          let body = '';
          res.on('data', (chunk) => {
            body += chunk.toString();
          });

          res.on('end', () => {
            if (res.statusCode && res.statusCode >= 400) {
              reject(this.handleHttpErrorStatus(res.statusCode, body));
              return;
            }

            try {
              const json = JSON.parse(body);
              resolve(json);
            } catch (e: any) {
              reject(
                new AppError(
                  `Invalid JSON response from Google Gemini API: ${e.message}`,
                  'INVALID_API_RESPONSE'
                )
              );
            }
          });
        }
      );

      req.on('error', (err) => {
        reject(
          new AppError(
            `Network failure connecting to Gemini API: ${err.message}`,
            'NETWORK_ERROR'
          )
        );
      });

      req.write(postData);
      req.end();
    });
  }

  private parseGeminiResponse(json: any): LLMResponse {
    const candidate = json.candidates?.[0];
    if (!candidate) {
      throw new AppError(
        'Gemini API returned an empty response candidate.',
        'INVALID_API_RESPONSE'
      );
    }

    const textPart = candidate.content?.parts?.[0]?.text || '';
    return {
      text: textPart,
      usage: json.usageMetadata
        ? {
            promptTokens: json.usageMetadata.promptTokenCount || 0,
            completionTokens: json.usageMetadata.candidatesTokenCount || 0,
            totalTokens: json.usageMetadata.totalTokenCount || 0,
          }
        : undefined,
    };
  }

  private handleHttpErrorStatus(statusCode: number, responseBody: string): AppError {
    this.logger.error(`Gemini API HTTP Error [${statusCode}]: ${responseBody}`);

    if (statusCode === 400 || statusCode === 401) {
      if (responseBody.includes('API_KEY_INVALID') || responseBody.includes('API key not valid')) {
        return new AppError(
          'Invalid Gemini API Key. Please verify your GEMINI_API_KEY in the .env file.',
          'INVALID_API_KEY'
        );
      }
      return new AppError(
        `Gemini API Bad Request (400): ${responseBody}`,
        'BAD_REQUEST'
      );
    }

    if (statusCode === 429) {
      return new AppError(
        'Gemini API Rate Limit exceeded (429). Please wait a moment before sending more prompts.',
        'RATE_LIMIT_EXCEEDED'
      );
    }

    if (statusCode >= 500) {
      return new AppError(
        `Google Gemini API service error (${statusCode}). Please try again later.`,
        'PROVIDER_SERVER_ERROR'
      );
    }

    return new AppError(
      `Gemini API Error [HTTP ${statusCode}]: ${responseBody}`,
      'API_ERROR'
    );
  }
}
