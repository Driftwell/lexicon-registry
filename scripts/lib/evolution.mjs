import { readFileSync } from 'node:fs';
import { breakingChanges } from './compare.mjs';
import { readLexicons, readStatus } from './lexicons.mjs';

/**
 * The `Breaking:` lines of the `Unreleased` section of a changelog. Older lines
 * do not count, or one of them would excuse its type for ever.
 *
 * @param {string} changelog Content of `CHANGELOG.md`.
 * @returns {string[]}
 */
export function breakingLines(changelog) {
  let unreleased = false;
  return changelog.split('\n').filter((line) => {
    if (/^##\s/.test(line)) unreleased = /^##\s+\[?Unreleased\]?\s*$/.test(line);
    return unreleased && /^\s*(?:[-*+]\s+)?Breaking:/.test(line);
  });
}

/**
 * Whether a line names a type, and not only a longer name that contains it.
 *
 * @param {string} line
 * @param {string} type
 */
export function namesType(line, type) {
  const escaped = type.replaceAll('.', '\\.');
  return new RegExp(`(?<![A-Za-z0-9.-])${escaped}(?![A-Za-z0-9-]|\\.[A-Za-z0-9])`).test(line);
}

/**
 * Refused changes of our Lexicons since the last release.
 *
 * @param {object} options
 * @param {string} options.lexicons Folder of our Lexicons.
 * @param {string} options.released Its copy from the last release; may not exist.
 * @param {string} options.changelog Path of `CHANGELOG.md`.
 * @returns {string[]}
 */
export function evolutionProblems({ lexicons, released, changelog }) {
  const current = new Map(readLexicons(lexicons).map(({ doc }) => [doc.id, doc]));
  const previous = new Map(readLexicons(released).map(({ doc }) => [doc.id, doc]));
  const published = new Set(
    [readStatus(lexicons), readStatus(released)].flatMap((status) =>
      Object.keys(status).filter((type) => status[type]?.state === 'published'),
    ),
  );
  const declared = breakingLines(readFileSync(changelog, 'utf8'));
  /** @type {string[]} */
  const problems = [];

  for (const type of published) {
    if (!previous.has(type)) {
      problems.push(`${type}: is published, but has no released copy to compare with`);
    }
  }
  for (const [type, before] of previous) {
    const after = current.get(type);
    const changes = after ? breakingChanges(before, after) : ['Lexicon removed'];
    if (changes.length === 0) continue;

    let why;
    if (published.has(type)) why = 'is published, so this change needs a new name';
    else if (!declared.some((line) => namesType(line, type))) {
      why = 'needs a "Breaking:" line that names it under "## Unreleased" in CHANGELOG.md';
    } else continue;
    problems.push(...changes.map((change) => `${type} ${change} (${why})`));
  }
  return problems;
}
