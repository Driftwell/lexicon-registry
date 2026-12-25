// Vectors of the editor registry queries: every example of their Lexicons, and
// the cases that only the rule function refuses.
import { join } from 'node:path';
import { exampleCases, examples, testCase } from '../lib/example-cases.mjs';
import { readJson } from '../lib/lexicons.mjs';

// Written in one piece, so that `set-namespace` renames them.
const TYPES = [
  'org.example.registry.defs',
  'org.example.registry.getEditors',
  'org.example.registry.listEditorVersions',
  'org.example.registry.searchEditors',
];
const DEFS = 'org.example.registry.defs';
// The other definitions of `defs` belong to the vectors of the services.
const EDITOR_DEFS = ['editorResult', 'activeEditor', 'editorBundle'];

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
  const cases = [
    ...TYPES.flatMap((type) => exampleCases(type, { defs: EDITOR_DEFS })),
    ...ruleCases(),
  ];
  return { 'cases.json': `${JSON.stringify({ cases }, null, 2)}\n` };
}
