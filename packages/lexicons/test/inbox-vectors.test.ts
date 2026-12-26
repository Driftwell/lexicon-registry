import { jsonToLex } from '@atproto/lex';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { verifyCopyBundle } from '../src/copy-bundle.js';
import * as receivedCopy from '../src/generated/org/example/layer/receivedCopy.defs.js';
import * as senderDecision from '../src/generated/org/example/layer/senderDecision.defs.js';
import * as senderRule from '../src/generated/org/example/layer/senderRule.defs.js';
import {
  INBOX_METHODS,
  inboxTypes,
  isDeletedMarker,
  isInboxNotice,
  isListedRequest,
  isReceivedCopyUri,
  placeNotice,
} from '../src/inbox.js';

const read = <T>(file: string): T =>
  JSON.parse(readFileSync(join(import.meta.dirname, '../vectors/inbox', file), 'utf8')) as T;

type Case<Input> = Input & { name: string; expected: unknown };

const vectors = read<{
  permissions: Case<{ method: string; permissions: string[] }>[];
  types: Case<{ owner: string; now: string; grants: unknown[] }>[];
  placement: Case<Parameters<typeof placeNotice>[0]>[];
  requests: Case<{ receivedAt: string; decision?: { decision: string; decidedAt: string } }>[];
  addresses: Case<{ uri: string; owner: string }>[];
  notices: Case<{ record: unknown }>[];
  markers: Case<{ record: unknown }>[];
  decisions: Case<{ record: unknown }>[];
  senderRules: Case<{ record: unknown }>[];
}>('cases.json');

const lex = (value: unknown) => jsonToLex(value as never, { strict: true });

describe('inbox vectors', () => {
  it.each(vectors.permissions)('permission: $name', ({ method, permissions, expected }) => {
    expect(permissions.includes(INBOX_METHODS[method] as string)).toBe(expected);
  });

  it.each(vectors.types)('types: $name', ({ grants, owner, now, expected }) => {
    expect(inboxTypes(grants, owner, new Date(now))).toEqual(expected);
  });

  it.each(vectors.placement)('placement: $name', ({ name, expected, ...input }) => {
    expect(placeNotice(input), name).toBe(expected);
  });

  it.each(vectors.requests)('requests: $name', ({ receivedAt, decision, expected }) => {
    expect(isListedRequest(receivedAt, decision)).toBe(expected);
  });

  it.each(vectors.addresses)('address: $name', ({ uri, owner, expected }) => {
    expect(isReceivedCopyUri(uri, owner)).toBe(expected);
  });

  it.each(vectors.notices)('notice: $name', ({ record, expected }) => {
    expect(isInboxNotice(lex(record))).toBe(expected);
  });

  it.each(vectors.markers)('marker: $name', ({ record, expected }) => {
    expect(isDeletedMarker(lex(record))).toBe(expected);
  });

  it.each(vectors.decisions)('decision: $name', ({ record, expected }) => {
    expect(senderDecision.main.$safeParse(lex(record)).success).toBe(expected);
  });

  it.each(vectors.senderRules)('sender rule: $name', ({ record, expected }) => {
    expect(senderRule.main.$safeParse(lex(record)).success).toBe(expected);
  });

  it('holds a received copy that verifies offline', async () => {
    const record = read<{ bundle: unknown }>('received-copy.json');
    expect(receivedCopy.main.$safeParse(lex(record)).success).toBe(true);
    expect(await verifyCopyBundle(record.bundle)).toEqual({
      status: 'verified',
      accountKey: 'current',
    });
  });
});
