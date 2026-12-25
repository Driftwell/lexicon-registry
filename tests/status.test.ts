import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { statusProblems } from '../scripts/lib/status.mjs';
import { sampleFolder } from './sample.js';

describe('type names and status entries', () => {
  const sample = sampleFolder();
  const type = 'net.sample.note.post';
  const entry = { group: 'stage-1', state: 'draft' };

  const problems = (status: unknown, file = 'net/sample/note/post.json', id = type) => {
    sample.write(file, { lexicon: 1, id, defs: {} });
    sample.write('status.json', status);
    return statusProblems(sample.path, 'net.sample');
  };

  it('accepts a matching entry', () => {
    expect(problems({ [type]: entry })).toEqual([]);
  });

  it('accepts a published entry with uri and cid', () => {
    const published = { ...entry, state: 'published', uri: 'at://did:plc:abc/x/y', cid: 'bafy' };
    expect(problems({ [type]: published })).toEqual([]);
  });

  it('passes with nothing to check', () => {
    sample.write('status.json', {});
    expect(statusProblems(sample.path, 'net.sample')).toEqual([]);
    expect(statusProblems(join(sample.path, 'missing'), 'net.sample')).toEqual([]);
  });

  it.each([
    ['a missing entry', {}, 'no entry'],
    ['an extra entry', { [type]: entry, 'net.sample.note.gone': entry }, 'has no Lexicon'],
    ['an unknown group', { [type]: { ...entry, group: 'stage-2' } }, 'group must be'],
    ['an unknown state', { [type]: { ...entry, state: 'done' } }, 'state must be'],
    ['published without uri', { [type]: { ...entry, state: 'published', cid: 'x' } }, 'uri'],
    [
      'published without cid',
      { [type]: { ...entry, state: 'published', uri: 'at://did:plc:abc/x/y' } },
      'cid',
    ],
  ])('fails on %s', (_case, status, message) => {
    expect(problems(status)).toEqual([expect.stringContaining(message)]);
  });

  it('fails on a type outside the namespace', () => {
    const other = 'net.other.note.post';
    expect(problems({ [other]: entry }, 'net/other/note/post.json', other)).toEqual([
      expect.stringContaining('outside the namespace'),
    ]);
  });

  it('fails on a path that differs from the id', () => {
    expect(problems({ [type]: entry }, 'net/sample/post.json')).toEqual([
      expect.stringContaining('does not match the id'),
    ]);
  });
});
