import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { listFiles } from './files.mjs';

/**
 * Differences between a fresh build and the committed one. Changes neither.
 *
 * @param {string} fresh
 * @param {string} committed
 * @returns {string[]}
 */
export function compareBuilds(fresh, committed) {
  const expected = new Set(listFiles(fresh));
  const actual = new Set(listFiles(committed));

  return [...new Set([...expected, ...actual])].sort().flatMap((file) => {
    if (!actual.has(file)) return [`missing: ${file}`];
    if (!expected.has(file)) return [`not produced by the build: ${file}`];
    const path = join(committed, file);
    const same =
      lstatSync(path).isFile() && readFileSync(path).equals(readFileSync(join(fresh, file)));
    return same ? [] : [`differs: ${file}`];
  });
}

/**
 * Files in `dir` that an ignore rule keeps out of git.
 *
 * @param {string} repo
 * @param {string} dir Path inside the repository.
 * @returns {string[]} Paths from the repository root.
 */
export function ignoredFiles(repo, dir) {
  const args = ['ls-files', '-z', '--others', '--ignored', '--exclude-standard', '--', dir];
  return execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).split('\0').filter(Boolean);
}
