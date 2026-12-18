import { env } from '../../config/env';
import { AppError } from '../../utils/errors';
import { localProvider } from './localProvider';
import { openaiProvider } from './openaiProvider';
import { AiProvider } from './types';

const providers: Record<string, AiProvider> = {
  local: localProvider,
  openai: openaiProvider,
};

export function getAiProvider(): AiProvider {
  const name = (env.AI_PROVIDER || 'local').toLowerCase();
  const provider = providers[name];
  if (!provider) {
    throw new AppError(400, `Unknown AI provider "${name}". Supported: ${Object.keys(providers).join(', ')}`, 'AI_PROVIDER_UNKNOWN');
  }
  if (!provider.isConfigured()) {
    throw new AppError(
      503,
      `AI provider "${name}" is not configured. Check server environment variables or switch AI_PROVIDER to "local".`,
      'AI_PROVIDER_NOT_CONFIGURED'
    );
  }
  return provider;
}

export function getProviderStatus() {
  return Object.values(providers).map((p) => ({ name: p.name, configured: p.isConfigured(), active: p.name === env.AI_PROVIDER }));
}
