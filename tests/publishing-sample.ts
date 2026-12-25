// A small repository folder with a test namespace, to publish from.
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { sampleFolder } from './sample.js';

export const NAMESPACE = 'test.sample';
export const NOTE = `${NAMESPACE}.note.post`;
export const TAG = `${NAMESPACE}.note.tag`;
export const DRAFT = `${NAMESPACE}.note.draft`;
export const THING = `${NAMESPACE}.thing`;

/** A record type with one string field, and more fields if given. */
export const lexicon = (id: string, properties: object = {}, required = ['text']) => ({
  lexicon: 1,
  id,
  defs: {
    main: {
      type: 'record',
      description: 'A sample record.',
      key: 'tid',
      record: {
        type: 'object',
        required,
        properties: {
          text: { type: 'string', maxLength: 100, maxGraphemes: 10 },
          ...properties,
        },
      },
    },
  },
});

export const fileOf = (id: string) => `${id.replaceAll('.', '/')}.json`;

export function publishingSample() {
  const folder = sampleFolder();
  const read = (file: string) => readFileSync(join(folder.path, file), 'utf8');
  return {
    folder,
    read,
    /** Writes the Lexicons and the status file, with a matching released copy. */
    create() {
      folder.write('namespace.json', { namespace: NAMESPACE });
      folder.write('lint-exceptions.json', []);
      folder.write('CHANGELOG.md', '# Changelog\n\n## Unreleased\n');
      for (const id of [NOTE, TAG, DRAFT, THING]) {
        folder.write(`lexicons/${fileOf(id)}`, lexicon(id));
      }
      folder.write('lexicons/status.json', {
        [NOTE]: { group: 'stage-1', state: 'ready' },
        [TAG]: { group: 'stage-1', state: 'ready' },
        [DRAFT]: { group: 'stage-1', state: 'draft' },
        [THING]: { group: 'vouch', state: 'ready' },
      });
      this.release();
    },
    release() {
      cpSync(join(folder.path, 'lexicons'), join(folder.path, 'lexicons-released'), {
        recursive: true,
      });
    },
    /** Changes a Lexicon, and by default releases the change. */
    change(id: string, content: unknown, release = true) {
      const text = `${JSON.stringify(content, null, 2)}\n`;
      writeFileSync(join(folder.path, 'lexicons', fileOf(id)), text);
      if (release) writeFileSync(join(folder.path, 'lexicons-released', fileOf(id)), text);
    },
    status: () => JSON.parse(read('lexicons/status.json')),
    /** The DNS names of the sample types, naming an account. */
    dnsFor: (did: string) => ({
      [`_lexicon.note.sample.test`]: [`did=${did}`],
      [`_lexicon.sample.test`]: [`did=${did}`],
    }),
  };
}
