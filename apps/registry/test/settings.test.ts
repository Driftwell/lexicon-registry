import { describe, expect, it } from 'vitest';
import { loadSettings } from '../src/settings.ts';
import { root } from './helpers.ts';

describe('settings', () => {
  it('has defaults, and treats an empty value as unset', () => {
    expect(loadSettings({ NETWORK_SEARCH: '' })).toEqual({
      port: 3000,
      host: '127.0.0.1',
      contentRoot: root,
      repositoryUrl: 'https://github.com/Driftwell/lexicon-registry',
      networkSearch: false,
      networkSourceUrl: 'https://lexicon.garden',
      networkTimeoutMs: 3000,
      networkMaxBytes: 262_144,
      rateLimitPerMinute: 60,
      trustProxy: false,
    });
  });

  it.each([
    ['PORT', '65536'],
    ['HOST', 'a b'],
    ['CONTENT_ROOT', '/nowhere'],
    ['REPOSITORY_URL', 'ftp://example.invalid/x'],
    ['NETWORK_SEARCH', 'yes'],
    ['NETWORK_SOURCE_URL', 'lexicon.garden'],
    ['NETWORK_TIMEOUT_MS', '0'],
    ['NETWORK_MAX_BYTES', '1.5'],
    ['RATE_LIMIT_PER_MINUTE', '-1'],
    ['TRUST_PROXY', 'true'],
  ])('refuses %s=%s and names it', (name, value) => {
    expect(() => loadSettings({ [name]: value })).toThrow(`Invalid setting ${name}:`);
  });
});
