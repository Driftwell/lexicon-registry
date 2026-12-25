// The call between two layer servers during a planned move (`layer.confirmMove`)
// and the steps around it. The rules are in docs/move.md. The functions take
// data and make no network calls.
import { toBase64 } from '@atproto/lex';
import { layerEndpoint } from './did-document.js';
import * as confirmMove from './generated/org/example/layer/confirmMove.defs.js';
import * as declaration from './generated/org/example/layer/declaration.defs.js';
import { decodeToken, isAlgorithm, signingKey, verifies } from './jwt.js';
import { readDeclaration } from './layer-records.js';
import { parseServiceRef } from './service-ref.js';

/** Lengths are in characters, times in seconds. */
export const MOVE_LIMITS = Object.freeze({
  hold: 300,
  moveIdMin: 22,
  moveIdMax: 128,
  token: 8000,
});

/**
 * The OAuth scope that the new server needs to call `confirmMove`. The audience
 * is any, because the old server is not known in advance. Ask for it only when
 * the owner starts a move.
 */
export const MOVE_SCOPE = `rpc:${confirmMove.$lxm}?aud=*`;

/** The input of `confirmMove`. */
export type MoveRequest = confirmMove.$InputBody;

/** A new move ID of 128 random bits, for the manifest of an export. */
export function createMoveId(): string {
  return toBase64(crypto.getRandomValues(new Uint8Array(16)), 'base64url');
}

/** Whether a value has the form of a move ID. It cannot tell how random it is. */
export function isMoveId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= MOVE_LIMITS.moveIdMin &&
    value.length <= MOVE_LIMITS.moveIdMax &&
    /^[A-Za-z0-9_-]+$/.test(value)
  );
}

/** Checks the input of a call. Refuse a `malformed` one with `InvalidRequest`. */
export function checkMoveRequest(input: unknown): 'valid' | 'malformed' {
  const parsed = confirmMove.$input.schema.safeParse(input);
  return parsed.success &&
    isMoveId(parsed.value.moveId) &&
    parseServiceRef(parsed.value.newService) !== undefined
    ? 'valid'
    : 'malformed';
}

export type MoveAnswer =
  { open: true; heldUntil: string; declarationCid: string } | { open: false };

/**
 * Reads the answer of the old server. Pass the body of a successful response,
 * and `undefined` for an error, a timeout or no response. Only a complete
 * `open: true` allows a planned move.
 */
export function readMoveAnswer(body: unknown): MoveAnswer {
  const parsed = confirmMove.$output.schema.safeParse(body);
  if (!parsed.success) return { open: false };
  const { open, heldUntil, declarationCid } = parsed.value;
  return open === true && heldUntil !== undefined && declarationCid !== undefined
    ? { open, heldUntil, declarationCid }
    : { open: false };
}

/** The last positive answer of a move. */
export interface MoveHold {
  newService: string;
  heldUntil: string;
}

/** What the old server stores about one move of an owner. */
export interface StoredMove {
  moveId: string;
  /** The CID of the manifest of the export. */
  manifestCid: string;
  /** `cancelling` from before the declaration write until it has succeeded. */
  state: 'open' | 'cancelling' | 'cancelled';
  /** Whether the data changed since the export. */
  changed: boolean;
  /** Set by the first positive answer and never removed. */
  hold?: MoveHold;
}

/** A positive answer was given and the move is not cancelled. */
const isConfirmed = (move: StoredMove): boolean =>
  move.hold !== undefined && move.state !== 'cancelled';

/**
 * Whether the old server may accept changes of an owner: not from the first
 * positive answer until the move is cancelled. Time alone does not lift this.
 */
export function acceptsChangesDuringMove(moves: readonly StoredMove[]): boolean {
  return !moves.some(isConfirmed);
}

const isHeld = (move: StoredMove, now: Date): boolean =>
  move.hold !== undefined && now.getTime() < Date.parse(move.hold.heldUntil);

/**
 * The decision of the old server about a request that passed `checkMoveRequest`
 * and `checkMoveToken`. Store `hold` in the move **before** sending the answer,
 * and remember every `newService` that got one. Handle the calls, changes and
 * cancels of one owner one at a time. If the declaration cannot be read, do not
 * call this: answer `AccountUnavailable`.
 *
 * @param options.moves Every move of the owner that the server stored. None for
 *   an owner that it does not know.
 * @param options.declaration The owner's current declaration and its CID, or
 *   `undefined` if the PDS answered that there is none.
 * @param options.service The old server's own DID, `#` and service ID.
 * @throws {TypeError} When `now` is not a time.
 */
