// Reading and verifying a compact JWT. Internal: not exported by the package.
import { parseMultikey, verifySignature } from '@atproto/crypto';
import { fromBase64, toBase64 } from '@atproto/lex';
import { entry } from './did-document.js';
import { isFields, type Fields } from './markpub.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

export const isAlgorithm = (value: unknown): value is 'ES256K' | 'ES256' =>
  value === 'ES256K' || value === 'ES256';

/** The bytes of a part, only if it is the one way of writing them. */
export function decodePart(part: string): Uint8Array | undefined {
  try {
    const bytes = fromBase64(part, 'base64url');
    return toBase64(bytes, 'base64url') === part ? bytes : undefined;
  } catch {
    return undefined;
  }
}

export function decodeObject(part: string): Fields | undefined {
  const bytes = decodePart(part);
  if (!bytes) return undefined;
  try {
    const value: unknown = JSON.parse(decoder.decode(bytes));
    return isFields(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

/** The parts of a token, not checked. Refuse a too long token before. */
export function decodeToken(token: string) {
  const parts = token.split('.');
  if (parts.length !== 3) return undefined;
  const [first = '', second = '', third = ''] = parts;
  const header = decodeObject(first);
  const claims = decodeObject(second);
  const signature = decodePart(third);
  if (!header || !claims || !signature) return undefined;
  return { header, claims, signature, signed: encoder.encode(`${first}.${second}`) };
}

/** The `#atproto` key of a DID document, as a did:key. */
export function signingKey(didDocument: unknown, did: string): string | undefined {
  if (!isFields(didDocument) || didDocument['id'] !== did) return undefined;
  const method = entry(didDocument, 'verificationMethod', did, 'atproto');
  const multibase = method?.['publicKeyMultibase'];
  if (method?.['type'] !== 'Multikey' || typeof multibase !== 'string') return undefined;
  try {
    parseMultikey(multibase);
  } catch {
    return undefined;
  }
  return `did:key:${multibase}`;
}

export async function verifies(
  key: string,
  alg: string,
  bytes: Uint8Array,
  signature: Uint8Array,
): Promise<boolean> {
  try {
    // Refuses a key of another curve, a high S and the DER form.
    return await verifySignature(key, bytes, signature, { jwtAlg: alg });
  } catch {
    return false;
  }
}
