// Limits on everything that goes to the network source.
import type { Request } from './garden.ts';
import { Unavailable, type NetworkSource } from './source.ts';

/** A generic client name, without contact details. */
export const USER_AGENT = 'lexicon-registry';

export const CACHE_MS = 60_000;
export const CACHE_ENTRIES = 100;
export const CALLS_PER_MINUTE = 60;

/**
 * A request with a time limit that covers the body, a size limit counted while
 * reading, and a cap on calls per minute. Redirects are not followed.
 */
export function limitedRequest(options: {
  timeoutMs: number;
  maxBytes: number;
  callsPerMinute?: number;
  now?: () => number;
}): Request {
  const { timeoutMs, maxBytes, callsPerMinute = CALLS_PER_MINUTE, now = Date.now } = options;
  let calls: number[] = [];

  return async (url, init) => {
    calls = calls.filter((time) => time > now() - 60_000);
    if (calls.length >= callsPerMinute) throw new Unavailable('too many calls');
    calls.push(now());

    try {
      const headers = new Headers(init?.headers);
      headers.set('user-agent', USER_AGENT);
      const response = await fetch(url, {
        ...init,
        headers,
        redirect: 'manual',
        signal: AbortSignal.timeout(timeoutMs),
      });
      const chunks: Uint8Array[] = [];
      let size = 0;
      // Leaving the loop early cancels the rest of the body.
      for await (const chunk of response.body ?? []) {
        size += chunk.byteLength;
        if (size > maxBytes) throw new Unavailable('answer too large');
        chunks.push(chunk);
      }
      return { status: response.status, body: Buffer.concat(chunks).toString('utf8') };
    } catch (error) {
      if (error instanceof Unavailable) throw error;
      throw new Unavailable('request failed');
    }
  };
}

/** Reuses successful answers for a short time, in memory, a bounded number of them. */
export function cachedSource(
  source: NetworkSource,
  { ttlMs = CACHE_MS, entries = CACHE_ENTRIES, now = Date.now } = {},
): NetworkSource {
  const cache = new Map<string, { expires: number; value: Promise<unknown> }>();

  // Entries are in the order of their expiry, so the expired ones come first.
  const sweep = () => {
    for (const [key, { expires }] of cache) {
      if (expires > now()) break;
      cache.delete(key);
    }
  };
  setInterval(sweep, ttlMs).unref();

  function once<T>(key: string, load: () => Promise<T>): Promise<T> {
    sweep();
    const kept = cache.get(key);
    if (kept) return kept.value as Promise<T>;
    const entry = { expires: now() + ttlMs, value: load() };
    cache.set(key, entry);
    const [oldest] = cache.keys();
    if (cache.size > entries && oldest !== undefined) cache.delete(oldest);
    entry.value.catch(() => {
      if (cache.get(key) === entry) cache.delete(key);
    });
    return entry.value;
  }

  return {
    search: (query) => once(`search ${query}`, () => source.search(query)),
    resolve: (nsid) => once(`resolve ${nsid}`, () => source.resolve(nsid)),
  };
}
