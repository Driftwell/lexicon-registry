// Rules of the layer records that a schema cannot hold. They are in
// docs/layer-records.md. The functions take data and make no network calls.
import { isDatetimeString, isValidDid } from '@atproto/syntax';
import { isEntityUri } from './entity-uri.js';
import { hasOnly } from './has-only.js';
import { isItemUri } from './item-uri.js';
import { parseServiceRef } from './service-ref.js';
import * as strongRef from './generated/com/atproto/repo/strongRef.defs.js';
import * as change from './generated/org/example/layer/change.defs.js';
import * as declaration from './generated/org/example/layer/declaration.defs.js';
import * as defs from './generated/org/example/layer/defs.defs.js';
import { $type as DELETED_MARKER } from './generated/org/example/layer/deletedMarker.defs.js';
import { $type as EDITOR } from './generated/org/example/layer/editor.defs.js';
import * as grant from './generated/org/example/layer/grant.defs.js';
import { $type as NOTICE } from './generated/org/example/layer/notice.defs.js';
import * as publication from './generated/org/example/layer/publication.defs.js';
import { $type as RECEIVED_COPY } from './generated/org/example/layer/receivedCopy.defs.js';
import { $type as SENDER_DECISION } from './generated/org/example/layer/senderDecision.defs.js';
import { $type as SENDER_RULE } from './generated/org/example/layer/senderRule.defs.js';
import * as suggestion from './generated/org/example/layer/suggestion.defs.js';

/** What a declaration says about the layer of an account. */
export type DeclarationReading =
  | { result: 'layer'; service: string; did: string; serviceId: string }
  | { result: 'no-layer' }
  | { result: 'invalid' };

/**
 * Reads a declaration. Pass `undefined` only if the PDS answered that there is
 * no record: a failed fetch is not that. For `no-layer` and `invalid`, contact
 * no server, also not one that you remember.
 */
export function readDeclaration(record: unknown): DeclarationReading {
  if (record === undefined) return { result: 'no-layer' };
  const parsed = declaration.main.$safeParse(record);
  if (!parsed.success) return { result: 'invalid' };
  const { service } = parsed.value;
  if (service === undefined) return { result: 'no-layer' };
  const parts = parseServiceRef(service);
  if (parts === undefined) return { result: 'invalid' };
  return { result: 'layer', service, ...parts };
}

/** Milliseconds of a datetime of the AT Protocol, or `NaN` if it is not one. */
const timeOf = (value: unknown): number =>
  isDatetimeString(value) ? Date.parse(value) : Number.NaN;

/**
 * The declared key that was valid at a time, from `validFrom` up to but not
 * including `validUntil`. It does not matter whether the declaration has a
 * `service`. Validate the declaration first.
 */
export function findDeclaredKey(
  record: declaration.Main,
  key: string,
  at: Date,
): declaration.Key | undefined {
  const time = at.getTime();
  // A comparison with `NaN` is false, so an unreadable time finds nothing.
  return record.keys.find(
    (entry) =>
      entry.key === key &&
      time >= timeOf(entry.validFrom) &&
      (entry.validUntil === undefined || time < timeOf(entry.validUntil)),
  );
}

/**
 * The record types of the layer itself. No grant, connect request or change
 * request may name one: a service that could write grants could give itself
 * access to everything.
 */
export const PROTECTED_TYPES: readonly string[] = Object.freeze([
  change.$type,
  declaration.$type,
  DELETED_MARKER,
  EDITOR,
  grant.$type,
  NOTICE,
  publication.$type,
  RECEIVED_COPY,
  SENDER_DECISION,
  SENDER_RULE,
  suggestion.$type,
]);

const protectedNames = new Set(PROTECTED_TYPES.map((type) => type.toLowerCase()));

/** Whether a type is one of `PROTECTED_TYPES`, in any case of its letters. */
export function isProtectedType(type: string): boolean {
  return protectedNames.has(type.toLowerCase());
}

/** Whether a grant follows the rules, or the first reason why it does not. */
export type GrantCheck =
  'valid' | 'malformed' | 'target' | 'create-without-collections' | 'layer-type' | 'other-owner';

