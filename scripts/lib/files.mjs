import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/**
 * Every entry below `dir` that is not a folder, as sorted `/`-separated paths.
 * A missing folder has no entries.
 *
 * @param {string} dir
 * @returns {string[]}
 */
export function listFiles(dir) {
  let entries;
  try {
    entries = readdirSync(dir, { recursive: true, withFileTypes: true });
  } catch (error) {
    if (/** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT') return [];
    throw error;
  }
  return entries
    .filter((entry) => !entry.isDirectory())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .sort();
}