export function answerMove(options: {
  request: MoveRequest;
  moves: readonly StoredMove[];
  declaration: { record: unknown; cid: string } | undefined;
  service: string;
  now: Date;
}): { answer: MoveAnswer; hold?: MoveHold } {
  const { request, moves, declaration: current, service, now } = options;
  if (Number.isNaN(now.getTime())) throw new TypeError('not a time');
  const { moveId, manifestCid, newService } = request;
  const no = { answer: { open: false } as const };

  const move = moves.find((stored) => stored.moveId === moveId);
  if (
    move === undefined ||
    move.state !== 'open' ||
    move.manifestCid !== manifestCid ||
    move.changed ||
    moves.some((other) => other !== move && isConfirmed(other)) ||
    (isHeld(move, now) && move.hold?.newService !== newService) ||
    current === undefined
  ) {
    return no;
  }
  const reading = readDeclaration(current.record);
  if (reading.result !== 'layer' || reading.service !== service) return no;

  const heldUntil = new Date(now.getTime() + MOVE_LIMITS.hold * 1000).toISOString();
  return {
    answer: { open: true, heldUntil, declarationCid: current.cid },
    hold: { newService, heldUntil },
  };
}

/**
 * What the old server does when the owner cancels a move:
 *
 * - `refused`: a positive answer still holds it.
 * - `cancel`: there never was a positive answer; mark it `cancelled`.
 * - `write`: mark it `cancelling`, then write `renewDeclaration` with
 *   `swapRecord`; it is `cancelled` only when that write has succeeded.
 */
export function cancelMove(move: StoredMove, now: Date): 'refused' | 'cancel' | 'write' {
  if (Number.isNaN(now.getTime())) throw new TypeError('not a time');
  if (!isConfirmed(move)) return 'cancel';
  return isHeld(move, now) ? 'refused' : 'write';
}

export type MoveTokenFailure =
  | 'too-long'
  | 'malformed'
  | 'type'
  | 'algorithm'
  | 'issuer'
  | 'signature'
  | 'audience'
  | 'method'
  | 'expired'
  | 'replayed';

export type MoveTokenCheck =
  { valid: true; jti: string; expiresAt: Date } | { valid: false; reason: MoveTokenFailure };

/**
 * Checks the service token of a call, before any account data is read. It must
 * be signed by the owner's account. The first failure wins.
 *
 * @param options.token The bearer token.
 * @param options.didDocument The document of `owner`, resolved by the server.
 * @param options.audience The old server's own DID, `#` and service ID.
 * @param options.owner The `owner` parameter of the call.
 * @param options.remember Stores the pair of issuer and ID until `expiresAt`
 *   and answers `true` only if it was not stored yet, in one step. Called only
 *   for a token that passed every other check.
 * @throws {TypeError} When `now` is not a time.
 */
export async function checkMoveToken(options: {
  token: string;
  didDocument: unknown;
  audience: string;
  owner: string;
  now: Date;
  remember: (iss: string, jti: string, expiresAt: Date) => boolean | Promise<boolean>;
}): Promise<MoveTokenCheck> {
  const { token, didDocument, audience, owner, remember } = options;
  const now = options.now.getTime() / 1000;
  if (Number.isNaN(now)) throw new TypeError('not a time');
  const fail = (reason: MoveTokenFailure): MoveTokenCheck => ({ valid: false, reason });

  if (typeof token !== 'string') return fail('malformed');
  if (token.length > MOVE_LIMITS.token) return fail('too-long');
  const decoded = decodeToken(token);
  if (!decoded) return fail('malformed');
  const { header, claims, signature, signed } = decoded;
  if (header['typ'] !== undefined && header['typ'] !== 'JWT') return fail('type');
  const alg = header['alg'];
  if (!isAlgorithm(alg)) return fail('algorithm');
  const { iss, aud, lxm, exp, jti } = claims;
  if (typeof iss !== 'string' || iss !== owner) return fail('issuer');
  const key = signingKey(didDocument, iss);
  if (key === undefined) return fail('issuer');
  if (!(await verifies(key, alg, signed, signature))) return fail('signature');
  if (aud !== audience) return fail('audience');
  if (lxm !== confirmMove.$lxm) return fail('method');
  if (typeof exp !== 'number' || typeof jti !== 'string' || jti === '') return fail('malformed');
  const expiresAt = new Date(exp * 1000);
  if (Number.isNaN(expiresAt.getTime())) return fail('malformed');
  if (now >= exp) return fail('expired');
  if ((await remember(iss, jti, expiresAt)) !== true) return fail('replayed');
  return { valid: true, jti, expiresAt };
}

