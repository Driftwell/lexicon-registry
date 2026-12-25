import { verifySignature } from '@atproto/crypto';
import { fromBase64, toBase64 } from '@atproto/lex';
import { encode } from '@atproto/lex-cbor';
import * as addressProof from './generated/org/example/content/addressProof.defs.js';
import { isHttpsUrl } from './https.js';
import { isFields } from './markpub.js';
/** The property of `site.standard.publication` that holds a proof. */
export const ADDRESS_PROOF_PROPERTY = 'addressProof';
/**
 * Whether a value can be the `address` of a proof: an `https:` URL in normal
 * form, with a lowercase host and no trailing slash, query, fragment or user.
 */
export function isProofAddress(address) {
    if (!isHttpsUrl(address) || address.endsWith('/'))
        return false;
    const url = new URL(address);
    return address === url.origin + (url.pathname === '/' ? '' : url.pathname);
}
/** Whether a value is the `at://` address of a record, with a DID. */
function isRecordUri(uri) {
    return /^at:\/\/did:[a-z]+:[A-Za-z0-9._:%-]+\/[A-Za-z0-9.-]+\/[A-Za-z0-9._:~-]+$/.test(uri);
}
/** The bytes that are signed: the object without `sig`, plus `publication`. */
function signedBytes(proof, publication) {
    const fields = Object.fromEntries(Object.entries(proof).filter(([name]) => name !== 'sig'));
    return encode({ ...fields, publication });
}
/** The proof in a publication record. Not checked: use `checkAddressProof`. */
export function readAddressProof(publication) {
    const proof = isFields(publication) ? publication[ADDRESS_PROOF_PROPERTY] : undefined;
    return isFields(proof) && proof['$type'] === addressProof.$type ? proof : undefined;
}
/**
 * Signs a proof for one publication record.
 *
 * @param publicationUri The `at://` address, with a DID, of the record that will hold it.
 * @returns The object to store as the property `addressProof` of that record.
 * @throws {TypeError} When a value is not allowed.
 */
export async function signAddressProof(fields, publicationUri, signer) {
    const { address, state, issuedAt, signedAt } = fields;
    if (!isProofAddress(address))
        throw new TypeError(`not a proof address: ${address}`);
    if (!isRecordUri(publicationUri)) {
        throw new TypeError(`not the address of a record with a DID: ${publicationUri}`);
    }
    const unsigned = { $type: addressProof.$type, address, state, issuedAt, signedAt };
    const signature = await signer.sign(signedBytes(unsigned, publicationUri));
    const proof = {
        ...unsigned,
        sig: { key: signer.did(), value: toBase64(signature, 'base64url') },
    };
    const result = addressProof.main.safeValidate(proof);
    if (!result.success)
        throw new TypeError(`invalid address proof: ${result.reason.message}`);
    return proof;
}
/** Whether the signature is that of the key over the bytes. */
async function verifies(key, bytes, value) {
    try {
        const signature = fromBase64(value, 'base64url');
        // Only the one way of writing the bytes, without padding.
        if (toBase64(signature, 'base64url') !== value)
            return false;
        return await verifySignature(key, bytes, signature);
    }
    catch {
        return false;
    }
}
/**
 * Checks the proof of a publication record. A key that is only in the record is
 * never trusted.
 *
 * @param options.publication The record, decoded.
 * @param options.uri The `at://` address, with a DID, where the record was found.
 * @param options.acceptedKeys The service's current and old public keys, as did:key.
 */
export async function checkAddressProof(options) {
    const { publication, uri, acceptedKeys } = options;
    const fail = (reason) => ({ valid: false, reason });
    const stored = readAddressProof(publication);
    if (!stored)
        return fail('no-proof');
    const parsed = addressProof.main.safeValidate(stored);
    // `publication` is signed but never stored.
    if (!parsed.success || Object.hasOwn(stored, 'publication'))
        return fail('invalid-proof');
    const { address, state, issuedAt, signedAt, sig } = parsed.value;
    if (!isProofAddress(address))
        return fail('invalid-address');
    if (!isRecordUri(uri))
        return fail('invalid-record-uri');
    if (!acceptedKeys.includes(sig.key))
        return fail('unknown-key');
    let bytes;
    try {
        bytes = signedBytes(stored, uri);
    }
    catch {
        // An added field holds what DAG-CBOR cannot, such as a float.
        return fail('invalid-proof');
    }
    if (!(await verifies(sig.key, bytes, sig.value)))
        return fail('bad-signature');
    const serve = state === 'active';
    if (serve) {
        const url = publication['url'];
        if (typeof url !== 'string' || url.replace(/\/$/, '') !== address)
            return fail('url-mismatch');
    }
    return { valid: true, state, serve, reserve: true, address, issuedAt, signedAt };
}
