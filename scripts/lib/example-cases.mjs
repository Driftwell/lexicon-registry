// The examples of a type as test cases, for the generators of query vectors.
import { join, resolve } from 'node:path';
import { listFiles } from './files.mjs';
import { readJson } from './lexicons.mjs';

export const examples = resolve(import.meta.dirname, '../../packages/lexicons/examples');

/**
 * @param {string} name
 * @param {string} type
 * @param {string} part `params`, `output`, `main` or the name of a definition.
 * @param {unknown} value
 * @param {'schema' | 'rule'} [refusedBy] Absent for a valid case.
 */
export const testCase = (name, type, part, value, refusedBy) => ({
  name,
  type,
  part,
  valid: refusedBy === undefined,
  ...(refusedBy === undefined ? {} : { refusedBy }),
  value,
});

/**
 * @param {string} type
 * @param {{ defs?: string[], record?: boolean }} [options] `defs` names the
 *   definitions to take, all if absent. `record` is for a record type, whose
 *   files outside a folder hold a value of `main`.
 */
export function exampleCases(type, { defs, record = false } = {}) {
  const folder = join(examples, type);
  return listFiles(folder)
    .sort()
    .flatMap((file) => {
      const [group, ...rest] = file.split('/');
      const json = readJson(join(folder, file));
      const name = `${type.split('.').at(-1)}: ${file.replace(/\.json$/, '')}`;
      const refusedBy = group === 'valid' ? undefined : 'schema';
      // A file in a folder is a value of that definition, others of a query.
      if (rest.length === 2) {
        if (defs && !defs.includes(String(rest[0]))) return [];
        return [testCase(name, type, String(rest[0]), json, refusedBy)];
      }
      if (record) return [testCase(name, type, 'main', json, refusedBy)];
      const parts = Object.entries(json);
      if (refusedBy && parts.length !== 1) {
        throw new Error(`${type}/${file}: an invalid example must have one part`);
      }
      return parts.map(([part, value]) =>
        testCase(parts.length > 1 ? `${name} (${part})` : name, type, part, value, refusedBy),
      );
    });
}
