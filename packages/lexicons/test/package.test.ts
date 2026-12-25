import { readFileSync } from 'node:fs';
import { join } from 'node:path';
// Imported by name, so this goes through the package's exports into the committed dist/.
import {
  checkAddressProof,
  com,
  isArticleModified,
  isHomepageUrl,
  isLicenseValue,
  matchImages,
  readOrigin,
} from '@driftwell/lexicons';
import { describe, expect, it } from 'vitest';

const { strongRef } = com.atproto.repo;

const valid = {
  uri: 'at://did:plc:abcdefghijklmnopqrstuvwx/net.sample.note/3lab2c',
  cid: 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4',
};

describe('com.atproto.repo.strongRef validator', () => {
  it('accepts a valid value', () => {
    expect(strongRef.$safeParse(valid).success).toBe(true);
  });

  it.each([
    ['a missing uri', { cid: valid.cid }],
    ['a missing cid', { uri: valid.uri }],
    ['a malformed uri', { ...valid, uri: 'https://sample.net/note' }],
    ['a malformed cid', { ...valid, cid: 'not-a-cid' }],
  ])('rejects %s', (_case, value) => {
    expect(strongRef.$safeParse(value).success).toBe(false);
  });
});

describe('rules', () => {
  const content = { $type: 'at.markpub.markdown', text: { markdown: '![a](https://a.example/a)' } };

  it('are exported, one of each module', async () => {
    expect(isLicenseValue('MIT')).toBe(true);
    expect(readOrigin(undefined)).toBe('not-stated');
    expect(isArticleModified({ title: 'a', content }, { title: 'b', content })).toBe(true);
    expect(matchImages(content).unmatchedImages).toEqual(['https://a.example/a']);
    expect(isHomepageUrl('https://a.example/')).toBe(true);
    const proof = await checkAddressProof({ publication: {}, uri: valid.uri, acceptedKeys: [] });
    expect(proof).toEqual({ valid: false, reason: 'no-proof' });
  });
});

describe('package manifest', () => {
  const manifest = JSON.parse(readFileSync(join(import.meta.dirname, '../package.json'), 'utf8'));

  it('is private, so npm refuses to publish it', () => {
    expect(manifest.private).toBe(true);
  });

  it('runs no script when installed', () => {
    const scripts = Object.keys(manifest.scripts ?? {});
    const lifecycle = ['preinstall', 'install', 'postinstall', 'prepare', 'prepack', 'prepublish'];
    expect(scripts.filter((name) => lifecycle.includes(name))).toEqual([]);
  });

  it('depends only on versions from npm', () => {
    const fields = ['dependencies', 'peerDependencies', 'optionalDependencies'];
    for (const range of fields.flatMap((field) => Object.values(manifest[field] ?? {}))) {
      expect(range).toMatch(/^[\^~]?\d+\.\d+\.\d+/);
    }
  });
});
