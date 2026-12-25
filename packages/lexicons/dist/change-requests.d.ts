import * as requestChange from './generated/org/example/layer/requestChange.defs.js';
/** The input of `requestChange`. */
export type ChangeRequest = requestChange.$InputBody;
export type ChangeOperation = 'create' | 'update' | 'delete' | 'share';
/** Whether a value can be a `requestId`. */
export declare function isRequestId(value: unknown): value is string;
/**
 * Types whose items are never shared: a send record names Bcc recipients, and a
 * message state says what its owner read.
 */
export declare const NEVER_SHARED_TYPES: readonly string[];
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
export declare function checkChangeRequest(input: unknown): ChangeRequestCheck;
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
export declare function compareRequests(stored: RequestFacts, repeated: RequestFacts): 'same' | 'different';
/**
 * The current CID from the error of a `requestChange` call, or `undefined` if it
 * is not `StaleBase` or carries no CID, which a proxy may have dropped. Then read
 * the item with `getItem`.
 */
export declare function readCurrentCid(error: unknown): string | undefined;
export {};
