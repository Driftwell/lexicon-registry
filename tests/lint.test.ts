import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GOAT_VERSION } from '../scripts/lib/goat.mjs';
import { lintProblems } from '../scripts/lib/lint.mjs';
import { sampleFolder } from './sample.js';

// Installed by validate.sh, or by "node scripts/install-goat.mjs".
const goat = resolve(import.meta.dirname, '..', '.tools', `goat-${GOAT_VERSION}`, 'goat');

describe('Lexicon lint', () => {
  const sample = sampleFolder();
  const nsid = 'net.sample.note.getPost';
  const rule = 'missing-primary-description';

  const query = (description?: string) => ({
    lexicon: 1,
    id: nsid,
    defs: { main: { type: 'query', description, output: { encoding: 'text/plain' } } },
  });
  const lint = (exceptions?: unknown) => {
    if (exceptions) sample.write('exceptions.json', exceptions);
    return lintProblems({
      dir: join(sample.path, 'lexicons'),
      exceptions: join(sample.path, 'exceptions.json'),
      goat,
    });
  };
  const write = (content: unknown) =>
    sample.write('lexicons/net/sample/note/getPost.json', content);

  it('passes a clean Lexicon, and leaves out the status file', () => {
    write(query('Gets a post.'));
    sample.write('lexicons/status.json', {});
    expect(lint()).toEqual([]);
  });

  it('fails on an unlisted warning and names the type and rule', () => {
    write(query());
    const problems = lint();
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(nsid);
    expect(problems[0]).toContain(rule);
  });

  it('passes a warning listed with a reason', () => {
    write(query());
    expect(lint([{ nsid, rule, reason: 'A sample.' }])).toEqual([]);
  });

  it('fails on an exception without a reason', () => {
    write(query());
    expect(lint([{ nsid, rule, reason: ' ' }])).toEqual([expect.stringContaining('no reason')]);
  });

  it('fails on an exception that matches nothing', () => {
    write(query('Gets a post.'));
    expect(lint([{ nsid, rule, reason: 'A sample.' }])).toEqual([
      expect.stringContaining('matches no warning'),
    ]);
  });

  it('fails on a parse error', () => {
    write('{ not json');
    expect(lint()).toEqual([expect.stringContaining('schema-json-parse')]);
  });

  it('passes with no files', () => {
    expect(lint()).toEqual([]);
  });
});
