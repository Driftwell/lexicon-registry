// Signed copies (`layer.defs#signedCopy`): the signed bytes, signing and the
// checks. The format is in docs/signed-copies.md. The functions take data and
// make no network calls.
import { verifySignature } from '@atproto/crypto';
import { fromBase64, toBase64 } from '@atproto/lex';
import type { ChangeSigner } from './change-signature.js';
import { recordBytes } from './data-model.js';
import { parseEntityUri } from './entity-uri.js';
import * as declaration from './generated/org/example/layer/declaration.defs.js';
import * as defs from './generated/org/example/layer/defs.defs.js';
import { findDeclaredKey } from './layer-records.js';
import { recordCid } from './record-cid.js';

/** A signed copy. */
export type SignedCopy = defs.SignedCopy;

/** Signs with a layer key. An `@atproto/crypto` keypair, P-256 or K-256, is one. */
export type CopySigner = ChangeSigner;

export type SignedCopyFailure = 'malformed' | 'owner' | 'cid';

export type SignedCopyCheck = { valid: true } | { valid: false; reason: SignedCopyFailure };

export type SignedCopyVerification =
  | { valid: true }
  | {
      valid: false;
      reason: SignedCopyFailure | 'declaration' | 'unknown-key' | 'key-not-valid' | 'signature';
    };

/** The bytes that are signed: every member of the copy except `sig`. */
function signedBytes(copy: object): Uint8Array {
  return recordBytes(Object.fromEntries(Object.entries(copy).filter(([name]) => name !== 'sig')));
}

/** The value by the schema, or undefined. */
function parse<T>(schema: { $safeParse(value: unknown): { success: boolean; value?: T } }) {
  return (value: unknown): T | undefined => {
    // The library throws, instead of failing, on some objects that it takes
    // for a link where it expects text.
    try {
      const parsed = schema.$safeParse(value);
      return parsed.success ? parsed.value : undefined;
    } catch {
      return undefined;
    }
  };
}

const ownsAddress = (owner: string, uri: string): boolean => {
  try {
    return parseEntityUri(uri).did === owner;
  } catch {
    return false;
  }
};

/**
 * Checks what a copy says about itself: its form, that `uri` is an `entity://`
 * address of `owner` and that `cid` is the CID of `record`. It does not check
 * the signature: use `verifySignedCopy`.
 */
export async function checkSignedCopy(copy: unknown): Promise<SignedCopyCheck> {
  const fail = (reason: SignedCopyFailure): SignedCopyCheck => ({ valid: false, reason });
  const parsed = parse<SignedCopy>(defs.signedCopy)(copy);
  // The library reads an object that it takes for a link as text. `sig.value`
  // has no format that would then refuse it.
  if (!parsed || typeof (copy as SignedCopy).sig.value !== 'string') return fail('malformed');
  const { owner, uri, cid, record } = parsed;
  let actual: string;
  try {
    // Refuses a value outside the data model, in any member.
    signedBytes(copy as object);
    actual = await recordCid(record);
  } catch {
    return fail('malformed');
  }
  if (!ownsAddress(owner, uri)) return fail('owner');
  return actual === cid ? { valid: true } : fail('cid');
}

/**
 * The signed copy of one version of an item for one recipient.
 *
 * @param signer The owner's layer key.
 * @param copy.deliveredAt The time of signing; now if absent.
 * @throws {TypeError} If `uri` is not an `entity://` address of `owner`, or a
 *   value is not allowed.
 */
export async function signCopy(
  copy: {
    owner: string;
    recipient: string;
    uri: string;
    record: unknown;
    deliveredAt?: Date;
  },
  signer: CopySigner,
): Promise<SignedCopy> {
  const { owner, recipient, uri, record, deliveredAt = new Date() } = copy;
  if (!ownsAddress(owner, uri)) throw new TypeError(`not an item of ${owner}: ${uri}`);
  const unsigned = {
    owner,
    recipient,
    uri,
    cid: await recordCid(record),
    record,
    // Throws if the time is not one.
    deliveredAt: deliveredAt.toISOString(),
  };
  const signature = await signer.sign(signedBytes(unsigned));
  const signed = {
    ...unsigned,
    sig: { key: signer.did(), value: toBase64(signature, 'base64url') },
  };
  const parsed = defs.signedCopy.$safeParse(signed);
  if (!parsed.success) throw new TypeError('not a signed copy');
  return signed as SignedCopy;
}

/**
 * Checks a copy with the owner's declaration: everything that `checkSignedCopy`
 * checks, that `sig.key` is a layer key that was valid at `deliveredAt`, and the
 * signature. Of the declaration it reads only `$type`, `createdAt` and `keys`, so
 * one without `service` is as good as any. It does not say
 * that the declaration is the owner's: get it from their repository, or use
 * `verifyCopyBundle`.
 */
export async function verifySignedCopy(
  copy: unknown,
  declarationRecord: unknown,
): Promise<SignedCopyVerification> {
  const check = await checkSignedCopy(copy);
  if (!check.valid) return check;
  const { sig, deliveredAt } = copy as SignedCopy;
  const fail = (
    reason: 'declaration' | 'unknown-key' | 'key-not-valid' | 'signature',
  ): SignedCopyVerification => ({ valid: false, reason });

  // Only what the check uses, so that another field, such as an invalid
  // `service`, cannot make an old copy unprovable.
  const { $type, createdAt, keys } = (declarationRecord ?? {}) as Record<string, unknown>;
  const declared = parse<declaration.Main>(declaration.main)({ $type, createdAt, keys });
  if (!declared) return fail('declaration');
  if (!declared.keys.some((entry) => entry.key === sig.key)) return fail('unknown-key');
  if (!findDeclaredKey(declared, sig.key, new Date(deliveredAt))) {
    return fail('key-not-valid');
  }
  try {
    const signature = fromBase64(sig.value, 'base64url');
    // Only the one way of writing the bytes, without padding.
    if (toBase64(signature, 'base64url') !== sig.value) return fail('signature');
    // Refuses a high S and the DER form.
    return (await verifySignature(sig.key, signedBytes(copy as object), signature))
      ? { valid: true }
      : fail('signature');
  } catch {
    return fail('signature');
  }
}
