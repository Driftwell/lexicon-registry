import { jsonToLex } from '@atproto/lex';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { $type as CHANGE } from '../src/generated/org/example/layer/change.defs.js';
import { $type as DECLARATION } from '../src/generated/org/example/layer/declaration.defs.js';
import { $type as GRANT } from '../src/generated/org/example/layer/grant.defs.js';
import { $type as SUGGESTION } from '../src/generated/org/example/layer/suggestion.defs.js';
import { $type as TASK } from '../src/generated/org/example/task.defs.js';
import { $type as IGNORE } from '../src/generated/org/example/vouch/ignore.defs.js';
import {
  checkGrant,
  findDeclaredKey,
  grantTerms,
  isHistoryRecord,
  isProtectedType,
  isPublication,
  isSuggestion,
  PROTECTED_TYPES,
  readDeclaration,
} from '../src/layer-records.js';
import { recordCid } from '../src/record-cid.js';

const root = join(import.meta.dirname, '../../..');

const vectors = <T>(file: string): T =>
  JSON.parse(
    readFileSync(join(import.meta.dirname, '../vectors/layer-records', file), 'utf8'),
  ) as T;

type Key = Parameters<typeof findDeclaredKey>;

const declarations = vectors<{
  cases: { name: string; record?: unknown; reading: unknown }[];
  keys: { name: string; record: Key[0]; key: string; at: string; found: boolean }[];
}>('declaration.json');

const grants = vectors<{
  cases: {
    name: string;
    owner: string;
    now: string;
    grant: unknown;
    check: string;
    terms: unknown;
  }[];
}>('grant.json');

const records = vectors<{
  cases: {
    kind: 'history' | 'suggestion' | 'publication';
    name: string;
    record: unknown;
    valid: boolean;
    cid?: string;
  }[];
}>('records.json');

const checks = { history: isHistoryRecord, suggestion: isSuggestion, publication: isPublication };

describe('vectors of declarations', () => {
  it.each(declarations.cases)('reads $name', ({ record, reading }) => {
    expect(readDeclaration(record)).toEqual(reading);
  });

  it.each(declarations.keys)('finds the $name: $found', ({ record, key, at, found }) => {
    expect(findDeclaredKey(record, key, new Date(at))?.key).toBe(found ? key : undefined);
  });

  it('finds no other key, and none at an unreadable time', () => {
    const [{ record, key, at }] = declarations.keys as [(typeof declarations.keys)[number]];
    expect(findDeclaredKey(record, 'did:key:zOther', new Date(at))).toBeUndefined();
    expect(findDeclaredKey(record, key, new Date('never'))).toBeUndefined();
  });

  it('reads anything but a declaration as invalid', () => {
    for (const value of [null, {}, 'x', { $type: DECLARATION }]) {
      expect(readDeclaration(value)).toEqual({ result: 'invalid' });
    }
  });
});

describe('vectors of grants', () => {
  it.each(grants.cases)('$name', ({ grant, owner, now, check, terms }) => {
    expect(checkGrant(grant, owner)).toBe(check);
    expect(grantTerms(grant, owner, new Date(now))).toEqual(terms);
  });

  it('gives nothing for an unreadable time, record or owner', () => {
    const [{ grant, owner }] = grants.cases as [(typeof grants.cases)[number]];
    expect(grantTerms(grant, owner, new Date('never')).access).toBe('none');
    expect(checkGrant({}, owner)).toBe('malformed');
    expect(checkGrant(grant, 'ana')).toBe('malformed');
  });
});

describe('protected types', () => {
  it('holds every record Lexicon under layer', () => {
    const folder = join(root, 'lexicons');
    const found = readdirSync(folder, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.json') && file !== 'status.json')
      .map((file) => JSON.parse(readFileSync(join(folder, file), 'utf8')))
      .filter((doc) => doc.defs.main?.type === 'record' && doc.id.split('.').at(-2) === 'layer')
      .map((doc) => doc.id as string);

    expect(found.length).toBeGreaterThan(0);
    expect([...PROTECTED_TYPES].sort()).toEqual(found.sort());
  });

  it('cannot be changed, and ignores the case of letters', () => {
    expect(Object.isFrozen(PROTECTED_TYPES)).toBe(true);
    expect(isProtectedType(GRANT.toUpperCase())).toBe(true);
    for (const type of [CHANGE, SUGGESTION]) expect(isProtectedType(type)).toBe(true);
    for (const type of [TASK, IGNORE]) expect(isProtectedType(type)).toBe(false);
  });
});

describe('the inbox records', () => {
  const inbox = ['deletedMarker', 'notice', 'receivedCopy', 'senderDecision', 'senderRule'].map(
    (name) => CHANGE.replace(/change$/, name),
  );

  it.each(inbox)('%s is protected and no grant may name it', (type) => {
    expect(isProtectedType(type)).toBe(true);
    const grant = {
      $type: GRANT,
      audience: 'did:web:mail.example',
      access: 'read',
      createdAt: '2026-12-24T10:00:00Z',
    };
    const item = `entity://did:plc:ana/${type}/3lab2c`;
    for (const target of [{ collections: [type] }, { items: [item] }]) {
      expect(checkGrant({ ...grant, ...target }, 'did:plc:ana')).toBe('layer-type');
    }
  });
});

describe('vectors of history, suggestions and links', () => {
  it.each(records.cases)('$name', ({ kind, record, valid }) => {
    expect(checks[kind](jsonToLex(record as never, { strict: true }))).toBe(valid);
  });

  const pending = records.cases.filter((found) => found.cid !== undefined);

  it.each(pending)('gives $name the same CID after writing and reading', async (found) => {
    const written = JSON.stringify(jsonToLex(found.record as never, { strict: true }));
    expect(await recordCid(JSON.parse(written))).toBe(found.cid);
  });
});
