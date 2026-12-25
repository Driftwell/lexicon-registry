import { P256Keypair, Secp256k1Keypair } from '@atproto/crypto';
import { toBase64 } from '@atproto/lex';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { recordBytes } from '../src/data-model.js';
import { verifySignedCopy } from '../src/signed-copy.js';

const vectors = JSON.parse(
  readFileSync(join(import.meta.dirname, '../vectors/signed-copy/cases.json'), 'utf8'),
) as {
  keys: { did: string; privateKey: string }[];
  cases: {
    name: string;
    copy: Record<string, unknown>;
    declaration: unknown;
    bytes?: string;
    expected: unknown;
  }[];
};

describe('signed copy vectors', () => {
  it.each(vectors.cases)('$name', async ({ copy, declaration, bytes, expected }) => {
    expect(await verifySignedCopy(copy, declaration)).toEqual(expected);
    if (bytes !== undefined) {
      const rest = Object.fromEntries(Object.entries(copy).filter(([name]) => name !== 'sig'));
      expect(toBase64(recordBytes(rest), 'base64url')).toBe(bytes);
    }
  });

  it('name the private keys of their public keys', async () => {
    for (const { did, privateKey } of vectors.keys) {
      const key = Buffer.from(privateKey, 'hex');
      const made = [await P256Keypair.import(key), await Secp256k1Keypair.import(key)];
      expect(made.map((keypair) => keypair.did())).toContain(did);
    }
  });
});
