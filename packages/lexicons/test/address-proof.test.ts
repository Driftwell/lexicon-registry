import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { P256Keypair } from '@atproto/crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  checkAddressProof,
  isProofAddress,
  readAddressProof,
  signAddressProof,
} from '../src/address-proof.js';
import * as addressProof from '../src/generated/org/example/content/addressProof.defs.js';
import * as publication from '../src/generated/site/standard/publication.defs.js';

const uri = 'at://did:plc:ana/site.standard.publication/3lab2c';
const fields = {
  address: 'https://blog.example/ana',
  state: 'active',
  issuedAt: '2026-12-23T10:00:00Z',
  signedAt: '2026-12-23T10:00:00Z',
} as const;

let key: P256Keypair;
let proof: Awaited<ReturnType<typeof signAddressProof>>;
beforeAll(async () => {
  key = await P256Keypair.create();
  proof = await signAddressProof(fields, uri, key);
});

const record = (value: unknown = proof) => ({
  $type: 'site.standard.publication',
  url: fields.address,
  name: 'Ana',
  addressProof: value,
});
const check = (value: unknown, at = uri) =>
  checkAddressProof({ publication: value, uri: at, acceptedKeys: [key.did()] });

describe('signing an address proof', () => {
  it('gives a valid object, without publication, in a valid publication', () => {
    expect(addressProof.main.safeValidate(proof).success).toBe(true);
    expect(proof).not.toHaveProperty('publication');
    expect(publication.main.safeValidate(record()).success).toBe(true);
    expect(proof.sig.value).toMatch(/^[A-Za-z0-9_-]{86}$/);
  });

  it('is accepted by the check', async () => {
    expect(await check(record())).toEqual({ valid: true, serve: true, reserve: true, ...fields });
  });

  it.each([
    'https://blog.example/ana/',
    'http://blog.example/ana',
    'https://Blog.example/ana',
    'https://blog.example/ana?x=1',
    'https://blog.example/ana?',
    'https://blog.example/ana#top',
    'https://ana@blog.example/ana',
    'https://blog.example:443/ana',
    'https://blog.example/a/../ana',
  ])('refuses the address %s', async (address) => {
    expect(isProofAddress(address)).toBe(false);
    await expect(signAddressProof({ ...fields, address }, uri, key)).rejects.toThrow(TypeError);
  });

  it.each(['https://blog.example', 'https://blog.example:8443/ana'])('takes %s', (address) => {
    expect(isProofAddress(address)).toBe(true);
  });

  it.each([
    'at://ana.example.com/site.standard.publication/3lab2c',
    'at://did:plc:ana',
    'https://blog.example/ana',
  ])('refuses the record address %s', async (at) => {
    await expect(signAddressProof(fields, at, key)).rejects.toThrow(TypeError);
  });

  it('refuses a date that is not one', async () => {
    const bad = { ...fields, signedAt: 'today' };
    await expect(signAddressProof(bad, uri, key)).rejects.toThrow(TypeError);
  });
});

describe('reading an address proof', () => {
  it('returns the property with our $type', () => {
    expect(readAddressProof(record())).toBe(proof);
  });

  it.each([
    ['without $type', { ...proof, $type: undefined }],
    ['with another $type', { ...proof, $type: 'net.sample.proof' }],
    ['that is not an object', 'proof'],
  ])('does not read a property %s as ours', async (_case, value) => {
    expect(readAddressProof(record(value ?? null))).toBeUndefined();
    expect(await check(record(value ?? null))).toEqual({ valid: false, reason: 'no-proof' });
  });
});

describe('checking an address proof', () => {
  it.each([
    ['a stored publication field', () => ({ ...proof, publication: uri }), 'invalid-proof'],
    ['a missing field', () => ({ ...proof, issuedAt: undefined }), 'invalid-proof'],
    ['a float in an added field', () => ({ ...proof, weight: 1.5 }), 'invalid-proof'],
    ['an added field', () => ({ ...proof, note: 'x' }), 'bad-signature'],
    [
      'a padded signature',
      () => ({ ...proof, sig: { ...proof.sig, value: `${proof.sig.value}==` } }),
      'bad-signature',
    ],
    [
      'a key that is not one',
      () => ({ ...proof, sig: { ...proof.sig, key: 'did:key:zzz' } }),
      'unknown-key',
    ],
  ])('fails with %s', async (_case, change, reason) => {
    expect(await check(record(change()))).toEqual({ valid: false, reason });
  });

  it('fails with an address that is not in normal form', async () => {
    const value = record({ ...proof, address: `${fields.address}/` });
    expect(await check(value)).toEqual({ valid: false, reason: 'invalid-address' });
  });

  it.each(['https://blog.example/ben', undefined])('fails when the url is %s', async (url) => {
    expect(await check({ ...record(), url })).toEqual({ valid: false, reason: 'url-mismatch' });
  });

  it('fails when the record address is not one', async () => {
    const result = await check(record(), 'at://ana.example.com/site.standard.publication/1');
    expect(result).toEqual({ valid: false, reason: 'invalid-record-uri' });
  });

  it('fails for an accepted key that cannot be read', async () => {
    const sig = { ...proof.sig, key: 'did:key:zzz' };
    const result = await checkAddressProof({
      publication: record({ ...proof, sig }),
      uri,
      acceptedKeys: [sig.key],
    });
    expect(result).toEqual({ valid: false, reason: 'bad-signature' });
  });
});

describe('the address proof vectors', () => {
  const path = join(import.meta.dirname, '../vectors/address-proof/cases.json');
  const { acceptedKeys, cases } = JSON.parse(readFileSync(path, 'utf8')) as {
    acceptedKeys: string[];
    cases: { name: string; uri: string; publication: unknown; expected: object }[];
  };

  it.each(cases)('$name', async ({ uri, publication, expected }) => {
    expect(await checkAddressProof({ publication, uri, acceptedKeys })).toEqual(expected);
  });
});
