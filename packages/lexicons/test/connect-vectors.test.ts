import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkConnectRequest } from '../src/connect.js';

interface Case {
  name: string;
  token: string;
  didDocument: unknown;
  audience: string;
  owner: string;
  now: string;
  usedIds: { iss: string; jti: string }[];
  expected: unknown;
}

const { cases } = JSON.parse(
  readFileSync(join(import.meta.dirname, '../vectors/connect/cases.json'), 'utf8'),
) as { cases: Case[] };

describe('vectors of connect requests', () => {
  it.each(cases)('$name', async ({ token, didDocument, audience, owner, now, ...rest }) => {
    const result = await checkConnectRequest({
      token,
      didDocument,
      audience,
      owner,
      now: new Date(now),
      remember: (iss, jti) => !rest.usedIds.some((used) => used.iss === iss && used.jti === jti),
    });
    // Dates as the vectors write them.
    expect(JSON.parse(JSON.stringify(result))).toEqual(rest.expected);
  });
});
