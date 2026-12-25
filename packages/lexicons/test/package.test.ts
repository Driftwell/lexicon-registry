import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
// Imported by name, so this goes through the package's exports into the committed dist/.
import {
  checkAddressProof,
  com,
  isArticleModified,
  isHomepageUrl,
  isLicenseValue,
  license,
  matchImages,
  readOrigin,
} from '@driftwell/lexicons';
import { sectionLines } from '../../../scripts/lib/evolution.mjs';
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

describe('our types without the namespace', () => {
  const { statement } = license;
  const { namespace } = JSON.parse(
    readFileSync(join(import.meta.dirname, '../../../namespace.json'), 'utf8'),
  );
  const value = {
    $type: statement.$type,
    subject: valid,
    license: 'CC-BY-4.0',
    createdAt: '2026-12-25T10:00:00Z',
  };

  it('give the type name as a constant', () => {
    expect(statement.$type).toBe(`${namespace}.license.statement`);
  });

  it('accept a good license statement and reject one without subject.cid', () => {
    expect(statement.$safeParse(value).success).toBe(true);
    expect(statement.$safeParse({ ...value, subject: { uri: valid.uri } }).success).toBe(false);
  });
});

describe('raw files', () => {
  const root = join(import.meta.dirname, '../../..');

  it.each([
    ['lexicons', 'lexicons', 'status.json'],
    ['vectors', 'packages/lexicons/vectors', '.gitkeep'],
  ])('%s are importable by package path, byte for byte', (name, folder, skipped) => {
    const files = readdirSync(join(root, folder), { recursive: true, encoding: 'utf8' }).filter(
      (file) => file.endsWith('.json') && file !== skipped,
    );
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const path = fileURLToPath(import.meta.resolve(`@driftwell/lexicons/${name}/${file}`));
      expect(readFileSync(path)).toEqual(readFileSync(join(root, folder, file)));
    }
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

  it('has a changelog section for its version', () => {
    const changelog = readFileSync(join(import.meta.dirname, '../../../CHANGELOG.md'), 'utf8');
    expect(sectionLines(changelog, manifest.version).join('\n')).toMatch(/^- /m);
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
