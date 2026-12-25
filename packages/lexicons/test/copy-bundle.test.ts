import { jsonToLex, type JsonValue } from '@atproto/lex';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { verifyCopyBundle } from '../src/copy-bundle.js';
import * as defs from '../src/generated/org/example/layer/defs.defs.js';

const { cases } = JSON.parse(
  readFileSync(join(import.meta.dirname, '../vectors/signed-copy/bundles.json'), 'utf8'),
) as { cases: { name: string; bundle: Record<string, unknown>; expected: { status: string } }[] };

describe('copy bundle vectors', () => {
  it.each(cases)('$name', async ({ bundle, expected }) => {
    // As a file: written and read with a general JSON parser.
    const read: unknown = JSON.parse(JSON.stringify(bundle));
    expect(defs.copyBundle.$safeParse(jsonToLex(read as JsonValue)).success).toBe(true);
    expect(await verifyCopyBundle(read)).toEqual(expected);
  });

  it('refuses what is no bundle, and gives the reason of the copy check', async () => {
    const [first] = cases;
    const bundle = first?.bundle as { copy: object };
    for (const value of [undefined, {}, { ...bundle, receivedAt: 'today' }]) {
      expect(await verifyCopyBundle(value)).toEqual({ status: 'invalid', reason: 'malformed' });
    }
    const altered = { ...bundle, copy: { ...bundle.copy, recipient: 'did:plc:cyn' } };
    expect(await verifyCopyBundle(altered)).toEqual({ status: 'invalid', reason: 'signature' });
  });
});
