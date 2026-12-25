import { Hono, type Context } from 'hono';
import { loadContent } from './content.ts';
import { gardenSource } from './garden.ts';
import { cachedSource, limitedRequest } from './guard.ts';
import { rateLimiter } from './limit.ts';
import { isDocument } from './markdown.ts';
import { search } from './results.ts';
import { MAX_QUERY } from './search.ts';
import type { Settings } from './settings.ts';
import { isNsid, Unavailable, type NetworkSource } from './source.ts';
import { STYLE } from './style.ts';
import * as views from './views.ts';

const HEADERS = {
  'content-security-policy':
    "default-src 'none'; style-src 'self'; img-src data:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
};

/** The source that the settings ask for; none when network search is off. */
export function networkSource(settings: Settings): NetworkSource | undefined {
  if (!settings.networkSearch) return undefined;
  const request = limitedRequest({
    timeoutMs: settings.networkTimeoutMs,
    maxBytes: settings.networkMaxBytes,
  });
  return cachedSource(gardenSource(settings.networkSourceUrl, request));
}

function clientAddress(c: Context, trustProxy: boolean): string {
  if (trustProxy) {
    const forwarded = c.req.header('x-forwarded-for')?.split(',').at(-1)?.trim();
    if (forwarded) return forwarded;
  }
  const env = c.env as { incoming?: { socket?: { remoteAddress?: string } } } | undefined;
  return env?.incoming?.socket?.remoteAddress ?? 'unknown';
}

const isProgram = (path: string) => path.startsWith('/api/') || path.startsWith('/xrpc/');

export function createApp(settings: Settings, options: { now?: () => number } = {}): Hono {
  const content = loadContent(settings.contentRoot, settings.repositoryUrl);
  const source = networkSource(settings);
  const wait = rateLimiter(settings.rateLimitPerMinute, options.now);
  const app = new Hono();

  const error = (c: Context, status: 400 | 404 | 429 | 500 | 502, name: string, message: string) =>
    c.json({ error: name, message }, status);
  const page = (c: Context, status: 400 | 404 | 429 | 500 | 502, title: string, message: string) =>
    c.html(views.messagePage(title, message), status);

  app.use(async (c, next) => {
    for (const [name, value] of Object.entries(HEADERS)) c.header(name, value);
    const seconds = wait(clientAddress(c, settings.trustProxy));
    if (seconds > 0) {
      c.header('retry-after', String(seconds));
      const message = `Too many requests. Try again in ${seconds} seconds.`;
      return isProgram(c.req.path)
        ? error(c, 429, 'RateLimitExceeded', message)
        : page(c, 429, 'Too many requests', message);
    }
    await next();
  });

  app.get('/style.css', (c) => {
    c.header('content-type', 'text/css; charset=utf-8');
    c.header('cache-control', 'public, max-age=3600');
    return c.body(STYLE);
  });

  app.get('/', (c) => c.html(views.homePage(content)));
  app.get('/before-you-create', (c) => c.html(views.beforePage()));

  app.get('/docs/:name', (c) => {
    const name = c.req.param('name');
    const document = isDocument(name) ? content.documents.get(name) : undefined;
    return document
      ? c.html(views.documentPage(document))
      : page(c, 404, 'Not found', 'There is no such page.');
  });

  app.get('/lexicons/:nsid', async (c) => {
    const nsid = c.req.param('nsid');
    const ours = content.types.get(nsid);
    if (ours) return c.html(views.typePage(ours, settings));
    const missing = () => page(c, 404, 'Not found', 'There is no such Lexicon here.');
    if (!source || !isNsid(nsid)) return missing();
    try {
      const resolved = await source.resolve(nsid);
      return resolved ? c.html(views.networkPage(nsid, resolved)) : missing();
    } catch (failure) {
      if (!(failure instanceof Unavailable)) throw failure;
      return page(c, 502, 'Not available', 'The network source cannot show this Lexicon now.');
    }
  });

  app.get('/search', async (c) => {
    const query = (c.req.query('q') ?? '').trim();
    if (query.length > MAX_QUERY) {
      return page(c, 400, 'Search text too long', `Use at most ${MAX_QUERY} characters.`);
    }
    const found = query ? await search(query, content, source, settings.repositoryUrl) : undefined;
    return c.html(views.searchPage(query, found, settings));
  });

  app.get('/api/search', async (c) => {
    const query = (c.req.query('q') ?? '').trim();
    if (!query || query.length > MAX_QUERY) {
      return error(c, 400, 'InvalidRequest', `q must have 1 to ${MAX_QUERY} characters`);
    }
    return c.json({ query, ...(await search(query, content, source, settings.repositoryUrl)) });
  });

  app.get('/xrpc/com.atproto.lexicon.resolveLexicon', async (c) => {
    const nsid = c.req.query('nsid') ?? '';
    if (!isNsid(nsid)) return error(c, 400, 'InvalidRequest', 'nsid must be a type name');
    const ours = content.types.get(nsid);
    if (ours) return c.json({ ...ours.published, schema: ours.schema });
    const missing = () => error(c, 404, 'NotFound', 'Lexicon not found');
    if (!source) return missing();
    try {
      const resolved = await source.resolve(nsid);
      return resolved ? c.json(resolved) : missing();
    } catch (failure) {
      if (!(failure instanceof Unavailable)) throw failure;
      return error(c, 502, 'UpstreamFailure', 'The network source cannot answer');
    }
  });

  app.notFound((c) =>
    isProgram(c.req.path)
      ? error(c, 404, 'NotFound', 'There is no such method')
      : page(c, 404, 'Not found', 'There is no such page.'),
  );

  app.onError((failure, c) => {
    // Only where it failed: a message could repeat what the client sent.
    const frames = failure.stack?.split('\n').filter((line) => /^\s+at /.test(line)) ?? [];
    console.error([`Request failed: ${failure.name}`, ...frames].join('\n'));
    return isProgram(c.req.path)
      ? error(c, 500, 'InternalServerError', 'The request failed')
      : page(c, 500, 'Error', 'The request failed.');
  });

  return app;
}
