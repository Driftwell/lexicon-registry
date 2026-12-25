import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { PLACEHOLDER_NAMESPACE } from '../scripts/lib/namespace.mjs';
import { release } from '../scripts/lib/release.mjs';
import { sampleFolder } from './sample.js';

const type = 'net.sample.note.post';
const file = 'net/sample/note/post.json';
const lexicon = (required: string[] = [], description = 'A note.') => ({
  lexicon: 1,
  id: type,
  defs: {
    main: {
      type: 'record',
      description,
      key: 'tid',
      record: { type: 'object', required, properties: { text: { type: 'string' } } },
    },
  },
});
const log = (...sections: [string, ...string[]][]) =>
  ['# Changelog', ...sections.flatMap(([title, ...lines]) => [`## ${title}`, ...lines])].join(
    '\n\n',
  );

describe('releasing a version', () => {
  const sample = sampleFolder();
  const read = (path: string) => readFileSync(join(sample.path, path), 'utf8');

  /** Every file of the sample repository with its content. */
  const snapshot = () =>
    Object.fromEntries(
      readdirSync(sample.path, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name))
        .sort()
        .map((path) => [path, readFileSync(path, 'utf8')]),
    );

  const repository = ({
    version = '0.0.0',
    changelog = log(['Unreleased'], ['0.1.0 - 2026-12-25', '- First.']),
    current = lexicon() as object,
    released = undefined as object | undefined,
    namespace = 'net.sample',
    state = 'ready',
  } = {}) => {
    sample.write('namespace.json', { namespace });
    sample.write('packages/lexicons/package.json', { name: 'sample', version, private: true });
    sample.write('CHANGELOG.md', changelog);
    sample.write(`lexicons/${file}`, current);
    sample.write('lexicons/status.json', { [type]: { group: 'stage-1', state } });
    if (released) {
      sample.write(`lexicons-released/${file}`, released);
      sample.write('lexicons-released/status.json', { [type]: { group: 'stage-1', state } });
    }
  };
  const version = () => JSON.parse(read('packages/lexicons/package.json')).version;

  /** Expects a refusal that changes nothing and does not build. */
  const refused = (next: string, message: string) => {
    const before = snapshot();
    const build = vi.fn();
    expect(() => release({ root: sample.path, version: next, build })).toThrow(message);
    expect(build).not.toHaveBeenCalled();
    expect(snapshot()).toEqual(before);
  };

  it('sets the version, builds and copies the Lexicons', () => {
    repository();
    const build = vi.fn(() => expect(version()).toBe('0.1.0'));
    release({ root: sample.path, version: '0.1.0', build });

    expect(build).toHaveBeenCalledOnce();
    expect(version()).toBe('0.1.0');
    expect(read(`lexicons-released/${file}`)).toBe(read(`lexicons/${file}`));
    expect(read('lexicons-released/status.json')).toBe(read('lexicons/status.json'));
  });

  it('removes a released file that lexicons/ no longer has', () => {
    repository({ released: lexicon() });
    sample.write('lexicons-released/net/sample/note/old.txt', 'old');
    release({ root: sample.path, version: '0.1.0', build: () => {} });

    expect(readdirSync(join(sample.path, 'lexicons-released/net/sample/note'))).toEqual([
      'post.json',
    ]);
  });

  it('restores the version and keeps the released copy when the build fails', () => {
    repository({ current: lexicon([], 'New.'), released: lexicon() });
    const before = snapshot();
    const build = () => {
      throw new Error('no build');
    };
    expect(() => release({ root: sample.path, version: '0.1.0', build })).toThrow('no build');
    expect(snapshot()).toEqual(before);
  });

  it.each([
    ['only an Unreleased section', log(['Unreleased', '- First.'])],
    ['an empty section', log(['Unreleased'], ['0.1.0', '### Added'], ['0.0.1', '- Old.'])],
    ['only a longer version', log(['0.1.01', '- Other.'])],
  ])('refuses a changelog with %s', (_case, changelog) => {
    repository({ changelog });
    refused('0.1.0', 'no entry for 0.1.0');
  });

  it.each([
    ['1.0.0', 'stay on 0.x'],
    ['0.2', 'not a version'],
    ['v0.2.0', 'not a version'],
    ['0.2.0-rc.1', 'not a version'],
    ['0.0.9', 'lower than the present version'],
  ])('refuses the version %s', (next, message) => {
    repository({
      version: '0.1.0',
      namespace: PLACEHOLDER_NAMESPACE,
      changelog: log([next, '- Something.']),
    });
    refused(next, message);
  });

  it('allows 1.0.0 under another namespace', () => {
    repository({ changelog: log(['1.0.0', '- Stable.']) });
    release({ root: sample.path, version: '1.0.0', build: () => {} });
    expect(version()).toBe('1.0.0');
  });

  it('builds the present version again while the Lexicons are unchanged', () => {
    repository({ version: '0.1.0', released: lexicon() });
    const build = vi.fn();
    release({ root: sample.path, version: '0.1.0', build });
    expect(build).toHaveBeenCalledOnce();
  });

  it('refuses the present version when a Lexicon changed', () => {
    repository({ version: '0.1.0', current: lexicon([], 'New.'), released: lexicon() });
    refused('0.1.0', 'differs from lexicons-released/');
  });

  const breaking = { current: lexicon(['text']), released: lexicon(), version: '0.1.0' };
  const declared = `- Breaking: ${type} requires text.`;

  it('refuses an undeclared breaking change and names the type', () => {
    repository({ ...breaking, changelog: log(['0.2.0', '- Change.'], ['0.1.0', declared]) });
    refused('0.2.0', type);
  });

  it.each([
    ['the version', log(['0.2.0', declared])],
    ['Unreleased', log(['Unreleased', declared], ['0.2.0', '- Change.'])],
  ])('releases a breaking change declared under %s', (_case, changelog) => {
    repository({ ...breaking, changelog });
    release({ root: sample.path, version: '0.2.0', build: () => {} });
    expect(version()).toBe('0.2.0');
  });

  it('refuses a breaking change that does not raise the middle number', () => {
    repository({ ...breaking, changelog: log(['0.1.1', declared]) });
    refused('0.1.1', 'raise the middle number');
  });

  it('refuses a declared breaking change of a published type', () => {
    repository({ ...breaking, state: 'published', changelog: log(['0.2.0', declared]) });
    refused('0.2.0', 'needs a new name');
  });
});