/** Checks a grant that `owner` holds. Expiry is not checked: see `grantTerms`. */
export function checkGrant(record: unknown, owner: string): GrantCheck {
  const parsed = grant.main.$safeParse(record);
  if (!parsed.success || !isValidDid(owner)) return 'malformed';
  const { items, collections, operations } = parsed.value;
  if ((items === undefined) === (collections === undefined)) return 'target';
  if (items !== undefined && !items.every(isItemUri)) return 'malformed';
  if (operations?.includes('create') && collections === undefined) {
    return 'create-without-collections';
  }
  // Both address forms are <scheme>://<DID>/<type>/<key>.
  const parts = (items ?? []).map((uri) => uri.split('/'));
  const types = collections ?? parts.map((part) => part[3] ?? '');
  if (types.some(isProtectedType)) return 'layer-type';
  if (parts.some((part) => part[2] !== owner)) return 'other-owner';
  return 'valid';
}

export type GrantOperation = 'create' | 'update' | 'delete' | 'share';
export type CopyMode = 'live' | 'cached' | 'delivered';

/** What a grant really allows at one time. */
export interface GrantTerms {
  access: 'none' | 'read' | 'suggest' | 'write';
  operations: GrantOperation[];
  copy: CopyMode;
  /** The only fields that can change, as JSON Pointers. Missing means all. */
  fields?: string[];
}

const OPERATIONS: readonly GrantOperation[] = ['create', 'update', 'delete', 'share'];
const COPY_MODES: readonly CopyMode[] = ['live', 'cached', 'delivered'];
const LEVELS = ['read', 'suggest', 'write'] as const;

/**
 * The access of a grant that `owner` holds, at `now`. A grant that `checkGrant`
 * refuses, that has expired or whose `access` is unknown gives none. Use this,
 * not the fields of the record.
 */
export function grantTerms(record: unknown, owner: string, now: Date): GrantTerms {
  const nothing = (): GrantTerms => ({ access: 'none', operations: [], copy: 'live', fields: [] });
  if (checkGrant(record, owner) !== 'valid') return nothing();
  const { access, operations, copy, fields, expiresAt } = record as grant.Main;
  const level = LEVELS.find((known) => known === access);
  const time = now.getTime();
  if (level === undefined || Number.isNaN(time)) return nothing();
  if (expiresAt !== undefined && !(time < timeOf(expiresAt))) return nothing();
  const asked: readonly string[] = operations ?? ['update'];
  return {
    access: level,
    operations: level === 'read' ? [] : OPERATIONS.filter((known) => asked.includes(known)),
    copy: copy === undefined ? 'cached' : (COPY_MODES.find((known) => known === copy) ?? 'live'),
    ...(fields === undefined ? {} : { fields: [...fields] }),
  };
}

// The records below may keep no content, under any name. The schemas accept
// unknown fields, so each check holds the closed list of the field names.

const PROPOSED_GRANT = defs.proposedGrant.$type;
const SIGNATURE = defs.signature.$type;

const isClosedGrant = (value: object | undefined): boolean =>
  value === undefined ||
  hasOnly(value, ['audience', 'access', 'copy', 'expiresAt'], PROPOSED_GRANT);

const isClosedSignature = (value: object | undefined): boolean =>
  value === undefined || hasOnly(value, ['key', 'value'], SIGNATURE);

/** Whether each of these fields is present (`true`) or absent (`false`). */
function shape(value: object, expected: Record<string, boolean>): boolean {
  const record = value as Record<string, unknown>;
  return Object.entries(expected).every(
    ([name, present]) => (record[name] !== undefined) === present,
  );
}

const HISTORY_FIELDS = [
  'item',
  'author',
  'operation',
  'requestId',
  'createdAt',
  'baseCid',
  'resultCid',
  'changedFields',
  'grantUri',
  'grant',
  'sig',
];

const HISTORY_SHAPES: Record<string, Record<string, boolean>> = {
  create: { baseCid: false, resultCid: true, grantUri: false, grant: false },
  update: { baseCid: true, resultCid: true, grantUri: false, grant: false },
  delete: { baseCid: true, resultCid: false, grantUri: false, grant: false },
  share: { baseCid: false, resultCid: false, changedFields: false, grantUri: true, grant: true },
};

