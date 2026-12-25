import { l } from '@atproto/lex';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { exampleProblems } from '../scripts/lib/examples.mjs';
import { sampleFolder } from './sample.js';

const strongRefFile = 'com/atproto/repo/strongRef.json';
const lexicon = readFileSync(
  resolve(import.meta.dirname, '../third-party-lexicons', strongRefFile),
  'utf8',
);
const cid = 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4';
const good = { uri: 'at://did:plc:abcdefghijklmnopqrstuvwx/net.sample.note/3lab2c', cid };
const bad = { cid };

describe('checking examples', () => {
  const sample = sampleFolder();
  const type = 'com.atproto.repo.strongRef';

  const check = (load: (nsid: string) => Promise<unknown>) =>
    exampleProblems({
      lexicons: join(sample.path, 'lexicons'),
      examples: join(sample.path, 'examples'),
      load,
    });
  const strongRef = (examples: Record<string, unknown>) => {
    sample.write(`lexicons/${strongRefFile}`, lexicon);
    for (const [file, value] of Object.entries(examples)) sample.write(`examples/${file}`, value);
    return check(
      async () => (await import('../packages/lexicons/dist/index.js')).com.atproto.repo.strongRef,
    );
  };
  const both = { [`${type}/valid/a.json`]: good, [`${type}/invalid/b.json`]: bad };

  it('passes a valid and an invalid example', async () => {
    expect(await strongRef(both)).toEqual([]);
  });

  it('passes with nothing to check', async () => {
    expect(await check(async () => ({}))).toEqual([]);
  });

  it.each(['valid', 'invalid'])('fails without a %s example', async (missing) => {
    const examples = Object.fromEntries(
      Object.entries(both).filter(([file]) => !file.includes(`/${missing}/`)),
    );
    expect(await strongRef(examples)).toEqual([`${type}: has no ${missing} example`]);
  });

  it('fails when an invalid example validates', async () => {
    expect(await strongRef({ ...both, [`${type}/invalid/c.json`]: good })).toEqual([
      `${type}/invalid/c.json: accepted, but is under invalid/`,
    ]);
  });

  it('fails when a valid example is rejected', async () => {
    expect(await strongRef({ ...both, [`${type}/valid/c.json`]: bad })).toEqual([
      `${type}/valid/c.json: rejected, but is under valid/`,
    ]);
  });

  it('fails on a file that is not JSON', async () => {
    expect(await strongRef({ ...both, [`${type}/invalid/c.json`]: '{' })).toEqual([
      expect.stringContaining('c.json'),
    ]);
  });

  it.each([
    'net.sample.other/valid/a.json',
    `${type}/other/a.json`,
    `${type}/valid/missingDef/a.json`,
    `${type}/valid/a.txt`,
    `${type}/a.json`,
  ])('fails on the unmatched file %s', async (file) => {
    expect(await strongRef({ ...both, [file]: good })).toEqual([
      `${file}: does not match a definition of our Lexicons`,
    ]);
  });

  describe('methods and other definitions', () => {
    const nsid = 'net.sample.note.getPost';
    const load = async () => ({
      $params: l.params({ limit: l.integer() }),
      $output: l.jsonPayload({ text: l.string() }),
      name: l.string({ maxLength: 3 }),
      main: { errors: ['Forbidden'] },
    });
    const method = (kind: string, examples: Record<string, unknown>) => {
      sample.write('lexicons/net/sample/note/getPost.json', {
        lexicon: 1,
        id: nsid,
        defs: { main: { type: kind }, name: { type: 'string' } },
      });
      for (const [file, value] of Object.entries(examples)) {
        sample.write(`examples/${nsid}/${file}`, value);
      }
      return check(load);
    };

    it('validates each part of a method, and definitions in their folder', async () => {
      const problems = await method('query', {
        'valid/a.json': { params: { limit: 1 }, output: { text: 'a' } },
        'invalid/b.json': { params: { limit: 1 }, output: {} },
        'valid/name/c.json': '"abc"',
        'invalid/name/d.json': '"abcd"',
      });
      expect(problems).toEqual([]);
    });

    it('accepts an error that the method declares', async () => {
      const problems = await method('query', {
        'valid/a.json': { params: { limit: 1 }, error: { error: 'Forbidden' } },
        'valid/b.json': { error: { error: 'Forbidden', message: 'No' } },
        'invalid/c.json': { error: { error: 'Forbidden', message: 1 } },
        'invalid/d.json': { error: { error: 'Forbidden', paths: [] } },
      });
      expect(problems).toEqual([]);
    });

    it.each(['Undeclared', undefined])('refuses the error %s', async (error) => {
      const problems = await method('query', {
        'valid/a.json': { error: { error } },
        'invalid/b.json': { params: {} },
      });
      expect(problems).toEqual([`${nsid}/valid/a.json: rejected, but is under valid/`]);
    });

    it.each([
      ['a part that the method does not have', 'query', { input: {} }],
      ['an unknown part', 'query', { body: {} }],
      ['no part', 'query', {}],
      ['a kind that cannot be validated', 'permission-set', {}],
    ])('fails on %s', async (_case, kind, value) => {
      const problems = await method(kind, {
        'valid/name/a.json': '"a"',
        'invalid/x.json': value,
      });
      expect(problems).toEqual([expect.stringContaining('invalid/x.json')]);
    });
  });
});
