// The signed summary of a change request: it names the versions before and
// after, never a value, so history can keep the signature. The rules are in
// docs/layer-methods.md. You pass in the signing key; nothing uses the network.
import { verifySignature } from '@atproto/crypto';
import { fromBase64, toBase64 } from '@atproto/lex';
import { encode } from '@atproto/lex-cbor';
import type { ChangeOperation } from './change-requests.js';
import * as change from './generated/org/example/layer/change.defs.js';
import * as defs from './generated/org/example/layer/defs.defs.js';

/** The `$type` of a summary. It is no Lexicon definition: a summary is never sent. */
const SUMMARY_TYPE = `${defs.proposedGrant.$type.split('#')[0]}#changeSummary`;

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

/** The fields that each operation signs, after `owner`, `requestId` and `operation`. */
const SIGNED: Record<ChangeOperation, readonly (keyof SummaryFields)[]> = {
  create: ['collection', 'resultCid'],
  update: ['item', 'baseCid', 'resultCid'],
  delete: ['item', 'baseCid'],
  share: ['item', 'grant'],
};

/**
 * The summary of a request to `owner`. Only the fields of the operation are
 * taken. A `create` and an `update` need `resultCid`, the CID that the record
 * will have: `recordCid` of the new record, or of `applyPatch` of the current
 * one. `grant` is taken exactly as it is sent.
 *
 * @throws {TypeError} If the operation is unknown or a field of it is missing.
 */
export function changeSummary(owner: string, request: SummaryFields): ChangeSummary {
  const { requestId, operation } = request;
  if (!Object.hasOwn(SIGNED, operation)) throw new TypeError(`unknown operation: ${operation}`);
  const fields = SIGNED[operation as ChangeOperation].map((name) => {
    const value = request[name];
    if (value === undefined) throw new TypeError(`a summary of ${operation} needs ${name}`);
    return [name, value] as const;
  });
  return {
    $type: SUMMARY_TYPE,
    owner,
    requestId,
    operation: operation as ChangeOperation,
    ...Object.fromEntries(fields),
  };
}

/**
 * The summary that the author of a history record signed. The owner and, for a
 * `create`, the type are those of the item address.
 *
 * @throws {TypeError} If the record lacks a field of its operation. Check it
 *   with `isHistoryRecord` first.
 */
export function changeSummaryFromHistory(record: change.Main): ChangeSummary {
  // Both address forms are <scheme>://<DID>/<type>/<key>.
  const [, , owner = '', collection] = record.item.split('/');
  return changeSummary(owner, { ...record, collection });
}

/** The bytes that are signed: the summary as DAG-CBOR. */
export function changeSummaryBytes(summary: ChangeSummary): Uint8Array {
  return encode(summary as unknown as Parameters<typeof encode>[0]);
}

/** Signs with a layer key. An `@atproto/crypto` keypair, P-256 or K-256, is one. */
export interface ChangeSigner {
  /** The `did:key` of the public key. */
  did(): string;
  /** ECDSA over the SHA-256 of the bytes, compact, with a low S. */
  sign(bytes: Uint8Array): Promise<Uint8Array>;
}

/** The `sig` of a change request. */
export async function signChange(
  summary: ChangeSummary,
  signer: ChangeSigner,
): Promise<{ key: string; value: string }> {
  const signature = await signer.sign(changeSummaryBytes(summary));
  return { key: signer.did(), value: toBase64(signature, 'base64url') };
}

/**
 * Whether `sig` is the signature of its own key over the summary. It does not say
 * that the key is the author's: check that with `findDeclaredKey` in the
 * author's declaration.
 */
export async function verifyChange(
  summary: ChangeSummary,
  sig: { key: string; value: string },
): Promise<boolean> {
  try {
    const signature = fromBase64(sig.value, 'base64url');
    // Only the one way of writing the bytes, without padding.
    if (toBase64(signature, 'base64url') !== sig.value) return false;
    return await verifySignature(sig.key, changeSummaryBytes(summary), signature);
  } catch {
    return false;
  }
}
