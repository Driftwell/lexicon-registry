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
export declare function readRepoProof(car: Uint8Array, did: string, collection: string, rkey: string): Promise<{
    recordCid: string;
    signedBy: (key: string) => Promise<boolean>;
}>;
/**
 * The account keys of a `did:plc` operation log, as the `/log` of the directory
 * gives it: the present `#atproto` key, if there is one, and every key that an
 * operation of the log named.
 *
 * @throws If the log does not lead from the DID to its last operation.
 */
export declare function readPlcLog(did: string, operations: readonly unknown[]): Promise<{
    current: string | undefined;
    all: string[];
}>;
