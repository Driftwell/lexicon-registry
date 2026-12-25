import { readLexicons, readStatus, STATUS_FILE } from './lexicons.mjs';
import { inNamespace } from './namespace.mjs';

export const GROUPS = ['stage-1', 'vouch', 'registry', 'stage-4', 'stage-5'];
export const STATES = ['draft', 'ready', 'published'];

/**
 * Problems with the type names of our Lexicons and with their status entries.
 *
 * @param {string} dir Folder of our Lexicons.
 * @param {string} namespace
 * @returns {string[]}
 */
export function statusProblems(dir, namespace) {
  /** @type {string[]} */
  const problems = [];
  /** @type {Set<string>} */
  const types = new Set();

  for (const { file, doc } of readLexicons(dir)) {
    const id = doc?.id;
    if (typeof id !== 'string') {
      problems.push(`${file}: has no id`);
      continue;
    }
    types.add(id);
    if (!inNamespace(id, namespace)) {
      problems.push(`${file}: ${id} is outside the namespace ${namespace}`);
    }
    if (file !== `${id.replaceAll('.', '/')}.json`) {
      problems.push(`${file}: the path does not match the id ${id}`);
    }
  }

  const status = readStatus(dir);
  for (const type of types) {
    if (!Object.hasOwn(status, type)) problems.push(`${type}: no entry in ${STATUS_FILE}`);
  }
  for (const [type, entry] of Object.entries(status)) {
    if (!types.has(type)) problems.push(`${type}: in ${STATUS_FILE}, but has no Lexicon`);
    if (!GROUPS.includes(entry?.group)) {
      problems.push(`${type}: group must be one of ${GROUPS.join(', ')}`);
    }
    if (!STATES.includes(entry?.state)) {
      problems.push(`${type}: state must be one of ${STATES.join(', ')}`);
    }
    if (entry?.state === 'published') {
      if (typeof entry.uri !== 'string' || !entry.uri.startsWith('at://')) {
        problems.push(`${type}: a published type needs the at:// uri of its record`);
      }
      if (typeof entry.cid !== 'string' || entry.cid === '') {
        problems.push(`${type}: a published type needs the cid of its record`);
      }
    }
  }
  return problems;
}
