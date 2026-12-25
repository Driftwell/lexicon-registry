// A second, independent implementation of the signed-copy checks of docs/signed-copies.md.
// It deliberately shares no code with the types package.
//
// Usage: node scripts/verify-signed-copy.mjs [cases.json]

import { Buffer } from 'node:buffer';
import { createHash, createPublicKey, verify } from 'node:crypto';
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import * as dagCbor from '@ipld/dag-cbor';
import { base58btc } from 'multiformats/bases/base58';
import { CID } from 'multiformats/cid';
import { create as createDigest } from 'multiformats/hashes/digest';

/** @typedef {Record<string, unknown>} JsonObject */
/** @typedef {{ valid: true } | { valid: false, reason: string }} Result */
/** @typedef {{ seconds: number, fraction: string }} Instant */
/** @typedef {{ name: string, copy: unknown, declaration: unknown, bytes?: string, expected: Result }} Case */

const SHA_256 = 0x12;

// Each curve: the multicodec prefix of its did:key, the DER header of a
// SubjectPublicKeyInfo holding a compressed point, and the order of the curve.
const CURVES = [
  {
    prefix: [0x80, 0x24],
    spki: '3039301306072a8648ce3d020106082a8648ce3d030107032200',
    order: 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n,
  },
  {
    prefix: [0xe7, 0x01],
    spki: '3036301006072a8648ce3d020106052b8104000a032200',
    order: 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n,
  },
];

/**
 * @param {unknown} value
 * @returns {value is JsonObject}
 */
function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * @param {unknown} value
 * @returns {value is string}
 */
function isDid(value) {
  return (
    typeof value === 'string' &&
    value.length <= 2048 &&
    /^did:[a-z]+:[A-Za-z0-9._:%-]*[A-Za-z0-9._-]$/.test(value)
  );
}

/**
 * An AT Protocol datetime as a point in time that keeps every fraction digit,
 * or undefined when the value is not one.
 *
 * @param {unknown} value
 * @returns {Instant | undefined}
 */
function parseDatetime(value) {
  if (typeof value !== 'string' || value.length > 64) return undefined;
  const match =
    /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.(\d+))?(?:Z|([+-])(\d\d):(\d\d))$/.exec(value);
  if (!match || value.endsWith('-00:00')) return undefined;
  const [year = 0, month = 0, day = 0, hour = 0, minute = 0, second = 0] = match
    .slice(1, 7)
    .map(Number);
  const offsetHour = Number(match[9] ?? 0);
  const offsetMinute = Number(match[10] ?? 0);
  if (hour > 23 || minute > 59 || second > 59 || offsetHour > 23 || offsetMinute > 59) {
    return undefined;
  }
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return undefined;
  date.setUTCHours(hour, minute, second);
  const offset = (match[8] === '-' ? -1 : 1) * (offsetHour * 3600 + offsetMinute * 60);
  return {
    seconds: date.getTime() / 1000 - offset,
    fraction: (match[7] ?? '').replace(/0+$/, ''),
  };
}

/**
 * @param {Instant} a
 * @param {Instant} b
 */
function isBefore(a, b) {
  // Without trailing zeros, fractions order correctly as text.
  return a.seconds === b.seconds ? a.fraction < b.fraction : a.seconds < b.seconds;
}

/**
 * Converts a JSON value of the AT Protocol data model to what DAG-CBOR encodes.
 * Maps become `Map`, so that no key of the data is mistaken for a CID object.
 * Throws on a value outside the data model.
 *
 * @param {unknown} value
 * @returns {unknown}
 */
