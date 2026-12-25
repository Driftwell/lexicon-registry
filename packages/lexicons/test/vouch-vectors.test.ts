import { jsonToLex } from '@atproto/lex';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as accept from '../src/generated/org/example/vouch/accept.defs.js';
import * as person from '../src/generated/org/example/vouch/person.defs.js';
import { recordCid } from '../src/record-cid.js';
import { checkVouch, type VouchCheck } from '../src/vouch.js';

type Arguments = Parameters<typeof checkVouch>;

interface Case {
  name: string;
  now: string;
  vouch: Arguments[0];
  acceptances: Arguments[1];
  result: VouchCheck;
}

const { cases } = JSON.parse(
  readFileSync(join(import.meta.dirname, '../vectors/vouch/cases.json'), 'utf8'),
) as { cases: Case[] };

describe('vectors of vouches', () => {
  it.each(cases)('$name', async ({ now, vouch, acceptances, result }) => {
    const records = [vouch.record, ...acceptances.map((found) => found.record)];
    const schemas = [person.main, ...acceptances.map(() => accept.main)];
    for (const [index, schema] of schemas.entries()) {
      const value = jsonToLex(records[index] as never, { strict: true });
      expect(schema.$safeValidate(value).success).toBe(true);
    }
    expect(vouch.cid).toBe(await recordCid(vouch.record));
    expect(checkVouch(vouch, acceptances, new Date(now))).toBe(result);
  });
});
