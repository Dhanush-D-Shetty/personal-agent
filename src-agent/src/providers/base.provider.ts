import {
  LLMMessage,
  LLMToolDefinition,
  LLMResponse,
  LLMStreamChunk,
  ProviderConfig,
} from './types.js';
import { Logger } from '../utils/logger.js';

export abstract class AIProvider {
  public abstract readonly id: string;
  public abstract readonly name: string;

  protected logger: Logger;
  protected config: ProviderConfig;

  constructor(config: ProviderConfig) {
    this.config = config;
    this.logger = new Logger(`AIProvider:${this.constructor.name}`);
  }

  /**
   * Executes a synchronous chat completion with tool calling support.
   */
  public abstract chat(
    messages: LLMMessage[],
    tools?: LLMToolDefinition[]
  ): Promise<LLMResponse>;

  /**
   * Executes a streaming chat completion, firing callbacks on incremental text/tool chunks.
   */
  public abstract chatStream(
    messages: LLMMessage[],
    tools?: LLMToolDefinition[],
    onChunk?: (chunk: LLMStreamChunk) => void
  ): Promise<LLMResponse>;
}
