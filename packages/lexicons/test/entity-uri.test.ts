import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  formatEntityUri,
  InvalidEntityUriError,
  isEntityUri,
  isItemUri,
  parseEntityUri,
} from '@driftwell/lexicons';
import { describe, expect, it } from 'vitest';

interface Case {
  name: string;
  uri: string;
  valid: boolean;
  did?: string;
  type?: string;
  key?: string;
}

const vectors = (file: string): Case[] =>
  JSON.parse(readFileSync(join(import.meta.dirname, '../vectors/entity-uri', file), 'utf8')).cases;

describe('entity address vectors', () => {
  it.each(vectors('cases.json'))('$name', ({ uri, valid, did, type, key }) => {
    expect(isEntityUri(uri)).toBe(valid);
    if (valid) {
      expect(parseEntityUri(uri)).toEqual({ did, type, key });
      expect(formatEntityUri(parseEntityUri(uri))).toBe(uri);
    } else {
      expect(() => parseEntityUri(uri)).toThrow(InvalidEntityUriError);
    }
  });
});

describe('item reference address vectors', () => {
  it.each(vectors('item-uri.json'))('$name', ({ uri, valid }) => {
    expect(isItemUri(uri)).toBe(valid);
  });
});

describe('entity addresses', () => {
  const parts = { did: 'did:plc:ana', type: 'net.sample.note', key: '3lab2c' };

  it.each([undefined, null, 1, {}, ['entity://did:plc:ana/net.sample.note/3lab2c']])(
    'are text, not %j',
    (value) => {
      expect(isEntityUri(value)).toBe(false);
      expect(isItemUri(value)).toBe(false);
      expect(() => parseEntityUri(value as string)).toThrow(InvalidEntityUriError);
    },
  );

  it('differ by the case of a key', () => {
    const lower = formatEntityUri(parts);
    const upper = formatEntityUri({ ...parts, key: '3LAB2C' });
    expect(isEntityUri(lower) && isEntityUri(upper)).toBe(true);
    expect(upper).not.toBe(lower);
  });

  it.each([
    ['a key with a slash', { key: 'a/b' }],
    ['a handle', { did: 'ana.example' }],
    ['a DID with a slash', { did: 'did:plc:ana/x' }],
    ['a type with an uppercase domain', { type: 'Net.sample.note' }],
    ['a missing key', { key: undefined }],
    ['a key that is a number', { key: 1 }],
  ])('are not formatted from %s', (_case, wrong) => {
    const given = { ...parts, ...wrong } as typeof parts;
    expect(() => formatEntityUri(given)).toThrow(InvalidEntityUriError);
  });

  it('keep their text through parsing and formatting, for generated addresses', () => {
    // A seeded generator, so that a failure can be repeated.
    let seed = 18;
    const below = (limit: number): number => {
      seed = (seed * 48271) % 2147483647;
      return seed % limit;
    };
    const some = (alphabet: string, min: number, max: number): string =>
      Array.from(
        { length: min + below(max - min + 1) },
        () => alphabet[below(alphabet.length)],
      ).join('');
    const letters = 'abcdefghijklmnopqrstuvwxyz';
    const label = () => some(letters, 1, 1) + some(`${letters}0123456789`, 0, 8);
    const many = <T>(min: number, max: number, make: () => T): T[] =>
      Array.from({ length: min + below(max - min + 1) }, make);
    const keys = `${letters}${letters.toUpperCase()}0123456789.-_:~`;

    for (let round = 0; round < 2000; round += 1) {
      const port = below(2) ? `%3A${String(1024 + below(64000))}` : '';
      const did = below(2)
        ? `did:plc:${some(`${letters}234567`, 1, 24)}`
        : `did:web:${many(1, 4, label).join('.')}${port}`;
      const name = some(letters, 1, 1) + some(`${letters}${letters.toUpperCase()}`, 0, 8);
      const type = [...many(2, 4, label), name].join('.');
      const drawn = some(keys, 1, round % 20 === 0 ? 512 : 20);
      const key = drawn === '.' || drawn === '..' ? 'k' : drawn;
      const uri = `entity://${did}/${type}/${key}`;
      expect(parseEntityUri(uri)).toEqual({ did, type, key });
      expect(formatEntityUri(parseEntityUri(uri))).toBe(uri);
    }
  });
});
