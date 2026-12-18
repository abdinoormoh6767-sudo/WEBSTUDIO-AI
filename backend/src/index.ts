import { createApp } from './app';
import { env } from './config/env';
import { checkDb, disconnectDb } from './config/db';

async function main() {
  const app = createApp();
  await checkDb();
  console.log('Connected to database');

  const server = app.listen(env.PORT, () => {
    console.log(`WEBSTUDIO AI backend listening on http://localhost:${env.PORT}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}, shutting down...`);
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

main().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
