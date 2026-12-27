import { createApp } from './app.js';
import { loadConfig } from './config/env.js';
import { createProvider } from './providers/index.js';

const config = loadConfig();
const provider = createProvider(config.PROVIDER, config.DIMPIIIX_API_KEY);
const server = createApp(config, provider).listen(config.PORT, (error?: Error) => {
  if (error) throw error;
  console.log(`NumInfo API listening on port ${config.PORT} (provider: ${provider.name})`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => server.close(() => process.exit(0)));
}
