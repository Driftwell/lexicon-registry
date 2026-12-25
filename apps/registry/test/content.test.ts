import { describe, expect, it } from 'vitest';
import { loadContent, rulesMapped } from '../src/content.ts';
import { searchOurs } from '../src/search.ts';
import { contentWithPublishedType, namespace, ourType, root, unpublishedRoot } from './helpers.ts';

const repository = 'https://example.invalid/repository';
const content = loadContent(root, repository);
const names = (query: string) => searchOurs(content.types.values(), query).map((type) => type.nsid);

describe('the content of the repository', () => {
  // tests/namespace-copy.test.ts adds a type without rules to its copy of the
  // repository, and sets this variable there.
  it.skipIf(process.env.LEXICON_SKIP_NAMESPACE_COPY)('has rules for every type of ours', () => {
    expect(content.types.size).toBeGreaterThan(0);
    for (const type of content.types.values()) {
      expect(rulesMapped(type.nsid.slice(namespace.length + 1)), type.nsid).toBe(true);
      expect(type.rules.html, type.nsid).not.toBe('');
      expect(type.title, type.nsid).not.toBe('');
    }
  });

  it('has no third-party Lexicon', () => {
    for (const nsid of content.types.keys()) {
      expect(nsid.startsWith(`${namespace}.`), nsid).toBe(true);
    }
  });

  it('gives a type its state, examples and history', () => {
    const type = loadContent(unpublishedRoot, repository).types.get(ourType('license.statement'));
    expect(type?.state).toBe('ready');
    expect(type?.published).toBeUndefined();
    expect(type?.examples.map((example) => example.valid)).toContain(false);
    expect(type?.history.map((entry) => entry.version)).toContain('0.1.0 - 2026-12-25');
    expect(type?.rules.html).toContain('License values');
    expect(type?.rules.html).not.toContain('Copy record');
  });

  it('reads an added and published type', () => {
    const added = contentWithPublishedType();
    const type = loadContent(added.folder, repository).types.get(added.nsid);
    expect(type?.published).toEqual(added.published);
  });
});

describe('search of our Lexicons', () => {
  it('gives the license statement first for "license"', () => {
    expect(names('license')[0]).toBe(ourType('license.statement'));
    expect(names('LICENSE')).toContain(ourType('license.copy'));
  });

  it('finds words that are only in a description', () => {
    expect(names('human-made')).toEqual([ourType('content.origin')]);
  });

  it('needs every word, and finds nothing for an empty query', () => {
    expect(names('license zzqxjvwkpt')).toEqual([]);
    expect(names('   ')).toEqual([]);
  });
});
