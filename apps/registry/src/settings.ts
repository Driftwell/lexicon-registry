import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

export interface Settings {
  port: number;
  host: string;
  contentRoot: string;
  repositoryUrl: string;
  networkSearch: boolean;
  networkSourceUrl: string;
  networkTimeoutMs: number;
  networkMaxBytes: number;
  rateLimitPerMinute: number;
  trustProxy: boolean;
}

type Environment = Record<string, string | undefined>;

const invalid = (name: string, expected: string): Error =>
  new Error(`Invalid setting ${name}: expected ${expected}`);

/** Reads the settings from the environment. An empty value counts as unset. */
export function loadSettings(env: Environment): Settings {
  const text = (name: string, fallback: string): string => env[name] || fallback;

  const toggle = (name: string): boolean => {
    const value = text(name, 'off');
    if (value !== 'on' && value !== 'off') throw invalid(name, '"on" or "off"');
    return value === 'on';
  };

  const integer = (name: string, fallback: number, min: number, max: number): number => {
    const value = text(name, String(fallback));
    const number = Number(value);
    if (!/^\d+$/.test(value) || number < min || number > max) {
      throw invalid(name, `a whole number from ${min} to ${max}`);
    }
    return number;
  };

  const url = (name: string, fallback: string): string => {
    const value = text(name, fallback);
    const parsed = URL.parse(value);
    if (
      !parsed ||
      !['http:', 'https:'].includes(parsed.protocol) ||
      parsed.search !== '' ||
      parsed.hash !== '' ||
      parsed.username !== '' ||
      parsed.password !== ''
    ) {
      throw invalid(name, 'an http or https URL without query, fragment or user');
    }
    return value.replace(/\/+$/, '');
  };

  const host = text('HOST', '127.0.0.1');
  if (/\s|\//.test(host)) throw invalid('HOST', 'a host name or IP address');

  const contentRoot = resolve(text('CONTENT_ROOT', resolve(import.meta.dirname, '..', '..', '..')));
  if (!existsSync(join(contentRoot, 'namespace.json'))) {
    throw invalid('CONTENT_ROOT', 'a folder that holds namespace.json');
  }

  return {
    port: integer('PORT', 3000, 0, 65_535),
    host,
    contentRoot,
    repositoryUrl: url('REPOSITORY_URL', 'https://github.com/Driftwell/lexicon-registry'),
    networkSearch: toggle('NETWORK_SEARCH'),
    networkSourceUrl: url('NETWORK_SOURCE_URL', 'https://lexicon.garden'),
    networkTimeoutMs: integer('NETWORK_TIMEOUT_MS', 3000, 1, 60_000),
    networkMaxBytes: integer('NETWORK_MAX_BYTES', 262_144, 1, 10_485_760),
    rateLimitPerMinute: integer('RATE_LIMIT_PER_MINUTE', 60, 1, 1_000_000),
    trustProxy: toggle('TRUST_PROXY'),
  };
}
