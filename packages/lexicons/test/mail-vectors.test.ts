import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkChangeRequest } from '../src/change-requests.js';
import { $type as SENT } from '../src/generated/org/example/mail/sent.defs.js';
import { $type as STATE } from '../src/generated/org/example/mail/state.defs.js';
import { $type as MESSAGE } from '../src/generated/org/example/message.defs.js';
import { checkMessage, checkMessageState, checkSendRecord } from '../src/mail.js';

const vectors = JSON.parse(
  readFileSync(join(import.meta.dirname, '../vectors/mail/cases.json'), 'utf8'),
) as {
  cases: { name: string; type: string; record: unknown; check: string; reason?: string }[];
  checkShare: { name: string; input: unknown; check: string }[];
};

const checks: Record<string, (record: unknown) => string> = {
  [MESSAGE]: checkMessage,
  [SENT]: checkSendRecord,
  [STATE]: checkMessageState,
};

describe('mail vectors', () => {
  it.each(vectors.cases)('$name', ({ type, record, check, reason }) => {
    expect(checks[type]?.(record)).toBe(check);
    expect(reason === undefined).toBe(check === 'valid');
  });

  it.each(vectors.checkShare)('$name', ({ input, check }) => {
    expect(checkChangeRequest(input)).toBe(check);
  });
});
