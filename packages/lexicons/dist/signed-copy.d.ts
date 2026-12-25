import type { ChangeSigner } from './change-signature.js';
import * as defs from './generated/org/example/layer/defs.defs.js';
/** A signed copy. */
export type SignedCopy = defs.SignedCopy;
/** Signs with a layer key. An `@atproto/crypto` keypair, P-256 or K-256, is one. */
export type CopySigner = ChangeSigner;
export type SignedCopyFailure = 'malformed' | 'owner' | 'cid';
export type SignedCopyCheck = {
    valid: true;
} | {
    valid: false;
    reason: SignedCopyFailure;
};
export type SignedCopyVerification = {
    valid: true;
} | {
    valid: false;
    reason: SignedCopyFailure | 'declaration' | 'unknown-key' | 'key-not-valid' | 'signature';
};
/**
 * Checks what a copy says about itself: its form, that `uri` is an `entity://`
 * address of `owner` and that `cid` is the CID of `record`. It does not check
 * the signature: use `verifySignedCopy`.
 */
export declare function checkSignedCopy(copy: unknown): Promise<SignedCopyCheck>;
/**
 * The signed copy of one version of an item for one recipient.
 *
 * @param signer The owner's layer key.
 * @param copy.deliveredAt The time of signing; now if absent.
 * @throws {TypeError} If `uri` is not an `entity://` address of `owner`, or a
 *   value is not allowed.
 */
export declare function signCopy(copy: {
    owner: string;
    recipient: string;
    uri: string;
    record: unknown;
    deliveredAt?: Date;
}, signer: CopySigner): Promise<SignedCopy>;
/**
 * Checks a copy with the owner's declaration: everything that `checkSignedCopy`
 * checks, that `sig.key` is a layer key that was valid at `deliveredAt`, and the
 * signature. Of the declaration it reads only `$type`, `createdAt` and `keys`, so
 * one without `service` is as good as any. It does not say
 * that the declaration is the owner's: get it from their repository, or use
 * `verifyCopyBundle`.
 */
export declare function verifySignedCopy(copy: unknown, declarationRecord: unknown): Promise<SignedCopyVerification>;