function toIpld(value) {
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value)) throw new Error('not a safe integer');
    return value + 0; // -0 is 0
  }
  if (typeof value === 'string') {
    if (/\p{Surrogate}/u.test(value)) throw new Error('lone surrogate');
    return value;
  }
  if (Array.isArray(value)) return value.map(toIpld);
  if (!isObject(value)) throw new Error('not a JSON value');

  const keys = Object.keys(value);
  if (keys.includes('$link')) {
    const link = value['$link'];
    if (keys.length !== 1 || typeof link !== 'string') throw new Error('bad $link');
    return CID.parse(link);
  }
  if (keys.includes('$bytes')) {
    const text = value['$bytes'];
    if (keys.length !== 1 || typeof text !== 'string') throw new Error('bad $bytes');
    const bare = text.replace(/={1,2}$/, '');
    if (
      !/^[A-Za-z0-9+/]*$/.test(bare) ||
      bare.length % 4 === 1 ||
      (bare !== text && text.length % 4 !== 0)
    ) {
      throw new Error('bad base64');
    }
    return new Uint8Array(Buffer.from(bare, 'base64'));
  }
  if (keys.includes('$type')) {
    const type = value['$type'];
    if (typeof type !== 'string' || type === '') throw new Error('bad $type');
    if (type === 'blob') {
      const { ref, mimeType, size } = value;
      if (
        keys.length !== 4 ||
        !isObject(ref) ||
        !('$link' in ref) ||
        typeof mimeType !== 'string' ||
        mimeType === '' ||
        typeof size !== 'number' ||
        !Number.isSafeInteger(size) ||
        size < 0
      ) {
        throw new Error('bad blob');
      }
    }
  }
  return new Map(
    keys.map((key) => {
      if (key === '__proto__') throw new Error('key __proto__');
      toIpld(key);
      return [key, toIpld(value[key])];
    }),
  );
}

/**
 * The signed bytes of a copy: every member except `sig`, as DAG-CBOR.
 *
 * @param {JsonObject} copy
 * @returns {Uint8Array | undefined} undefined when the copy has no bytes
 */
function signedBytes(copy) {
  try {
    const members = Object.entries(copy).filter(([key]) => key !== 'sig');
    return dagCbor.encode(toIpld(Object.fromEntries(members)));
  } catch {
    return undefined;
  }
}

/** @param {unknown} value */
function isCidText(value) {
  if (typeof value !== 'string') return false;
  try {
    CID.parse(value);
    return true;
  } catch {
    return false;
  }
}

/** @param {unknown} record */
function cidOfRecord(record) {
  const digest = createHash('sha256')
    .update(dagCbor.encode(toIpld(record)))
    .digest();
  return CID.createV1(dagCbor.code, createDigest(SHA_256, digest)).toString();
}

/**
 * Whether `uri` is `entity://<DID>/<type>/<key>`, with the type an NSID and the
 * key a record key. Returns the DID.
 *
 * @param {string} uri
 * @returns {string | undefined}
 */
