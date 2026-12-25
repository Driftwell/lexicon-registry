import { readFileSync } from 'node:fs';
import { breakingChanges } from './compare.mjs';
import { readLexicons, readStatus } from './lexicons.mjs';

/**
 * The lines of the sections of a changelog whose `##` heading names `title`,
 * which may be in brackets and followed by a date.
 *
 * @param {string} changelog Content of `CHANGELOG.md`.
 * @param {string} title `Unreleased` or a version.
 * @returns {string[]}
 */
export function sectionLines(changelog, title) {
  let inside = false;
  return changelog.split('\n').filter((line) => {
    if (/^##\s/.test(line)) {
      const name = /^##\s+\[?([^\]\s]+)\]?(?:\s|$)/.exec(line)?.[1];
      inside = name === title;
      return false;
    }
    return inside;
  });
}

/**
 * The `Breaking:` lines of the `Unreleased` section of a changelog, and of the
 * section of the version that is being released. Older lines do not count, or
 * one of them would excuse its type for ever.
 *
 * @param {string} changelog Content of `CHANGELOG.md`.
 * @param {string} [version]
 * @returns {string[]}
 */
export function breakingLines(changelog, version) {
  const titles = version === undefined ? ['Unreleased'] : ['Unreleased', version];
  return titles
    .flatMap((title) => sectionLines(changelog, title))
    .filter((line) => /^\s*(?:[-*+]\s+)?Breaking:/.test(line));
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
 * The types of the last release that changed in a breaking way since.
 *
 * @param {string} lexicons Folder of our Lexicons.
 * @param {string} released Its copy from the last release; may not exist.
 * @returns {{ type: string, changes: string[] }[]}
 */
export function breakingTypes(lexicons, released) {
  const current = new Map(readLexicons(lexicons).map(({ doc }) => [doc.id, doc]));
  return readLexicons(released).flatMap(({ doc: before }) => {
    const after = current.get(before.id);
    const changes = after ? breakingChanges(before, after) : ['Lexicon removed'];
    return changes.length === 0 ? [] : [{ type: before.id, changes }];
  });
}

/**
 * Refused changes of our Lexicons since the last release.
 *
 * @param {object} options
 * @param {string} options.lexicons Folder of our Lexicons.
 * @param {string} options.released Its copy from the last release; may not exist.
 * @param {string} options.changelog Path of `CHANGELOG.md`.
 * @param {string} [options.version] Version being released, whose section counts too.
 * @returns {string[]}
 */
export function evolutionProblems({ lexicons, released, changelog, version }) {
  const previous = new Set(readLexicons(released).map(({ doc }) => doc.id));
  const published = new Set(
    [readStatus(lexicons), readStatus(released)].flatMap((status) =>
      Object.keys(status).filter((type) => status[type]?.state === 'published'),
    ),
  );
  const declared = breakingLines(readFileSync(changelog, 'utf8'), version);
  const sections = version === undefined ? '"## Unreleased"' : `"## Unreleased" or "## ${version}"`;
  /** @type {string[]} */
  const problems = [];

  for (const type of published) {
    if (!previous.has(type)) {
      problems.push(`${type}: is published, but has no released copy to compare with`);
    }
  }
  for (const { type, changes } of breakingTypes(lexicons, released)) {
    let why;
    if (published.has(type)) why = 'is published, so this change needs a new name';
    else if (!declared.some((line) => namesType(line, type))) {
      why = `needs a "Breaking:" line that names it under ${sections} in CHANGELOG.md`;
    } else continue;
    problems.push(...changes.map((change) => `${type} ${change} (${why})`));
  }
  return problems;
}
