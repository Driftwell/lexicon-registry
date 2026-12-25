import type { ChangeOperation } from './change-requests.js';
import * as change from './generated/org/example/layer/change.defs.js';
import * as defs from './generated/org/example/layer/defs.defs.js';
export type ChangeSummary = {
    $type: string;
    owner: string;
    requestId: string;
    operation: ChangeOperation;
    item?: string;
    collection?: string;
    baseCid?: string;
    resultCid?: string;
    grant?: defs.ProposedGrant;
};
/** What a summary takes from a request or a history record. */
export interface SummaryFields {
    requestId: string;
    operation: string;
    item?: string | undefined;
    collection?: string | undefined;
    baseCid?: string | undefined;
    resultCid?: string | undefined;
    grant?: defs.ProposedGrant | undefined;
}
/**
 * The summary of a request to `owner`. Only the fields of the operation are
 * taken. A `create` and an `update` need `resultCid`, the CID that the record
 * will have: `recordCid` of the new record, or of `applyPatch` of the current
 * one. `grant` is taken exactly as it is sent.
 *
 * @throws {TypeError} If the operation is unknown or a field of it is missing.
 */
export declare function changeSummary(owner: string, request: SummaryFields): ChangeSummary;
/**
 * The summary that the author of a history record signed. The owner and, for a
 * `create`, the type are those of the item address.
 *
 * @throws {TypeError} If the record lacks a field of its operation. Check it
 *   with `isHistoryRecord` first.
 */
export declare function changeSummaryFromHistory(record: change.Main): ChangeSummary;
/** The bytes that are signed: the summary as DAG-CBOR. */
export declare function changeSummaryBytes(summary: ChangeSummary): Uint8Array;
/** Signs with a layer key. An `@atproto/crypto` keypair, P-256 or K-256, is one. */
export interface ChangeSigner {
    /** The `did:key` of the public key. */
    did(): string;
    /** ECDSA over the SHA-256 of the bytes, compact, with a low S. */
    sign(bytes: Uint8Array): Promise<Uint8Array>;
}
/** The `sig` of a change request. */
export declare function signChange(summary: ChangeSummary, signer: ChangeSigner): Promise<{
    key: string;
    value: string;
}>;
/**
 * Whether `sig` is the signature of its own key over the summary. It does not say
 * that the key is the author's: check that with `findDeclaredKey` in the
 * author's declaration.
 */
export declare function verifyChange(summary: ChangeSummary, sig: {
    key: string;
    value: string;
}): Promise<boolean>;
