/**
 * The CID of a record, as text. The record is in its JSON form, or holds decoded
 * links (CIDs) and bytes (`Uint8Array`). No network calls.
 *
 * @throws {TypeError} If the record holds a value outside the data model.
 */
export declare function recordCid(record: unknown): Promise<string>;
