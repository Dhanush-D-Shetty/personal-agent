import { AIProvider } from './base.provider.js';
import { GeminiProvider } from './gemini.provider.js';
import { NvidiaProvider } from './nvidia.provider.js';
import { ProviderConfig } from './types.js';
import { AppError } from '../utils/errorHandler.js';

export class ProviderFactory {
  /**
   * Instantiates an AIProvider concrete instance based on providerType.
   */
  public static createProvider(providerType: string, config: ProviderConfig): AIProvider {
    const normalizedType = providerType.toLowerCase().trim();

    switch (normalizedType) {
      case 'gemini':
      case 'google':
      case 'google-ai-studio':
        return new GeminiProvider(config);

      case 'nvidia':
      case 'nvidia-nim':
      case 'nvidia-build':
        return new NvidiaProvider(config);

      default:
        throw new AppError(
          `Unsupported AI Provider type: "${providerType}". Supported options are: "gemini", "nvidia".`,
          'UNSUPPORTED_AI_PROVIDER'
        );
    }
  }
}
