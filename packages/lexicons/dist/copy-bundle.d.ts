import { type SignedCopyVerification } from './signed-copy.js';
export type CopyBundleFailure = Extract<SignedCopyVerification, {
    valid: false;
}>['reason'] | 'proof' | 'identity' | 'account-signature';
export type CopyBundleCheck = {
    status: 'verified';
    accountKey: 'current' | 'earlier' | 'as-seen';
} | {
    status: 'account-not-checked';
    accountKey: 'not-checked';
} | {
    status: 'invalid';
    reason: CopyBundleFailure;
};
/**
 * Checks a bundle with nothing but what it holds: the signed copy against the
 * declaration, the repository proof of the declaration and, with identity data,
 * the account key that signed the repository.
 *
 * Without identity data the result is `account-not-checked`: the account key is
 * then neither valid nor false. `earlier` means that the key was replaced later,
 * so whoever holds the old key could have made the evidence.
 *
 * @param bundle The bundle in its JSON form, as a parsed bundle file.
 */
export declare function verifyCopyBundle(bundle: unknown): Promise<CopyBundleCheck>;
