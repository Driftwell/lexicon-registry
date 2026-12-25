import { jsonToLex } from '@atproto/lex';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkServiceRecord, isServiceResultConsistent } from '../src/registry.js';

type Result = Parameters<typeof isServiceResultConsistent>[0];

interface Case {
  name: string;
  type: string;
  part: string;
  valid: boolean;
  refusedBy?: 'schema' | 'rule';
  /** Of a service record: the DID of the account that holds it. */
  account?: string;
  value: unknown;
}

const generated = join(import.meta.dirname, '../src/generated');
const { cases } = JSON.parse(
  readFileSync(join(import.meta.dirname, '../vectors/registry-services/cases.json'), 'utf8'),
) as { cases: Case[] };

/** The service results that a value holds. */
function resultsOf(part: string, value: unknown): Result[] {
  if (part === 'serviceResult') return [value as Result];
  return part === 'output' ? ((value as { services?: Result[] }).services ?? []) : [];
}

async function outcome({ type, part, value, account }: Case): Promise<Case['refusedBy']> {
  // Loaded by module path, which stays right when the namespace changes.
  const module = await import(join(generated, `${type.replaceAll('.', '/')}.defs.ts`));
  const schema =
    part === 'params' ? module.$params : part === 'output' ? module.$output.schema : module[part];
  const lex = jsonToLex(value as Parameters<typeof jsonToLex>[0], { strict: true });
  if (!schema.safeValidate(lex).success) return 'schema';
  if (account !== undefined && checkServiceRecord(lex, account) !== 'valid') return 'rule';
  return resultsOf(part, lex).every(isServiceResultConsistent) ? undefined : 'rule';
}

describe('vectors of the service listings', () => {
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
