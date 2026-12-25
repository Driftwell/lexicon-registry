// The offline check of a copy bundle (`layer.defs#copyBundle`). The rules, and
// what stays unproven, are in docs/signed-copies.md. No network calls.
import { jsonToLex } from '@atproto/lex';
import { readPlcLog, readRepoProof } from './evidence.js';
import * as declaration from './generated/org/example/layer/declaration.defs.js';
import * as defs from './generated/org/example/layer/defs.defs.js';
import { signingKey } from './jwt.js';
import { recordCid } from './record-cid.js';
import { verifySignedCopy } from './signed-copy.js';
/** The account key that signed the commit, by the identity data. */
async function accountKey(owner, identity, signedBy) {
    if (owner.startsWith('did:plc:')) {
        const operations = identity?.operations;
        if (operations === undefined)
            return 'not-checked';
        let keys;
        try {
            keys = await readPlcLog(owner, operations);
        }
        catch {
            return 'identity';
        }
        if (keys.current !== undefined && (await signedBy(keys.current)))
            return 'current';
        for (const key of keys.all) {
            if (await signedBy(key))
                return 'earlier';
        }
        return 'account-signature';
    }
    if (identity?.document === undefined)
        return 'not-checked';
    const key = signingKey(identity.document, owner);
    if (key === undefined)
        return 'identity';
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
export async function verifyCopyBundle(bundle) {
    const fail = (reason) => ({ status: 'invalid', reason });
    let proof;
    try {
        const value = jsonToLex(bundle, { strict: true });
        const parsed = defs.copyBundle.$safeParse(value);
        if (!parsed.success)
            return fail('malformed');
        proof = parsed.value.declaration.proof;
    }
    catch {
        return fail('malformed');
    }
    const { copy, declaration: declared, identity } = bundle;
    const check = await verifySignedCopy(copy, declared.record);
    if (!check.valid)
        return fail(check.reason);
    let repository;
    try {
        repository = await readRepoProof(proof, copy.owner, declaration.$type, 'self');
        if ((await recordCid(declared.record)) !== repository.recordCid)
            return fail('proof');
    }
    catch {
        return fail('proof');
    }
    const key = await accountKey(copy.owner, identity, repository.signedBy);
    if (key === 'identity' || key === 'account-signature')
        return fail(key);
    return key === 'not-checked'
        ? { status: 'account-not-checked', accountKey: key }
        : { status: 'verified', accountKey: key };
}
