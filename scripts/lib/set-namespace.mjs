import { execFileSync } from 'node:child_process';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { breakingLines, namesType } from './evolution.mjs';
import { readJson, readLexicons, readStatus } from './lexicons.mjs';
import { inNamespace, isNamespace, readNamespace } from './namespace.mjs';

/** These record what was true when written. */
const KEPT = ['docs/spec.md', 'CHANGELOG.md'];

/**
 * Replaces the dotted and the path form of a namespace, but not inside a longer word.
 *
 * @param {string} previous
 * @param {string} next
 * @returns {(text: string) => string}
 */
export function renamer(previous, next) {
  const forms = ['.', '/'].map((separator) => {
    const old = previous.split('.').join(separator === '.' ? '\\.' : separator);
    return {
      pattern: new RegExp(`(?<![A-Za-z0-9_-])${old}(?![A-Za-z0-9_-])`, 'g'),
      value: next.split('.').join(separator),
    };
  });
  return (text) => forms.reduce((out, { pattern, value }) => out.replace(pattern, value), text);
}

/**
 * Why the namespace cannot be changed to `next`.
 *
 * @param {string} root
 * @param {string} previous
 * @param {string} next
 * @returns {string[]}
 */
function refusals(root, previous, next) {
  if (!isNamespace(next)) return [`${next} is not a valid namespace`];
  if (next.includes(previous)) return [`${next} contains the present namespace ${previous}`];

  const locked = Object.keys(readJson(join(root, 'lexicons.json'), {}).resolutions ?? {});
  const theirs = readLexicons(join(root, 'third-party-lexicons')).map(({ doc }) => doc.id);
  const collisions = [...new Set([...locked, ...theirs])]
    .filter((type) => inNamespace(type, next))
    .map((type) => `${next} collides with the third-party Lexicon ${type}`);
  const published = ['lexicons', 'lexicons-released'].flatMap((folder) => {
    const status = readStatus(join(root, folder));
    return Object.keys(status).filter((type) => status[type]?.state === 'published');
  });
  return [
    ...collisions,
    ...[...new Set(published)].map((type) => `${type} is published, so its name cannot change`),
  ];
}

/**
 * Removes the folders that a move left empty.
 *
 * @param {string} root
 * @param {string} folder Path inside `root`.
 */
function prune(root, folder) {
  for (let path = folder; path !== '.'; path = dirname(path)) {
    const full = join(root, path);
    if (!existsSync(full) || readdirSync(full).length > 0) return;
    rmdirSync(full);
  }
}

/**
 * Renames the namespace in the content and path of every file that git does not
 * ignore. Every refusal is checked before the first write. Generated files are
 * not rebuilt here.
 *
 * @param {string} root Repository folder.
 * @param {string} next
 * @returns {{ previous: string, redeclare: string[] }} `redeclare` lists the new
 *   names of the types that only an unreleased `Breaking:` line with the old name covers.
 * @throws {Error} When refused; nothing is changed then.
 */
export function setNamespace(root, next) {
  const previous = readNamespace(root);
  const problems = refusals(root, previous, next);
  const rename = renamer(previous, next);

  const args = ['ls-files', '-z', '--cached', '--others', '--exclude-standard'];
  const listed = execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const changes = [...new Set(listed.split('\0').filter(Boolean))].flatMap((file) => {
    const path = join(root, file);
    if (KEPT.includes(file) || !lstatSync(path, { throwIfNoEntry: false })?.isFile()) return [];
    const bytes = readFileSync(path);
    // A file with a zero byte is binary: it can move, but its content stays.
    const content = bytes.includes(0) ? bytes : Buffer.from(rename(bytes.toString('utf8')));
    const target = rename(file);
    return target === file && content.equals(bytes)
      ? []
      : [{ file, target, content, mode: lstatSync(path).mode }];
  });
  for (const { file, target } of changes) {
    if (target !== file && existsSync(join(root, target))) {
      problems.push(`cannot move ${file}: ${target} exists`);
    }
  }
  if (problems.length > 0) throw new Error(problems.join('\n'));

  const declared = breakingLines(readFileSync(join(root, 'CHANGELOG.md'), 'utf8'));
  const redeclare = readLexicons(join(root, 'lexicons-released'))
    .map(({ doc }) => doc.id)
    .filter((type) => declared.some((line) => namesType(line, type)))
    .map(rename);

  for (const { file, target, content, mode } of changes) {
    if (target !== file) rmSync(join(root, file));
    mkdirSync(dirname(join(root, target)), { recursive: true });
    writeFileSync(join(root, target), content, { mode });
  }
  for (const { file, target } of changes) {
    if (target !== file) prune(root, dirname(file));
  }
  return { previous, redeclare };
}
