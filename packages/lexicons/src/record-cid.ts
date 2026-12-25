// The CID of a record, which names one version of it: CIDv1 of codec DAG-CBOR
// over the SHA-256 of the record as DAG-CBOR under the AT Protocol data model.
// The rules are in docs/entity-uri.md.
import { cidForLex } from '@atproto/lex-cbor';
import { toLexObject } from './data-model.js';

/**
 * The CID of a record, as text. The record is in its JSON form, or holds decoded
 * links (CIDs) and bytes (`Uint8Array`). No network calls.
 *
 * @throws {TypeError} If the record holds a value outside the data model.
 */
export async function recordCid(record: unknown): Promise<string> {
  return (await cidForLex(toLexObject(record))).toString();
}
