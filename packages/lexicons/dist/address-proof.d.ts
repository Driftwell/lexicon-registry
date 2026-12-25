import * as addressProof from './generated/org/example/content/addressProof.defs.js';
import { type Fields } from './markpub.js';
/** The property of `site.standard.publication` that holds a proof. */
export declare const ADDRESS_PROOF_PROPERTY = "addressProof";
/** Signs with the service's key. An `@atproto/crypto` keypair is one. */
export interface ProofSigner {
    /** The did:key of the public key. */
    did(): string;
    /** ECDSA over the SHA-256 of the bytes, compact, with a low S. */
    sign(bytes: Uint8Array): Promise<Uint8Array>;
}
export type AddressProofFailure = 'no-proof' | 'invalid-proof' | 'invalid-address' | 'invalid-record-uri' | 'unknown-key' | 'bad-signature' | 'url-mismatch';
export type AddressProofCheck = {
    valid: false;
    reason: AddressProofFailure;
} | {
    valid: true;
    state: string;
    /** Whether to serve the blog at the address. */
    serve: boolean;
    /** The name stays reserved for this account and publication. */
    reserve: true;
    address: string;
    issuedAt: string;
    signedAt: string;
};
/**
 * Whether a value can be the `address` of a proof: an `https:` URL in normal
 * form, with a lowercase host and no trailing slash, query, fragment or user.
 */
export declare function isProofAddress(address: string): boolean;
/** The proof in a publication record. Not checked: use `checkAddressProof`. */
export declare function readAddressProof(publication: unknown): Fields | undefined;
/**
 * Signs a proof for one publication record.
 *
 * @param publicationUri The `at://` address, with a DID, of the record that will hold it.
 * @returns The object to store as the property `addressProof` of that record.
 * @throws {TypeError} When a value is not allowed.
 */
export declare function signAddressProof(fields: {
    address: string;
    state: 'active' | 'removed';
    issuedAt: string;
    signedAt: string;
}, publicationUri: string, signer: ProofSigner): Promise<addressProof.Main & {
    $type: typeof addressProof.$type;
}>;
/**
 * Checks the proof of a publication record. A key that is only in the record is
 * never trusted.
 *
 * @param options.publication The record, decoded.
 * @param options.uri The `at://` address, with a DID, where the record was found.
 * @param options.acceptedKeys The service's current and old public keys, as did:key.
 */
export declare function checkAddressProof(options: {
    publication: unknown;
    uri: string;
    acceptedKeys: readonly string[];
}): Promise<AddressProofCheck>;
