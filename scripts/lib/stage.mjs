import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { listFiles } from './files.mjs';

/**
 * Copies the Lexicon JSON of several folders into one, because `lex build` reads
 * only one. Fails, before writing anything, if two folders hold the same path.
 *
 * @param {string[]} sources
 * @param {string} dest Emptied first.
 */
export function stageLexicons(sources, dest) {
  /** @type {Map<string, string>} */
  const files = new Map();
  for (const source of sources) {
    for (const file of listFiles(source).filter((name) => name.endsWith('.json'))) {
      const other = files.get(file);
      if (other !== undefined) {
        throw new Error(`${file} is in both ${other} and ${source}`);
      }
      files.set(file, source);
    }
  }

  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  for (const [file, source] of files) {
    mkdirSync(dirname(join(dest, file)), { recursive: true });
    copyFileSync(join(source, file), join(dest, file));
  }
}
