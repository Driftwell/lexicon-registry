// Vectors of the editor registry queries: every example of their Lexicons, and
// the cases that only the rule function refuses.
import { join, resolve } from 'node:path';
import { listFiles } from '../lib/files.mjs';
import { readJson } from '../lib/lexicons.mjs';

// Written in one piece, so that `set-namespace` renames them.
const TYPES = [
  'org.example.registry.defs',
  'org.example.registry.getEditors',
  'org.example.registry.listEditorVersions',
  'org.example.registry.searchEditors',
];
const DEFS = 'org.example.registry.defs';

const examples = resolve(import.meta.dirname, '../../packages/lexicons/examples');

/**
 * @param {string} name
 * @param {string} type
 * @param {string} part `params`, `output` or the name of a definition.
 * @param {unknown} value
 * @param {'schema' | 'rule'} [refusedBy] Absent for a valid case.
 */
const testCase = (name, type, part, value, refusedBy) => ({
  name,
  type,
  part,
  valid: refusedBy === undefined,
  ...(refusedBy === undefined ? {} : { refusedBy }),
  value,
});

/** @param {string} type */
function exampleCases(type) {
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
        return [testCase(name, type, String(rest[0]), json, refusedBy)];
      }
      const parts = Object.entries(json);
      if (refusedBy && parts.length !== 1) {
        throw new Error(`${type}/${file}: an invalid example must have one part`);
      }
      return parts.map(([part, value]) =>
        testCase(parts.length > 1 ? `${name} (${part})` : name, type, part, value, refusedBy),
      );
    });
}

function ruleCases() {
  const uri = 'at://did:plc:ana/org.example.layer.editor/3lab2c';
  const { active } = readJson(join(examples, DEFS, 'valid/editorResult/active.json'));

  /**
   * @param {string} name
   * @param {Record<string, unknown>} fields
   * @param {'rule'} [refusedBy]
   */
  const result = (name, fields, refusedBy) =>
    testCase(`rule: ${name}`, DEFS, 'editorResult', { uri, ...fields }, refusedBy);

  return [
    result('unknown extra field', { status: 'hidden', checkedAt: '2026-12-25T10:00:00Z' }),
    result('hidden with a name', { status: 'hidden', name: active.name }, 'rule'),
    result('hidden with the active part', { status: 'hidden', active }, 'rule'),
    result('active without the active part', { status: 'active' }, 'rule'),
    result('active with a reason', { status: 'active', active, reason: 'spam' }, 'rule'),
    testCase(
      'rule: hidden with a name in a response',
      'org.example.registry.getEditors',
      'output',
      { editors: [{ uri, status: 'hidden', name: active.name }] },
      'rule',
    ),
  ];
}

export function generate() {
  const cases = [...TYPES.flatMap(exampleCases), ...ruleCases()];
  return { 'cases.json': `${JSON.stringify({ cases }, null, 2)}\n` };
}
