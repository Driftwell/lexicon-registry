import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { listFiles } from './files.mjs';

/**
 * Differences between the entries of a lock file and the files of its folder.
 * `.gitkeep` files are not counted.
 *
 * @param {string} manifest Path of `lexicons.json`.
 * @param {string} dir Folder of the third-party Lexicons.
 * @returns {string[]}
 */
export function lockProblems(manifest, dir) {
  const { lexicons, resolutions } = JSON.parse(readFileSync(manifest, 'utf8'));
  const locked = Object.keys(resolutions);
  const expected = new Set(locked.map((nsid) => `${nsid.replaceAll('.', '/')}.json`));
  const actual = new Set(listFiles(dir).filter((file) => !file.endsWith('.gitkeep')));

  return [
    ...lexicons
      .filter((/** @type {string} */ nsid) => !locked.includes(nsid))
      .map((/** @type {string} */ nsid) => `listed but not locked: ${nsid}`),
    ...[...expected].filter((file) => !actual.has(file)).map((file) => `missing file: ${file}`),
    ...[...actual].filter((file) => !expected.has(file)).map((file) => `not in the lock: ${file}`),
  ];
}

/**
 * Checks the committed third-party Lexicons against the lock without changing them.
 *
 * `lex install` deletes unlisted files and fetches missing ones, so it only runs
 * once the files and the entries match.
 *
 * @param {object} options
 * @param {string} options.manifest
 * @param {string} options.dir
 * @param {string} options.lex Path of the `lex` command.
 * @returns {string[]} Problems; empty when the folder matches the lock.
 */
export function checkLock({ manifest, dir, lex }) {
  const problems = lockProblems(manifest, dir);
  if (problems.length > 0) return problems;

  const result = spawnSync(lex, ['install', '--ci', '--manifest', manifest, '--lexicons', dir], {
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  if (result.status === 0) return [];
  return [`lex install --ci failed:\n${result.stdout}${result.stderr}`];
}
