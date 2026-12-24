import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkLock } from '../scripts/lib/lock.mjs';

const root = resolve(import.meta.dirname, '..');
const lex = join(root, 'node_modules/.bin/lex');
const strongRef = 'com/atproto/repo/strongRef.json';

describe('third-party Lexicon lock', () => {
  let temp: string;
  let manifest: string;
  let dir: string;
  let locked: string;

  beforeEach(() => {
    temp = mkdtempSync(join(tmpdir(), 'lock-'));
    manifest = join(temp, 'lexicons.json');
    dir = join(temp, 'third-party-lexicons');
    cpSync(join(root, 'lexicons.json'), manifest);
    cpSync(join(root, 'third-party-lexicons'), dir, { recursive: true });
    locked = readFileSync(manifest, 'utf8');
  });

  afterEach(() => rmSync(temp, { recursive: true, force: true }));

  const check = () => checkLock({ manifest, dir, lex });

  it('passes unchanged files', () => {
    expect(check()).toEqual([]);
    expect(readFileSync(manifest, 'utf8')).toBe(locked);
  });

  it('fails on an edited file', () => {
    const file = join(dir, strongRef);
    const doc = JSON.parse(readFileSync(file, 'utf8'));
    doc.description = 'edited';
    const edited = JSON.stringify(doc);
    writeFileSync(file, edited);

    expect(check().join('\n')).toContain('lex install --ci failed');
    expect(readFileSync(manifest, 'utf8')).toBe(locked);
    expect(readFileSync(file, 'utf8')).toBe(edited);
  });

  it('fails on a missing file', () => {
    rmSync(join(dir, strongRef));

    expect(check()).toEqual([`missing file: ${strongRef}`]);
    expect(readFileSync(manifest, 'utf8')).toBe(locked);
  });

  it('fails on an unlisted file and keeps it', () => {
    const extra = join(dir, 'com/atproto/repo/extra.json');
    writeFileSync(extra, '{}');

    expect(check()).toEqual(['not in the lock: com/atproto/repo/extra.json']);
    expect(readFileSync(extra, 'utf8')).toBe('{}');
    expect(readFileSync(manifest, 'utf8')).toBe(locked);
  });
});
