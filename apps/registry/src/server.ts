import { serve } from '@hono/node-server';
import { createApp } from './app.ts';
import { loadSettings, type Settings } from './settings.ts';

let settings: Settings;
let app;
try {
  settings = loadSettings(process.env);
  app = createApp(settings);
} catch (error) {
  console.error((error as Error).message);
  process.exit(1);
}

const server = serve({ fetch: app.fetch, port: settings.port, hostname: settings.host }, (info) => {
  console.log(`Listening on http://${settings.host}:${info.port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close();
    process.exit(0);
  });
}
