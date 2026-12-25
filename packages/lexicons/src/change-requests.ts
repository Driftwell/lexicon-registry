// Rules of change requests that a schema cannot hold. They are in
// docs/layer-methods.md. The functions take data and make no network calls.
import { l } from '@atproto/lex';
import * as requestChange from './generated/org/example/layer/requestChange.defs.js';
import * as defs from './generated/org/example/layer/defs.defs.js';
import { $type as SENT } from './generated/org/example/mail/sent.defs.js';
import { $type as STATE } from './generated/org/example/mail/state.defs.js';
import { isItemUri } from './item-uri.js';
import { InvalidPatchError, readPatch } from './json-patch.js';
import { isProtectedType } from './layer-records.js';

/** The input of `requestChange`. */
export type ChangeRequest = requestChange.$InputBody;

export type ChangeOperation = 'create' | 'update' | 'delete' | 'share';

const REQUEST_ID = /^[A-Za-z0-9._~:-]{1,128}$/;

/** Whether a value can be a `requestId`. */
export function isRequestId(value: unknown): value is string {
  return typeof value === 'string' && REQUEST_ID.test(value);
}

/**
 * The fields of each operation, apart from `requestId`, `operation` and the
 * optional `message` and `sig`: those it needs, and those it may have.
 */
const SHAPES: Record<ChangeOperation, { needs: string[]; may: string[] }> = {
  create: { needs: ['collection', 'record'], may: ['resultCid'] },
  update: { needs: ['item', 'baseCid', 'patch'], may: ['resultCid'] },
  delete: { needs: ['item', 'baseCid'], may: [] },
  share: { needs: ['item', 'grant'], may: [] },
};

/** Whether an object, if there is one, has only these fields and its own `$type`. */
const isClosed = (value: object | undefined, names: readonly string[], type: string): boolean =>
  value === undefined ||
  Object.entries(value).every(
    ([name, field]) =>
      field === undefined || (name === '$type' ? field === type : names.includes(name)),
  );

/**
 * Types whose items are never shared: a send record names Bcc recipients, and a
 * message state says what its owner read.
 */
export const NEVER_SHARED_TYPES: readonly string[] = Object.freeze([SENT, STATE]);

const neverShared = new Set(NEVER_SHARED_TYPES.map((type) => type.toLowerCase()));

/** Whether a request has the form of its operation, or why not. */
export type ChangeRequestCheck = 'valid' | 'malformed' | 'layer-type' | 'never-shared';

/**
 * Checks the input of `requestChange` before anything else is done with it.
 * For `malformed`, answer `InvalidRequest`. `layer-type` names a type of the
 * layer itself: answer `ItemNotFound` or `ChangeNotAllowed`, as for any item
 * that no grant can cover, and save nothing. `never-shared` is a `share` of an
 * item of one of `NEVER_SHARED_TYPES`: answer `ChangeNotAllowed`, or
 * `ItemNotFound` if the caller cannot read the item. Grants, `baseCid`, the
 * record itself and the signature are not checked here.
 */
export function checkChangeRequest(input: unknown): ChangeRequestCheck {
  const parsed = requestChange.$input.schema.safeParse(input);
  if (!parsed.success) return 'malformed';
  const request = parsed.value;
  const { operation, requestId, item, patch, grant, sig } = request;
  if (!isRequestId(requestId) || !Object.hasOwn(SHAPES, operation)) return 'malformed';
  const { needs, may } = SHAPES[operation as ChangeOperation];
  const allowed = ['requestId', 'operation', 'message', 'sig', ...needs, ...may];
  const present = Object.entries(request).flatMap(([name, field]) =>
    field === undefined ? [] : [name],
  );
  if (
    !present.every((name) => allowed.includes(name)) ||
    !needs.every((name) => present.includes(name)) ||
    !isClosed(grant, ['audience', 'access', 'copy', 'expiresAt'], defs.proposedGrant.$type) ||
    !isClosed(sig, ['key', 'value'], defs.signature.$type) ||
    // A signature covers the result, so the request has to name it.
    (sig !== undefined && may.includes('resultCid') && request.resultCid === undefined) ||
    (item !== undefined && !isItemUri(item))
  ) {
    return 'malformed';
  }
  if (patch !== undefined) {
    try {
      readPatch(patch);
    } catch (error) {
      if (error instanceof InvalidPatchError) return 'malformed';
      throw error;
    }
  }
  // Both address forms are <scheme>://<DID>/<type>/<key>.
  const type = item === undefined ? request.collection : item.split('/')[3];
  if (type === undefined) return 'valid';
  if (isProtectedType(type)) return 'layer-type';
  return operation === 'share' && neverShared.has(type.toLowerCase()) ? 'never-shared' : 'valid';
}

