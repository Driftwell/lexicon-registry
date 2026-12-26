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
/** @typedef {{ name: string, copy: unknown, declaration: unknown, bytes?: string, expected: Result }} Case */

const SHA_256 = 0x12;
const RAW = 0x55;

// The limits of the data model.
const MAX_LEVELS = 257;
const MAX_ENTRIES = 131072;
const MAX_KEY_BYTES = 8192;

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
 * An AT Protocol datetime in milliseconds, or undefined when the value is not
 * one. A day that the month lacks, up to 31, counts into the next month.
 *
 * @param {unknown} value
 * @returns {number | undefined}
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
  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined;
  if (hour > 23 || minute > 59 || second > 59 || offsetHour > 23 || offsetMinute > 59) {
    return undefined;
  }
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, Number((match[7] ?? '').slice(0, 3).padEnd(3, '0')));
  const offset = (match[8] === '-' ? -1 : 1) * (offsetHour * 60 + offsetMinute);
  const time = date.getTime() - offset * 60_000;
  const utcYear = new Date(time).getUTCFullYear();
  return utcYear >= 0 && utcYear <= 9999 ? time : undefined;
}

/**
 * Converts a JSON value of the AT Protocol data model to what DAG-CBOR encodes.
 * Maps become `Map`, so that no key of the data is mistaken for a CID object.
 * Throws on a value outside the data model.
 *
 * @param {unknown} value
 * @param {number} [level] of this value, if it is an array or object
 * @returns {unknown}
 */
