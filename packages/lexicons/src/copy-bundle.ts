// The offline check of a copy bundle (`layer.defs#copyBundle`). The rules, and
// what stays unproven, are in docs/signed-copies.md. No network calls.
import { jsonToLex, type JsonValue } from '@atproto/lex';
import { readPlcLog, readRepoProof } from './evidence.js';
import * as declaration from './generated/org/example/layer/declaration.defs.js';
import * as defs from './generated/org/example/layer/defs.defs.js';
import { signingKey } from './jwt.js';
import { recordCid } from './record-cid.js';
import { verifySignedCopy, type SignedCopyVerification } from './signed-copy.js';

export type CopyBundleFailure =
  | Extract<SignedCopyVerification, { valid: false }>['reason']
  | 'proof'
  | 'identity'
  | 'account-signature';

export type CopyBundleCheck =
  | { status: 'verified'; accountKey: 'current' | 'earlier' | 'as-seen' }
  | { status: 'account-not-checked'; accountKey: 'not-checked' }
  | { status: 'invalid'; reason: CopyBundleFailure };

/** The parts of a bundle that are read as they are. */
interface RawBundle {
  copy: { owner: string };
  declaration: { record: unknown };
  identity?: { operations?: unknown[]; document?: unknown };
}

type AccountKey = 'current' | 'earlier' | 'as-seen' | 'not-checked';

/** The account key that signed the commit, by the identity data. */
async function accountKey(
  owner: string,
  identity: RawBundle['identity'],
  signedBy: (key: string) => Promise<boolean>,
): Promise<AccountKey | 'identity' | 'account-signature'> {
  if (owner.startsWith('did:plc:')) {
    const operations = identity?.operations;
    if (operations === undefined) return 'not-checked';
    let keys;
    try {
      keys = await readPlcLog(owner, operations);
    } catch {
      return 'identity';
    }
    if (keys.current !== undefined && (await signedBy(keys.current))) return 'current';
    for (const key of keys.all) {
      if (await signedBy(key)) return 'earlier';
    }
    return 'account-signature';
  }
  if (identity?.document === undefined) return 'not-checked';
  const key = signingKey(identity.document, owner);
  if (key === undefined) return 'identity';
  return (await signedBy(key)) ? 'as-seen' : 'account-signature';
}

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
export async function verifyCopyBundle(bundle: unknown): Promise<CopyBundleCheck> {
  const fail = (reason: CopyBundleFailure): CopyBundleCheck => ({ status: 'invalid', reason });
  let proof: Uint8Array;
  try {
    const value: unknown = jsonToLex(bundle as JsonValue, { strict: true });
    const parsed = defs.copyBundle.$safeParse(value);
    if (!parsed.success) return fail('malformed');
    proof = parsed.value.declaration.proof;
  } catch {
    return fail('malformed');
  }
  const { copy, declaration: declared, identity } = bundle as RawBundle;

  const check = await verifySignedCopy(copy, declared.record);
  if (!check.valid) return fail(check.reason);

  let repository;
  try {
    repository = await readRepoProof(proof, copy.owner, declaration.$type, 'self');
    if ((await recordCid(declared.record)) !== repository.recordCid) return fail('proof');
  } catch {
    return fail('proof');
  }

  const key = await accountKey(copy.owner, identity, repository.signedBy);
  if (key === 'identity' || key === 'account-signature') return fail(key);
  return key === 'not-checked'
    ? { status: 'account-not-checked', accountKey: key }
    : { status: 'verified', accountKey: key };
}
