// The CID of a record, which names one version of it: CIDv1 of codec DAG-CBOR
// over the SHA-256 of the record as DAG-CBOR under the AT Protocol data model.
// The rules are in docs/entity-uri.md. The libraries would alter some values
// without an error, so those are refused here first.
import { ifCid, jsonToLex, toBase64, type JsonValue } from '@atproto/lex';
import { cidForLex } from '@atproto/lex-cbor';

/** No record of the data model nests deeper; this also ends a cycle. */
const DEPTH_LIMIT = 257;

const refuse = (why: string): never => {
  throw new TypeError(`no CID: ${why}`);
};

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== 'object' || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

const text = (value: string): string =>
  value.isWellFormed() ? value : refuse('text holds half of a surrogate pair');

/**
 * The value in its JSON form, so that decoded links and bytes are read in the
 * same way as `$link` and `$bytes`. Numbers are checked by `jsonToLex`.
 */
function toJson(value: unknown, depth: number): JsonValue {
  if (value === null || typeof value === 'boolean' || typeof value === 'number') return value;
  if (typeof value === 'string') return text(value);
  if (value instanceof Uint8Array) return { $bytes: toBase64(value) };
  const cid = ifCid(value);
  if (cid) return { $link: cid.toString() };
  if (depth > DEPTH_LIMIT) return refuse('the record is nested too deeply');
  // `Array.from` also visits the holes of an array.
  if (Array.isArray(value)) return Array.from(value, (item) => toJson(item, depth + 1));
  if (!isPlainObject(value)) return refuse('a value that JSON cannot hold');
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, item]) => {
      if (key === '__proto__') return refuse('a "__proto__" key');
      // Left out, as `JSON.stringify` does.
      return item === undefined ? [] : [[text(key), toJson(item, depth + 1)]];
    }),
  );
}

/**
 * The CID of a record, as text. The record is in its JSON form, or holds decoded
 * links (CIDs) and bytes (`Uint8Array`). No network calls.
 *
 * @throws {TypeError} If the record holds a value outside the data model.
 */
export async function recordCid(record: unknown): Promise<string> {
  const value: unknown = jsonToLex(toJson(record, 0), { strict: true });
  if (!isPlainObject(value)) return refuse('a record is an object');
  return (await cidForLex(value as Parameters<typeof cidForLex>[0])).toString();
}