function entityDid(uri) {
  const match = /^entity:\/\/([^/?#]+)\/([^/?#]+)\/([A-Za-z0-9._~:-]{1,512})$/.exec(uri);
  if (!match) return undefined;
  const [, did, type = '', key] = match;
  const nsid =
    /^[a-zA-Z]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+\.[a-zA-Z][a-zA-Z0-9]{0,62}$/;
  if (!isDid(did) || type.length > 317 || !nsid.test(type) || key === '.' || key === '..') {
    return undefined;
  }
  return did;
}

/**
 * The entries of `keys`, or undefined when the declaration does not match.
 *
 * @param {unknown} declaration
 * @returns {{ key: string, from: Instant, until: Instant | undefined }[] | undefined}
 */
function declaredKeys(declaration) {
  if (!isObject(declaration) || declaration['$type'] !== 'org.example.layer.declaration') {
    return undefined;
  }
  if (!parseDatetime(declaration['createdAt'])) return undefined;
  const keys = declaration['keys'];
  if (!Array.isArray(keys) || keys.length === 0) return undefined;
  const entries = [];
  for (const entry of /** @type {unknown[]} */ (keys)) {
    if (!isObject(entry)) return undefined;
    const key = entry['key'];
    const from = parseDatetime(entry['validFrom']);
    const ended = entry['validUntil'] !== undefined;
    const until = ended ? parseDatetime(entry['validUntil']) : undefined;
    if (!isDid(key) || !from || (ended && !until)) return undefined;
    entries.push({ key, from, until });
  }
  return entries;
}

/**
 * @param {string} didKey
 * @param {string} value the signature as written in the copy
 * @param {Uint8Array} bytes
 */
function isSignature(didKey, value, bytes) {
  const signature = Buffer.from(value, 'base64url');
  // Re-encoding refuses padding, other alphabets and unused bits that are set.
  if (signature.length !== 64 || signature.toString('base64url') !== value) return false;
  if (!didKey.startsWith('did:key:z')) return false;
  try {
    const raw = base58btc.decode(didKey.slice('did:key:'.length));
    const curve = CURVES.find(({ prefix }) => prefix.every((byte, i) => raw[i] === byte));
    if (!curve || raw.length !== 35 || (raw[2] !== 2 && raw[2] !== 3)) return false;
    const s = BigInt(`0x${signature.subarray(32).toString('hex')}`);
    if (s > curve.order / 2n) return false;
    const publicKey = createPublicKey({
      key: Buffer.concat([Buffer.from(curve.spki, 'hex'), raw.subarray(2)]),
      format: 'der',
      type: 'spki',
    });
    return verify('sha256', bytes, { key: publicKey, dsaEncoding: 'ieee-p1363' }, signature);
  } catch {
    return false;
  }
}

/**
 * @param {string} reason
 * @returns {Result}
 */
function refused(reason) {
  return { valid: false, reason };
}

/**
 * The checks of "Checking a copy", in the order of the document.
 *
 * @param {unknown} copy
 * @param {unknown} declaration
 * @returns {Result}
 */
function checkCopy(copy, declaration) {
  if (!isObject(copy)) return refused('malformed');
  const { owner, recipient, uri, cid, record, sig } = copy;
  const deliveredAt = parseDatetime(copy['deliveredAt']);
  if (
    !isDid(owner) ||
    !isDid(recipient) ||
    typeof uri !== 'string' ||
    typeof cid !== 'string' ||
    !isCidText(cid) ||
    !isObject(record) ||
    '$link' in record ||
    '$bytes' in record ||
    !deliveredAt ||
    !isObject(sig)
  ) {
    return refused('malformed');
  }
  const { key, value } = sig;
  if (!isDid(key) || typeof value !== 'string') return refused('malformed');
  const bytes = signedBytes(copy);
  try {
    toIpld(sig);
  } catch {
    return refused('malformed');
  }
  if (!bytes) return refused('malformed');

  if (entityDid(uri) !== owner) return refused('owner');
  if (cidOfRecord(record) !== cid) return refused('cid');

  const entries = declaredKeys(declaration);
  if (!entries) return refused('declaration');
  const ofKey = entries.filter((entry) => entry.key === key);
  if (ofKey.length === 0) return refused('unknown-key');
  const covered = ofKey.some(
    ({ from, until }) => !isBefore(deliveredAt, from) && (!until || isBefore(deliveredAt, until)),
  );
  if (!covered) return refused('key-not-valid');
  return isSignature(key, value, bytes) ? { valid: true } : refused('signature');
}

/** @param {Result} result */
function describe(result) {
  return result.valid ? 'valid' : result.reason;
}

const path =
  process.argv[2] ??
  fileURLToPath(new URL('../packages/lexicons/vectors/signed-copy/cases.json', import.meta.url));
const { cases } = /** @type {{ cases: Case[] }} */ (JSON.parse(readFileSync(path, 'utf8')));

const mismatches = [];
let compared = 0;
for (const { name, copy, declaration, bytes, expected } of cases) {
  const problems = [];
  const result = checkCopy(copy, declaration);
  if (describe(result) !== describe(expected) || result.valid !== expected.valid) {
    problems.push(`expected ${describe(expected)}, got ${describe(result)}`);
  }
  if (bytes !== undefined) {
    compared += 1;
    const own = isObject(copy) ? signedBytes(copy) : undefined;
    if (!own || Buffer.from(own).toString('base64url') !== bytes) {
      problems.push('signed bytes differ');
    }
  }
  if (problems.length > 0) mismatches.push(`${name}: ${problems.join('; ')}`);
}

if (cases.length === 0 || mismatches.length > 0) {
  console.error(`${mismatches.length} of ${cases.length} cases do not match:`);
  for (const mismatch of mismatches) console.error(`  ${mismatch}`);
  process.exitCode = 1;
} else {
  console.log(`${cases.length} signed-copy cases match, ${compared} with identical signed bytes.`);
}