export type MoveSource =
  | {
      result: 'ask';
      /** The address of the method, without the `owner` parameter. */
      url: string;
      /** The `aud` of the token. */
      audience: string;
    }
  | { result: 'recovery' }
  | { result: 'here' }
  | { result: 'invalid' };

/**
 * Where the new server asks. This is the only way to find the old server: never
 * use an address from the export.
 *
 * - `ask`: call `url`. Refuse private network addresses and follow no redirect.
 * - `recovery`: there is no old server. Make no call and keep access off.
 * - `here`: the declaration names the caller already.
 * - `invalid`: make no call and write nothing.
 *
 * @param options.declaration As for `readDeclaration`: `undefined` only if the
 *   PDS answered that there is none.
 * @param options.didDocument The document of the DID that the declaration names.
 * @param options.ownService The new server's own DID, `#` and service ID.
 */
export function findMoveSource(options: {
  declaration: unknown;
  didDocument?: unknown;
  ownService: string;
}): MoveSource {
  const reading = readDeclaration(options.declaration);
  if (reading.result === 'no-layer') return { result: 'recovery' };
  if (reading.result === 'invalid') return reading;
  if (reading.service === options.ownService) return { result: 'here' };
  const endpoint = layerEndpoint(options.didDocument, reading.did, reading.serviceId);
  if (endpoint === undefined) return { result: 'invalid' };
  return { result: 'ask', url: `${endpoint}/xrpc/${confirmMove.$lxm}`, audience: reading.service };
}

/** The time of a write: `now`, but always after the present `updatedAt`. */
function writeTime(record: declaration.Main | undefined, now: Date): declaration.Main['createdAt'] {
  if (Number.isNaN(now.getTime())) throw new TypeError('not a time');
  const last = record?.updatedAt === undefined ? Number.NaN : Date.parse(record.updatedAt);
  const time = new Date(Number.isNaN(last) ? now : Math.max(now.getTime(), last + 1));
  return time.toISOString() as declaration.Main['createdAt'];
}

function parseDeclaration(record: unknown): declaration.Main {
  const parsed = declaration.main.$safeParse(record);
  if (!parsed.success) throw new TypeError('not a declaration');
  return parsed.value;
}

/**
 * The declaration that the new server writes: its own `service` and key. The old
 * keys stay listed, and those still valid end now.
 *
 * @param record The present declaration, or `undefined` if there is none.
 * @throws {TypeError} When a value is not allowed.
 */
export function takeOverDeclaration(
  record: unknown,
  options: { service: string; key: string; now: Date },
): declaration.Main {
  const { service, key, now } = options;
  if (parseServiceRef(service) === undefined) throw new TypeError(`not a service: ${service}`);
  if (!key.startsWith('did:key:')) throw new TypeError(`not a key: ${key}`);
  const present = record === undefined ? undefined : parseDeclaration(record);
  const time = writeTime(present, now);
  const ended = (present?.keys ?? []).map((entry) =>
    entry.validUntil === undefined
      ? // Never before it began, if this server's clock is behind.
        {
          ...entry,
          validUntil: Date.parse(entry.validFrom) > Date.parse(time) ? entry.validFrom : time,
        }
      : entry,
  );
  return parseDeclaration({
    createdAt: time,
    ...present,
    $type: declaration.$type,
    service,
    keys: [...ended, { key, validFrom: time }],
    updatedAt: time,
  });
}

/**
 * The present declaration with a later `updatedAt` and so another CID, which the
 * old server writes to cancel a confirmed move.
 *
 * @throws {TypeError} When the value is not a declaration or `now` not a time.
 */
export function renewDeclaration(record: unknown, now: Date): declaration.Main {
  const present = parseDeclaration(record);
  return { ...present, updatedAt: writeTime(present, now) };
}