interface ProposedTerms {
  audience: string;
  copy?: string | undefined;
  expiresAt?: string | undefined;
}

/**
 * What is kept of a request after its content is gone: a history record
 * (`layer.change`), a suggestion (`layer.suggestion`) or a later request.
 */
export interface RequestFacts {
  operation: string;
  item?: string | undefined;
  collection?: string | undefined;
  baseCid?: string | undefined;
  resultCid?: string | undefined;
  grant?: ProposedTerms | undefined;
  /** A suggestion keeps the proposed grant of a share here. */
  status?: object | undefined;
}

const grantOf = (facts: RequestFacts): ProposedTerms | undefined =>
  facts.grant ?? (facts.status as { grant?: ProposedTerms } | undefined)?.grant;

/** A history record of a create has no `collection`: its item names the type. */
const collectionOf = (facts: RequestFacts): string | undefined =>
  facts.collection ?? facts.item?.split('/')[3];

/**
 * Whether a request with a `requestId` that the caller already used has the same
 * content as the first one. If it has, give the first answer again; if not,
 * answer `RequestIdReused`. `message` and `sig` do not count.
 *
 * A layer MUST keep the `resultCid` that it computes in the suggestion of a
 * held `create` or `update`, also when the request had none, and after the
 * outcome. For a `create`, set `resultCid` of the repeated request to
 * `recordCid(record)` first: without it, the two count as different. For an
 * `update`, the CIDs count when both sides have one, so set it on the repeated
 * request while its `baseCid` is current. After that version is gone, a repeat
 * without `resultCid` counts as `same` whatever its patch is.
 */
export function compareRequests(
  stored: RequestFacts,
  repeated: RequestFacts,
): 'same' | 'different' {
  const { operation } = stored;
  if (operation !== repeated.operation) return 'different';
  let same: boolean;
  if (operation === 'create') {
    same =
      collectionOf(stored) === repeated.collection &&
      repeated.resultCid !== undefined &&
      stored.resultCid === repeated.resultCid;
  } else if (operation === 'update') {
    same =
      stored.item === repeated.item &&
      stored.baseCid === repeated.baseCid &&
      (stored.resultCid === undefined ||
        repeated.resultCid === undefined ||
        stored.resultCid === repeated.resultCid);
  } else if (operation === 'delete') {
    same = stored.item === repeated.item && stored.baseCid === repeated.baseCid;
  } else {
    const first = grantOf(stored);
    const second = grantOf(repeated);
    same =
      operation === 'share' &&
      stored.item === repeated.item &&
      first !== undefined &&
      second !== undefined &&
      first.audience === second.audience &&
      (first.copy ?? 'cached') === (second.copy ?? 'cached') &&
      first.expiresAt === second.expiresAt;
  }
  return same ? 'same' : 'different';
}

const CID = l.string({ format: 'cid' });

/**
 * The current CID from the error of a `requestChange` call, or `undefined` if it
 * is not `StaleBase` or carries no CID, which a proxy may have dropped. Then read
 * the item with `getItem`.
 */
export function readCurrentCid(error: unknown): string | undefined {
  const body = (error as { body?: unknown } | null | undefined)?.body;
  if (typeof body !== 'object' || body === null) return undefined;
  const { error: name, currentCid } = body as { error?: unknown; currentCid?: unknown };
  if (name !== 'StaleBase') return undefined;
  const parsed = CID.safeParse(currentCid);
  return parsed.success ? parsed.value : undefined;
}
