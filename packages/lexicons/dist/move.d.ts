import * as confirmMove from './generated/org/example/layer/confirmMove.defs.js';
import * as declaration from './generated/org/example/layer/declaration.defs.js';
/** Lengths are in characters, times in seconds. */
export declare const MOVE_LIMITS: Readonly<{
    hold: 300;
    moveIdMin: 22;
    moveIdMax: 128;
    token: 8000;
}>;
/**
 * The OAuth scope that the new server needs to call `confirmMove`. The audience
 * is any, because the old server is not known in advance. Ask for it only when
 * the owner starts a move.
 */
export declare const MOVE_SCOPE = "rpc:org.example.layer.confirmMove?aud=*";
/** The input of `confirmMove`. */
export type MoveRequest = confirmMove.$InputBody;
/** A new move ID of 128 random bits, for the manifest of an export. */
export declare function createMoveId(): string;
/** Whether a value has the form of a move ID. It cannot tell how random it is. */
export declare function isMoveId(value: unknown): value is string;
/** Checks the input of a call. Refuse a `malformed` one with `InvalidRequest`. */
export declare function checkMoveRequest(input: unknown): 'valid' | 'malformed';
export type MoveAnswer = {
    open: true;
    heldUntil: string;
    declarationCid: string;
} | {
    open: false;
};
/**
 * Reads the answer of the old server. Pass the body of a successful response,
 * and `undefined` for an error, a timeout or no response. Only a complete
 * `open: true` allows a planned move.
 */
export declare function readMoveAnswer(body: unknown): MoveAnswer;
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
/**
 * Whether the old server may accept changes of an owner: not from the first
 * positive answer until the move is cancelled. Time alone does not lift this.
 */
export declare function acceptsChangesDuringMove(moves: readonly StoredMove[]): boolean;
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
export declare function answerMove(options: {
    request: MoveRequest;
    moves: readonly StoredMove[];
    declaration: {
        record: unknown;
        cid: string;
    } | undefined;
    service: string;
    now: Date;
}): {
    answer: MoveAnswer;
    hold?: MoveHold;
};
/**
 * What the old server does when the owner cancels a move:
 *
 * - `refused`: a positive answer still holds it.
 * - `cancel`: there never was a positive answer; mark it `cancelled`.
 * - `write`: mark it `cancelling`, then write `renewDeclaration` with
 *   `swapRecord`; it is `cancelled` only when that write has succeeded.
 */
export declare function cancelMove(move: StoredMove, now: Date): 'refused' | 'cancel' | 'write';
export type MoveTokenFailure = 'too-long' | 'malformed' | 'type' | 'algorithm' | 'issuer' | 'signature' | 'audience' | 'method' | 'expired' | 'replayed';
export type MoveTokenCheck = {
    valid: true;
    jti: string;
    expiresAt: Date;
} | {
    valid: false;
    reason: MoveTokenFailure;
};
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
export declare function checkMoveToken(options: {
    token: string;
    didDocument: unknown;
    audience: string;
    owner: string;
    now: Date;
    remember: (iss: string, jti: string, expiresAt: Date) => boolean | Promise<boolean>;
}): Promise<MoveTokenCheck>;
export type MoveSource = {
    result: 'ask';
    /** The address of the method, without the `owner` parameter. */
    url: string;
    /** The `aud` of the token. */
    audience: string;
} | {
    result: 'recovery';
} | {
    result: 'here';
} | {
    result: 'invalid';
};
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
export declare function findMoveSource(options: {
    declaration: unknown;
    didDocument?: unknown;
    ownService: string;
}): MoveSource;
/**
 * The declaration that the new server writes: its own `service` and key. The old
 * keys stay listed, and those still valid end now.
 *
 * @param record The present declaration, or `undefined` if there is none.
 * @throws {TypeError} When a value is not allowed.
 */
export declare function takeOverDeclaration(record: unknown, options: {
    service: string;
    key: string;
    now: Date;
}): declaration.Main;
/**
 * The present declaration with a later `updatedAt` and so another CID, which the
 * old server writes to cancel a confirmed move.
 *
 * @throws {TypeError} When the value is not a declaration or `now` not a time.
 */
export declare function renewDeclaration(record: unknown, now: Date): declaration.Main;
