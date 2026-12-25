// Reading the evidence of a copy bundle: a repository proof and a `did:plc`
// operation log. Internal: not exported by the package. No network calls.
import {
  def,
  formatDataKey,
  MemoryBlockstore,
  MST,
  readCarWithRoot,
  verifyCommitSig,
} from '@atproto/repo';
import { normalizeOp, validateOperationLog } from '@did-plc/lib';

/**
 * What a repository proof, the CAR file of `com.atproto.sync.getRecord`, holds
 * at one path of the repository of `did`.
 *
 * `recordCid` is the CID at that path, whose block is in the file too.
 * `signedBy` says whether the account key of a `did:key` signed the commit.
 *
 * @throws If the file is not a proof of this repository and path, a block does
 *   not match its CID or a block that is needed is missing.
 */
export async function readRepoProof(
  car: Uint8Array,
  did: string,
  collection: string,
  rkey: string,
): Promise<{ recordCid: string; signedBy: (key: string) => Promise<boolean> }> {
  // Refuses a block that does not match its CID.
  const { root, blocks } = await readCarWithRoot(car);
  const storage = new MemoryBlockstore(blocks);
  const commit = await storage.readObj(root, def.commit);
  if (commit.did !== did) throw new Error('the proof is of another repository');
  const found = await MST.load(storage, commit.data).get(formatDataKey(collection, rkey));
  if (found === null || !blocks.has(found)) throw new Error('the proof does not hold the record');
  return {
    recordCid: found.toString(),
    signedBy: async (key) => {
      try {
        return await verifyCommitSig(commit, key);
      } catch {
        return false;
      }
    },
  };
}

/**
 * The account keys of a `did:plc` operation log, as the `/log` of the directory
 * gives it: the present `#atproto` key, if there is one, and every key that an
 * operation of the log named.
 *
 * @throws If the log does not lead from the DID to its last operation.
 */
export async function readPlcLog(
  did: string,
  operations: readonly unknown[],
): Promise<{ current: string | undefined; all: string[] }> {
  type Operation = Parameters<typeof validateOperationLog>[1][number];
  const log = operations as Operation[];
  // Checks the form of each operation, the DID, the chain and each signature.
  const data = await validateOperationLog(did, log);
  const all = log.flatMap((operation) => {
    if (operation.type === 'plc_tombstone') return [];
    const key = normalizeOp(operation).verificationMethods['atproto'];
    return key === undefined ? [] : [key];
  });
  return { current: data?.verificationMethods['atproto'], all: [...new Set(all)] };
}
