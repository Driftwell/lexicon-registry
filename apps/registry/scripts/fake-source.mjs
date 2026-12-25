// A stand-in for Lexicon Garden that replays the recorded samples, for tests and
// for a local demo. usage: node apps/registry/scripts/fake-source.mjs [port]
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';

const folder = resolve(import.meta.dirname, '..', 'test', 'fixtures');

/** @param {string} name */
export const sample = (name) => JSON.parse(readFileSync(join(folder, `${name}.json`), 'utf8'));

/**
 * The recorded answer to a request: the search for "license", or no matches for
 * any other words; the one recorded Lexicon, or "not found".
 *
 * @param {string} url Path and query.
 * @param {string} body
 */
function answer(url, body) {
  const { pathname, searchParams } = new URL(url, 'http://localhost');
  if (pathname === '/mcp') {
    const { query, include_non_authoritative: everyone } = JSON.parse(body).params.arguments;
    if (query.toLowerCase() !== 'license') return sample('search-none');
    return sample(everyone ? 'search-license-all' : 'search-license');
  }
  const found = sample('resolve-found');
  return searchParams.get('nsid') === found.body.schema.id ? found : sample('resolve-not-found');
}

/**
 * @param {number} [port]
 * @returns {Promise<{ url: string, close: () => void }>}
 */
export function startFakeSource(port = 0) {
  const server = createServer((request, response) => {
    let body = '';
    request.on('data', (chunk) => (body += chunk));
    request.on('end', () => {
      const recorded = answer(request.url ?? '/', body);
      // No connection is kept open: a client can reuse one just as the server
      // closes it for being idle, and then its request fails.
      response.writeHead(recorded.status, {
        'content-type': 'application/json',
        connection: 'close',
      });
      response.end(JSON.stringify(recorded.body));
    });
  });
  return new Promise((done) => {
    server.listen(port, '127.0.0.1', () => {
      const address = /** @type {import('node:net').AddressInfo} */ (server.address());
      done({
        url: `http://127.0.0.1:${address.port}`,
        close: () => {
          server.closeAllConnections();
          server.close();
        },
      });
    });
  });
}

if (process.argv[1] === import.meta.filename) {
  const { url } = await startFakeSource(Number(process.argv[2] ?? 3001));
  console.log(`Replaying recorded answers on ${url}`);
}