function toIpld(value, level = 1) {
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value)) throw new Error('not a safe integer');
    return value + 0; // -0 is 0
  }
  if (typeof value === 'string') {
    if (/\p{Surrogate}/u.test(value)) throw new Error('lone surrogate');
    return value;
  }
  if (Array.isArray(value)) {
    if (level > MAX_LEVELS) throw new Error('nested too deeply');
    if (value.length > MAX_ENTRIES) throw new Error('too many entries');
    return value.map((item) => toIpld(item, level + 1));
  }
  if (!isObject(value)) throw new Error('not a JSON value');

  const keys = Object.keys(value);
  if (keys.length > MAX_ENTRIES) throw new Error('too many entries');
  const slash = value['/'];
  if (['string', 'number', 'boolean'].includes(typeof slash) && slash === value['bytes']) {
    throw new Error('equal / and bytes');
  }
  if (keys.includes('$link')) {
    const link = value['$link'];
    if (keys.length !== 1 || typeof link !== 'string') throw new Error('bad $link');
    const cid = link.length <= 128 ? CID.parse(link) : undefined;
    if (
      cid?.version !== 1 ||
      (cid.code !== dagCbor.code && cid.code !== RAW) ||
      cid.multihash.code !== SHA_256 ||
      cid.multihash.digest.length !== 32
    ) {
      throw new Error('bad link');
    }
    return cid;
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
  // A link or bytes is not a level; a map is.
  if (level > MAX_LEVELS) throw new Error('nested too deeply');
  if (keys.includes('$type')) {
    const type = value['$type'];
    if (typeof type !== 'string' || type === '') throw new Error('bad $type');
    if (type === 'blob') {
      const { ref, mimeType, size } = value;
      if (
        keys.length !== 4 ||
        !isObject(ref) ||
        !('$link' in ref) ||
        typeof ref['$link'] !== 'string' ||
        CID.parse(ref['$link']).code !== RAW ||
        typeof mimeType !== 'string' ||
        !mimeType.includes('/') ||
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
      if (Buffer.byteLength(key) > MAX_KEY_BYTES) throw new Error('key too long');
      toIpld(key);
      return [key, toIpld(value[key], level + 1)];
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
  if (typeof value !== 'string' || value.length > 128) return false;
  try {
    return CID.parse(value).toString() === value;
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

/** @param {unknown} value */
function isUri(value) {
  return (
    typeof value === 'string' &&
    Buffer.byteLength(value) <= 3072 &&
    /^[A-Za-z][A-Za-z0-9+.-]*:(?:\/\/)?[^\s/][^\s]*$/.test(value)
  );
}

/** @param {string} did the owner of an address, in normal form */
function isOwner(did) {
  if (did.length > 2048) return false;
  if (/^did:plc:[a-z2-7]+$/.test(did)) return true;
  const web = /^did:web:([a-z0-9.-]+)(?:%3A([1-9][0-9]{0,4}))?$/.exec(did);
  if (!web) return false;
  const [, host = '', port] = web;
  const parts = host.split('.');
  return (
    host.length <= 253 &&
    parts.every((part) => /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(part)) &&
    /^[a-z]/.test(parts.at(-1) ?? '') &&
    (port === undefined || (Number(port) <= 65535 && port !== '443'))
  );
}

/** @param {string} type an NSID with its domain part in lowercase */
function isType(type) {
  const nsid =
    /^[a-zA-Z]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+\.[a-zA-Z][a-zA-Z0-9]{0,62}$/;
  const domain = type.slice(0, type.lastIndexOf('.'));
  return type.length <= 317 && nsid.test(type) && domain === domain.toLowerCase();
}

/**
 * The DID of `entity://<DID>/<type>/<key>` in normal form, or undefined.
 *
 * @param {string} uri
 * @returns {string | undefined}
 */
function entityDid(uri) {
  const match = /^entity:\/\/([^/]+)\/([^/]+)\/([A-Za-z0-9._~:-]{1,512})$/.exec(uri);
  if (!match) return undefined;
  const [, did = '', type = '', key] = match;
  return isOwner(did) && isType(type) && key !== '.' && key !== '..' ? did : undefined;
}

/**
 * The objects of the definitions may name only their own `$type`.
 *
 * @param {JsonObject} object
 * @param {string} name
 */
function hasTypeOf(object, name) {
  return object['$type'] === undefined || object['$type'] === name;
}

/**
 * The entries of `keys`, or undefined when the declaration does not match.
 *
 * @param {unknown} declaration
 * @returns {{ key: string, from: number, until: number | undefined }[] | undefined}
 */
function declaredKeys(declaration) {
  if (!isObject(declaration) || declaration['$type'] !== 'org.example.layer.declaration') {
    return undefined;
  }
  if (parseDatetime(declaration['createdAt']) === undefined) return undefined;
  const keys = declaration['keys'];
  if (!Array.isArray(keys) || keys.length === 0 || keys.length > 1000) return undefined;
  const entries = [];
  for (const entry of /** @type {unknown[]} */ (keys)) {
    if (!isObject(entry) || !hasTypeOf(entry, 'org.example.layer.declaration#key')) {
      return undefined;
    }
    const key = entry['key'];
    const from = parseDatetime(entry['validFrom']);
    const ended = entry['validUntil'] !== undefined;
    const until = ended ? parseDatetime(entry['validUntil']) : undefined;
    if (!isDid(key) || from === undefined || (ended && until === undefined)) return undefined;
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
    !isUri(uri) ||
    typeof cid !== 'string' ||
    !isCidText(cid) ||
    !isObject(record) ||
    '$link' in record ||
    '$bytes' in record ||
    deliveredAt === undefined ||
    !isObject(sig) ||
    !hasTypeOf(copy, 'org.example.layer.defs#signedCopy') ||
    !hasTypeOf(sig, 'org.example.layer.defs#signature')
  ) {
    return refused('malformed');
  }
  const { key, value } = sig;
  if (
    !isDid(key) ||
    typeof value !== 'string' ||
    /\p{Surrogate}/u.test(value) ||
    Buffer.byteLength(value) > 1024
  ) {
    return refused('malformed');
  }
  const bytes = signedBytes(copy);
  if (!bytes) return refused('malformed');

  if (entityDid(/** @type {string} */ (uri)) !== owner) return refused('owner');
  if (cidOfRecord(record) !== cid) return refused('cid');

  const entries = declaredKeys(declaration);
  if (!entries) return refused('declaration');
  const ofKey = entries.filter((entry) => entry.key === key);
  if (ofKey.length === 0) return refused('unknown-key');
  const covered = ofKey.some(
    ({ from, until }) => deliveredAt >= from && (until === undefined || deliveredAt < until),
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
