import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { listLexicons, readJson } from './lexicons.mjs';

/**
 * Runs `goat lex lint` on our Lexicons. Errors always count. A warning counts
 * unless an exception names its type and rule and gives a reason.
 *
 * @param {object} options
 * @param {string} options.dir Folder of our Lexicons.
 * @param {string} options.exceptions Path of `lint-exceptions.json`.
 * @param {string} options.goat Path of the `goat` command.
 * @returns {string[]} Problems; empty when the lint passes.
 */
export function lintProblems({ dir, exceptions, goat }) {
  /** @type {{ nsid?: string, rule?: string, reason?: string }[]} */
  const listed = readJson(exceptions, []);
  /** @type {string[]} */
  const problems = [];
  const used = new Set();
  const files = listLexicons(dir).map((file) => join(dir, file));

  // Without a file, goat would lint its default folder.
  if (files.length > 0) {
    const result = spawnSync(goat, ['lex', 'lint', '--json', ...files], {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    if (result.error) throw result.error;
    const findings = result.stdout
      .split('\n')
      .filter((line) => line.startsWith('{'))
      .map((line) => JSON.parse(line));

    for (const finding of findings) {
      const exception =
        finding['lint-level'] === 'warn'
          ? listed.find(
              (entry) => entry.nsid === finding.nsid && entry.rule === finding['lint-name'],
            )
          : undefined;
      if (exception) {
        used.add(exception);
        continue;
      }
      problems.push(
        `${finding.nsid ?? finding['file-path']}: ${finding['lint-level']} ` +
          `${finding['lint-name']}: ${finding.message}`,
      );
    }
    if (result.status !== 0 && findings.length === 0) {
      problems.push(`goat lex lint failed:\n${result.stdout}${result.stderr}`);
    }
  }

  for (const entry of listed) {
    const name = `exception for ${entry.nsid} ${entry.rule}`;
    if (typeof entry.reason !== 'string' || entry.reason.trim() === '') {
      problems.push(`${name}: has no reason`);
    }
    if (!used.has(entry)) problems.push(`${name}: matches no warning, so remove it`);
  }
  return problems;
}
