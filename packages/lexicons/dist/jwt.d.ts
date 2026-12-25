import { type Fields } from './markpub.js';
export declare const isAlgorithm: (value: unknown) => value is "ES256K" | "ES256";
/** The bytes of a part, only if it is the one way of writing them. */
export declare function decodePart(part: string): Uint8Array | undefined;
export declare function decodeObject(part: string): Fields | undefined;
/** The parts of a token, not checked. Refuse a too long token before. */
export declare function decodeToken(token: string): {
    header: Fields;
    claims: Fields;
    signature: Uint8Array<ArrayBufferLike>;
    signed: Uint8Array<ArrayBuffer>;
} | undefined;
/** The `#atproto` key of a DID document, as a did:key. */
export declare function signingKey(didDocument: unknown, did: string): string | undefined;
export declare function verifies(key: string, alg: string, bytes: Uint8Array, signature: Uint8Array): Promise<boolean>;
