// A value under the AT Protocol data model, for its CID and its DAG-CBOR bytes.
// Internal: not exported by the package. The libraries would alter some values
// without an error, so those are refused here first.
import { ifCid, jsonToLex, toBase64, type JsonValue } from '@atproto/lex';
import { encode } from '@atproto/lex-cbor';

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

// Node also decodes the URL-safe alphabet, which other runtimes refuse.
const URL_SAFE = /[-_]/;
// The libraries also decode `AA=`, which is padded only in part.
const partlyPadded = (value: string): boolean => value.endsWith('=') && value.length % 4 !== 0;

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
      if (key === '$bytes' && typeof item === 'string' && URL_SAFE.test(item)) {
        return refuse('"$bytes" is not in the standard alphabet of base64');
      }
      if (key === '$bytes' && typeof item === 'string' && partlyPadded(item)) {
        return refuse('the padding of "$bytes" is not complete');
      }
      // Left out, as `JSON.stringify` does.
      return item === undefined ? [] : [[text(key), toJson(item, depth + 1)]];
    }),
  );
}

/**
 * The value of an object with decoded links and bytes. It is in its JSON form,
 * or holds them decoded already.
 *
 * @throws {TypeError} If it holds a value outside the data model.
 */
export function toLexObject(object: unknown): Parameters<typeof encode>[0] {
  const value: unknown = jsonToLex(toJson(object, 0), { strict: true });
  if (!isPlainObject(value)) return refuse('a record is an object');
  return value as Parameters<typeof encode>[0];
}

/**
 * The object as DAG-CBOR.
 *
 * @throws {TypeError} As `toLexObject`.
 */
export function recordBytes(object: unknown): Uint8Array {
  return encode(toLexObject(object));
}
