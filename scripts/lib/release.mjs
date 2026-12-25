import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { compareBuilds } from './dist.mjs';
import { breakingTypes, evolutionProblems, sectionLines } from './evolution.mjs';
import { PLACEHOLDER_NAMESPACE, readNamespace } from './namespace.mjs';

/**
 * @param {string} version
 * @returns {number[] | undefined} Its three numbers, if it has that form.
 */
function parse(version) {
  const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(version);
  return match?.slice(1).map(Number);
}

/**
 * @param {number[]} a
 * @param {number[]} b
 * @returns {number} Below zero if `a` is the lower version.
 */
function compareVersions(a, b) {
  const index = a.findIndex((part, at) => part !== b[at]);
  return index === -1 ? 0 : (a[index] ?? 0) - (b[index] ?? 0);
}

/**
 * Why `version` cannot be released.
 *
 * @param {string} root
 * @param {string} present Version in the manifest.
 * @param {string} version
 * @returns {string[]}
 */
function refusals(root, present, version) {
  const next = parse(version);
  const last = parse(present);
  if (!next) return [`${version} is not a version of the form 0.1.0`];
  if (!last) return [`the present version ${present} is not of the form 0.1.0`];

  const lexicons = join(root, 'lexicons');
  const released = join(root, 'lexicons-released');
  const changelog = join(root, 'CHANGELOG.md');
  const problems = [];

  if (next[0] !== 0 && readNamespace(root) === PLACEHOLDER_NAMESPACE) {
    problems.push(`${version}: versions stay on 0.x while the namespace is a placeholder`);
  }
  const order = compareVersions(next, last);
  if (order < 0) {
    problems.push(`${version} is lower than the present version ${present}`);
  } else if (order === 0 && compareBuilds(lexicons, released).length > 0) {
    problems.push(
      `${version} is the present version, and lexicons/ differs from lexicons-released/`,
    );
  }
  const entries = sectionLines(readFileSync(changelog, 'utf8'), version);
  if (!entries.some((line) => /^\s*[-*+]\s+\S/.test(line))) {
    problems.push(`CHANGELOG.md has no entry for ${version} under a "## ${version}" heading`);
  }
  problems.push(...evolutionProblems({ lexicons, released, changelog, version }));
  const raised = next[0] !== last[0] || next[1] !== last[1];
  if (!raised && breakingTypes(lexicons, released).length > 0) {
    problems.push(`${version}: a breaking change must raise the middle number of ${present}`);
  }
  return problems;
}

/**
 * Sets the version of the types package, builds it and copies `lexicons/` to
 * `lexicons-released/`. Every refusal is checked before the first write.
 *
 * @param {object} options
 * @param {string} options.root Repository folder.
 * @param {string} options.version
 * @param {() => void} options.build Writes `dist/`; throws if it fails.
 * @throws {Error} When refused or when the build fails. The version and
 *   `lexicons-released/` are unchanged then.
 */
export function release({ root, version, build }) {
  const path = join(root, 'packages/lexicons/package.json');
  const before = readFileSync(path, 'utf8');
  const manifest = JSON.parse(before);
  const problems = refusals(root, manifest.version, version);
  if (problems.length > 0) throw new Error(problems.join('\n'));

  writeFileSync(path, `${JSON.stringify({ ...manifest, version }, null, 2)}\n`);
  try {
    build();
  } catch (error) {
    writeFileSync(path, before);
    throw error;
  }
  const released = join(root, 'lexicons-released');
  rmSync(released, { recursive: true, force: true });
  cpSync(join(root, 'lexicons'), released, { recursive: true });
}
