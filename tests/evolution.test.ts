import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { breakingChanges } from '../scripts/lib/compare.mjs';
import { evolutionProblems } from '../scripts/lib/evolution.mjs';
import { sampleFolder } from './sample.js';

const type = 'net.sample.note.post';

const text = { type: 'string', maxLength: 100, minLength: 1 };
const record = (extra: object = {}, properties: object = {}) => ({
  lexicon: 1,
  id: type,
  defs: {
    main: {
      type: 'record',
      key: 'tid',
      record: {
        type: 'object',
        required: ['text'],
        properties: {
          text,
          note: { type: 'string' },
          open: { type: 'union', refs: ['#a'] },
          shut: { type: 'union', closed: true, refs: ['#a'] },
          kind: { type: 'string', enum: ['x'] },
          ...properties,
        },
        ...extra,
      },
    },
  },
});

const method = (main: object) => ({
  lexicon: 1,
  id: type,
  defs: { main: { type: 'query', ...main } },
});

describe('comparing two versions of a Lexicon', () => {
  it.each([
    ['nothing', record()],
    ['an optional field', record({}, { more: { type: 'string' } })],
    ['an optional nullable field', record({ nullable: ['more'] }, { more: { type: 'string' } })],
    [
      'descriptions and known values',
      record(
        { description: 'New.' },
        { note: { type: 'string', knownValues: ['a'], description: 'N.' } },
      ),
    ],
    ['looser limits', record({}, { text: { type: 'string', maxLength: 200 } })],
    ['a larger enum', record({}, { kind: { type: 'string', enum: ['y', 'x'] } })],
    ['a new ref in an open union', record({}, { open: { type: 'union', refs: ['#a', '#b'] } })],
    ['a new definition', { ...record(), defs: { ...record().defs, a: { type: 'token' } } }],
  ])('passes %s', (_case, after) => {
    expect(breakingChanges(record(), after)).toEqual([]);
  });

  it.each([
    [
      'a new required field',
      record({ required: ['text', 'more'] }, { more: { type: 'string' } }),
      'more',
    ],
    ['a removed required field', record({ required: [] }, { text: undefined }), 'text'],
    ['a field that became required', record({ required: ['text', 'note'] }), 'note'],
    ['a field that became optional', record({ required: [] }), 'text'],
    ['a changed type', record({}, { note: { type: 'integer' } }), 'note'],
    ['a renamed field', record({}, { note: undefined, memo: { type: 'string' } }), 'note'],
    [
      'a ref added to a closed union',
      record({}, { shut: { type: 'union', closed: true, refs: ['#a', '#b'] } }),
      'shut',
    ],
    ['a closed union that opened', record({}, { shut: { type: 'union', refs: ['#a'] } }), 'shut'],
    ['a ref removed from an open union', record({}, { open: { type: 'union', refs: [] } }), 'open'],
    ['a lower maximum', record({}, { text: { ...text, maxLength: 99 } }), 'maxLength'],
    ['a higher minimum', record({}, { text: { ...text, minLength: 2 } }), 'minLength'],
    ['a new limit', record({}, { note: { type: 'string', maxLength: 5 } }), 'maxLength'],
    ['a smaller enum', record({}, { kind: { type: 'string', enum: [] } }), 'enum'],
    ['an unknown keyword', record({}, { note: { type: 'string', surprise: true } }), 'surprise'],
  ])('refuses %s', (_case, after, place) => {
    // Through JSON, so that a property set to undefined is gone.
    const changes = breakingChanges(record(), JSON.parse(JSON.stringify(after)));
    expect(changes.join('\n')).toContain(place);
  });

  it('refuses a removed definition', () => {
    expect(breakingChanges(record(), { lexicon: 1, id: type, defs: {} })).toEqual([
      '#main: definition removed',
    ]);
  });

  it('passes a new optional parameter and a new error of a method', () => {
    const after = method({
      parameters: { type: 'params', properties: { limit: { type: 'integer' } } },
      errors: [{ name: 'Gone' }],
    });
    expect(breakingChanges(method({}), after)).toEqual([]);
  });

  it('refuses a new required parameter, a removed error and a changed encoding', () => {
    const before = method({ errors: [{ name: 'Gone' }], output: { encoding: 'text/plain' } });
    const after = method({
      parameters: { type: 'params', required: ['q'], properties: { q: { type: 'string' } } },
      output: { encoding: 'application/json' },
    });
    expect(breakingChanges(before, after)).toHaveLength(3);
  });
});

describe('checking against the released copy', () => {
  const sample = sampleFolder();
  const changed = record({}, { note: { type: 'integer' } });
  const file = 'net/sample/note/post.json';
  const declared = `# Changelog\n\n## Unreleased\n\n- Breaking: ${type} changes a field.\n`;
  const status = (state: string) => ({ [type]: { group: 'stage-1', state } });

  const problems = ({
    released = 'draft',
    current = 'draft',
    after = changed as object | null,
    changelog = '# Changelog\n',
  } = {}) => {
    sample.write(`released/${file}`, record());
    sample.write('released/status.json', status(released));
    if (after) sample.write(`lexicons/${file}`, after);
    sample.write('lexicons/status.json', after ? status(current) : {});
    sample.write('CHANGELOG.md', changelog);
    return evolutionProblems({
      lexicons: join(sample.path, 'lexicons'),
      released: join(sample.path, 'released'),
      changelog: join(sample.path, 'CHANGELOG.md'),
    });
  };

  it('fails on an undeclared breaking change and names the type', () => {
    expect(problems()).toEqual([expect.stringContaining(type)]);
  });

  it('passes a declared change of a type that is not published', () => {
    expect(problems({ changelog: declared })).toEqual([]);
  });

  it.each([
    ['both', 'published', 'published'],
    ['only the released copy', 'published', 'draft'],
    ['only the current status', 'ready', 'published'],
  ])('fails a declared change of a type published in %s', (_case, released, current) => {
    expect(problems({ released, current, changelog: declared })).toEqual([
      expect.stringContaining('needs a new name'),
    ]);
  });

  it.each([
    ['under a released version', `## 1.0.0\n\n- Breaking: ${type}\n`],
    ['for another type', `## Unreleased\n\n- Breaking: ${type}Extra\n`],
    ['that does not start with Breaking:', `## Unreleased\n\n- Not Breaking: ${type}\n`],
  ])('does not count a line %s', (_case, changelog) => {
    expect(problems({ changelog })).toHaveLength(1);
  });

  it('refuses a removed type', () => {
    expect(problems({ after: null })).toEqual([expect.stringContaining('Lexicon removed')]);
  });

  it('needs a released copy only for published types', () => {
    sample.write(`lexicons/${file}`, record());
    sample.write('lexicons/status.json', status('ready'));
    sample.write('CHANGELOG.md', '');
    const check = () =>
      evolutionProblems({
        lexicons: join(sample.path, 'lexicons'),
        released: join(sample.path, 'released'),
        changelog: join(sample.path, 'CHANGELOG.md'),
      });
    expect(check()).toEqual([]);

    sample.write('lexicons/status.json', status('published'));
    expect(check()).toEqual([expect.stringContaining('no released copy')]);
  });
});