/**
 * Whether a value is a history record (`layer.change`) that holds no content
 * and has the fields of its operation.
 */
export function isHistoryRecord(value: unknown): value is change.Main {
  const parsed = change.main.$safeParse(value);
  if (!parsed.success) return false;
  const record = parsed.value;
  const expected = Object.hasOwn(HISTORY_SHAPES, record.operation)
    ? HISTORY_SHAPES[record.operation]
    : undefined;
  return (
    expected !== undefined &&
    hasOnly(record, HISTORY_FIELDS, change.$type) &&
    isClosedGrant(record.grant) &&
    isClosedSignature(record.sig) &&
    shape(record, expected) &&
    isItemUri(record.item) &&
    (record.grantUri === undefined || isEntityUri(record.grantUri))
  );
}

const SUGGESTION_FIELDS = [
  'requester',
  'requestId',
  'operation',
  'createdAt',
  'status',
  'item',
  'collection',
  'baseCid',
  'resultCid',
];

/** The fields of a request by its operation, and those of a pending one. */
const SUGGESTION_SHAPES: Record<
  string,
  { request: Record<string, boolean>; pending: Record<string, boolean> }
> = {
  create: {
    request: { collection: true, baseCid: false },
    pending: { record: true, patch: false, grant: false },
  },
  update: {
    request: { item: true, collection: false, baseCid: true },
    pending: { record: false, patch: true, grant: false },
  },
  delete: {
    request: { item: true, collection: false, baseCid: true, resultCid: false },
    pending: { record: false, patch: false, grant: false },
  },
  share: {
    request: { item: true, collection: false, baseCid: false, resultCid: false },
    pending: { record: false, patch: false, grant: true },
  },
};

/**
 * Whether a value is a suggestion (`layer.suggestion`) in one of its two forms,
 * with the fields of its operation. A decided one holds no content.
 */
export function isSuggestion(value: unknown): value is suggestion.Main {
  const parsed = suggestion.main.$safeParse(value);
  if (!parsed.success) return false;
  const record = parsed.value;
  const expected = Object.hasOwn(SUGGESTION_SHAPES, record.operation)
    ? SUGGESTION_SHAPES[record.operation]
    : undefined;
  if (
    expected === undefined ||
    !hasOnly(record, SUGGESTION_FIELDS, suggestion.$type) ||
    !shape(record, expected.request) ||
    (record.item !== undefined && !isItemUri(record.item))
  ) {
    return false;
  }
  const { status } = record;
  if (suggestion.pending.$isTypeOf(status)) {
    return (
      hasOnly(
        status,
        ['patch', 'record', 'message', 'grant', 'sig'],
        `${suggestion.$type}#pending`,
      ) &&
      shape(status, expected.pending) &&
      isClosedGrant(status.grant) &&
      isClosedSignature(status.sig)
    );
  }
  if (!suggestion.outcome.$isTypeOf(status)) return false;
  // An accepted create or update names what it saved, for a repeated request.
  const saved =
    status.state !== 'accepted' ||
    ((record.operation !== 'create' ||
      (record.item !== undefined && record.resultCid !== undefined)) &&
      (record.operation !== 'update' || record.resultCid !== undefined));
  return (
    saved &&
    hasOnly(status, ['state', 'decidedAt', 'grant'], `${suggestion.$type}#outcome`) &&
    shape(status, { grant: record.operation === 'share' }) &&
    isClosedGrant(status.grant)
  );
}

/**
 * Whether a value is a link from a private draft to its published record
 * (`layer.publication`) that holds nothing else.
 */
export function isPublication(value: unknown): value is publication.Main {
  const parsed = publication.main.$safeParse(value);
  if (!parsed.success) return false;
  const { draft, record } = parsed.value;
  return (
    hasOnly(parsed.value, ['draft', 'record', 'createdAt'], publication.$type) &&
    hasOnly(record, ['uri', 'cid'], strongRef.$type) &&
    isEntityUri(draft) &&
    record.uri.startsWith('at://') &&
    isItemUri(record.uri)
  );
}
