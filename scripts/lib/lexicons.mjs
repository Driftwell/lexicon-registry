import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { listFiles } from './files.mjs';

/** The one JSON file in `lexicons/` that is not a Lexicon. */
export const STATUS_FILE = 'status.json';

/**
 * The Lexicon files of a folder, as `/`-separated paths inside it.
 *
 * @param {string} dir
 * @returns {string[]}
 */
export function listLexicons(dir) {
  return listFiles(dir).filter((file) => file.endsWith('.json') && file !== STATUS_FILE);
}

/**
 * The parsed content of a JSON file, or `fallback` if there is no file.
 *
 * @param {string} path
 * @param {unknown} [fallback]
 * @returns {any}
 */
export function readJson(path, fallback) {
  let text;
  try {
    text = readFileSync(path, 'utf8');
  } catch (error) {
    if (fallback !== undefined && /** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT') {
      return fallback;
    }
    throw error;
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`${path}: ${/** @type {Error} */ (error).message}`, { cause: error });
  }
}

/**
 * The Lexicons of a folder with their content.
 *
 * @param {string} dir
 * @returns {{ file: string, doc: any }[]}
 */
export function readLexicons(dir) {
  return listLexicons(dir).map((file) => ({ file, doc: readJson(join(dir, file)) }));
}

/**
 * The status entries of a Lexicon folder, by type name.
 *
 * @param {string} dir
 * @returns {Record<string, any>}
 */
export function readStatus(dir) {
  return readJson(join(dir, STATUS_FILE), {});
}
