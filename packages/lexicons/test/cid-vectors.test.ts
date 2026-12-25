// Computes each vector a second time with an encoder of its own, so that the
// vectors do not merely repeat the libraries that wrote them.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { recordCid } from '@driftwell/lexicons';
import { describe, expect, it } from 'vitest';

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz234567';

/** Multibase base32 without padding, with its prefix `b`. */
function toBase32(bytes: Buffer): string {
  const bits = [...bytes].map((byte) => byte.toString(2).padStart(8, '0')).join('');
  const groups = bits.match(/.{1,5}/g) ?? [];
  return `b${groups.map((group) => ALPHABET[parseInt(group.padEnd(5, '0'), 2)]).join('')}`;
}

function fromBase32(text: string): Buffer {
  const bits = [...text.slice(1)]
    .map((character) => ALPHABET.indexOf(character).toString(2).padStart(5, '0'))
    .join('');
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)));
}

/** The first bytes of a CBOR item: its major type and its number, in the shortest form. */
function head(major: number, value: number): Buffer {
  if (value < 24) return Buffer.from([(major << 5) | value]);
  const size = value < 2 ** 8 ? 1 : value < 2 ** 16 ? 2 : value < 2 ** 32 ? 4 : 8;
  const all = Buffer.alloc(8);
  all.writeBigUInt64BE(BigInt(value));
  return Buffer.concat([
    Buffer.from([(major << 5) | (24 + Math.log2(size))]),
    all.subarray(8 - size),
  ]);
}

const bytes = (value: Buffer): Buffer => Buffer.concat([head(2, value.length), value]);

/** DAG-CBOR of a record in its JSON form. */
function encode(value: unknown): Buffer {
  if (value === null) return Buffer.from([0xf6]);
  if (typeof value === 'boolean') return Buffer.from([value ? 0xf5 : 0xf4]);
  if (typeof value === 'number') return value < 0 ? head(1, -1 - value) : head(0, value);
  if (typeof value === 'string') {
    const utf8 = Buffer.from(value);
    return Buffer.concat([head(3, utf8.length), utf8]);
  }
  if (Array.isArray(value)) return Buffer.concat([head(4, value.length), ...value.map(encode)]);
  const fields = value as Record<string, unknown>;
  // A link is tag 42 on the bytes of the CID, after one zero byte.
  if (typeof fields.$link === 'string') {
    const cid = Buffer.concat([Buffer.from([0]), fromBase32(fields.$link)]);
    return Buffer.concat([Buffer.from([0xd8, 42]), bytes(cid)]);
  }
  if (typeof fields.$bytes === 'string') return bytes(Buffer.from(fields.$bytes, 'base64'));
  // Keys by the length of their UTF-8 bytes, then by those bytes.
  const keys = Object.keys(fields)
    .map((key) => Buffer.from(key))
    .sort((a, b) => a.length - b.length || Buffer.compare(a, b));
  return Buffer.concat([
    head(5, keys.length),
    ...keys.flatMap((key) => [encode(key.toString()), encode(fields[key.toString()])]),
  ]);
}

/** CIDv1 (1), codec DAG-CBOR (0x71), SHA-256 (0x12) of 32 bytes. */
const cidOf = (record: unknown): string =>
  toBase32(
    Buffer.concat([
      Buffer.from([1, 0x71, 0x12, 32]),
      createHash('sha256').update(encode(record)).digest(),
    ]),
  );

interface Case {
  name: string;
  record: unknown;
  cid?: string;
  refused?: boolean;
}

const { cases } = JSON.parse(
  readFileSync(join(import.meta.dirname, '../vectors/cid/cases.json'), 'utf8'),
) as { cases: Case[] };
const computed = cases.filter((one) => !one.refused);
const refused = cases.filter((one) => one.refused);

describe('CID vectors', () => {
  it.each(computed)('$name', async ({ record, cid }) => {
    expect(cidOf(record)).toBe(cid);
    expect(await recordCid(record)).toBe(cid);
  });

  it.each(refused)('refuses: $name', async ({ record, cid }) => {
    expect(cid).toBeUndefined();
    await expect(recordCid(record)).rejects.toThrow();
  });

  // Written here, so that a change of the generator cannot change them unseen.
  it.each([
    [{}, 'bafyreigbtj4x7ip5legnfznufuopl4sg4knzc2cof6duas4b3q2fy6swua'],
    [
      { $type: 'net.sample.note', text: 'Hello', createdAt: '2026-12-25T10:00:00Z' },
      'bafyreihja5ns7k2hc6n2d5dc5gbvbd2hpnzo5eaqghpdjqwsskmrlk37ha',
    ],
  ])('keeps the CID of %j', async (record, cid) => {
    expect(await recordCid(record)).toBe(cid);
  });
});
