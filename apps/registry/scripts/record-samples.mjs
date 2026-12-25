// Records answers of Lexicon Garden for the tests. It only reads. Run it by hand;
// validation never does. usage: node apps/registry/scripts/record-samples.mjs
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const base = 'https://lexicon.garden';
const folder = resolve(import.meta.dirname, '..', 'test', 'fixtures');
const headers = { 'user-agent': 'lexicon-registry', accept: 'application/json' };

/**
 * @param {string} name
 * @param {string} path
 * @param {object} [body]
 */
async function record(name, path, body) {
  const response = await fetch(`${base}${path}`, {
    headers: { ...headers, 'content-type': 'application/json' },
    signal: AbortSignal.timeout(30_000),
    ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
  });
  const sample = {
    origin: `Recorded from ${base}${path}`,
    recorded: new Date().toISOString().slice(0, 10),
    ...(body ? { request: body } : {}),
    status: response.status,
    body: await response.json(),
  };
  writeFileSync(join(folder, `${name}.json`), `${JSON.stringify(sample, null, 2)}\n`);
  console.log(`${name}: HTTP ${response.status}`);
}

/**
 * @param {string} query
 * @param {boolean} everyone
 */
const search = (query, everyone) => ({
  jsonrpc: '2.0',
  id: 1,
  method: 'tools/call',
  params: {
    name: 'search_lexicons',
    arguments: {
      query,
      mode: 'keyword',
      limit: 20,
      ...(everyone ? { include_non_authoritative: true } : {}),
    },
  },
});

const resolvePath = '/xrpc/com.atproto.lexicon.resolveLexicon?nsid=';
await record('search-license', '/mcp', search('license', false));
await record('search-license-all', '/mcp', search('license', true));
await record('search-none', '/mcp', search('zzqxjvwkpt', false));
await record('resolve-found', `${resolvePath}fm.freemix.license.grant`);
await record('resolve-not-found', `${resolvePath}test.invalid.nothing`);
