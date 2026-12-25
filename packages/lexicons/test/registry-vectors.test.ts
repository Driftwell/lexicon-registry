import { jsonToLex } from '@atproto/lex';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isEditorResultConsistent } from '../src/registry.js';

type Result = Parameters<typeof isEditorResultConsistent>[0];

interface Case {
  name: string;
  type: string;
  part: string;
  valid: boolean;
  refusedBy?: 'schema' | 'rule';
  value: unknown;
}

const generated = join(import.meta.dirname, '../src/generated');
const { cases } = JSON.parse(
  readFileSync(join(import.meta.dirname, '../vectors/registry-editors/cases.json'), 'utf8'),
) as { cases: Case[] };

/** The editor results that a value holds. */
function resultsOf({ part, value }: Case): Result[] {
  if (part === 'editorResult') return [value as Result];
  return part === 'output' ? ((value as { editors?: Result[] }).editors ?? []) : [];
}

async function outcome(testCase: Case): Promise<Case['refusedBy']> {
  const { type, part, value } = testCase;
  // Loaded by module path, which stays right when the namespace changes.
  const module = await import(join(generated, `${type.replaceAll('.', '/')}.defs.ts`));
  const schema =
    part === 'params' ? module.$params : part === 'output' ? module.$output.schema : module[part];
  const lex = jsonToLex(value as Parameters<typeof jsonToLex>[0], { strict: true });
  if (!schema.safeValidate(lex).success) return 'schema';
  return resultsOf(testCase).every(isEditorResultConsistent) ? undefined : 'rule';
}

describe('vectors of the editor registry', () => {
  it('has cases of both kinds of refusal', () => {
    expect(new Set(cases.map((testCase) => testCase.refusedBy))).toEqual(
      new Set([undefined, 'schema', 'rule']),
    );
  });

  it.each(cases)('$name', async (testCase) => {
    expect(testCase.valid).toBe(testCase.refusedBy === undefined);
    expect(await outcome(testCase)).toBe(testCase.refusedBy);
  });
});
