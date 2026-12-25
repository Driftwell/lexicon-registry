import { P256Keypair, Secp256k1Keypair } from '@atproto/crypto';
import { jsonToLex } from '@atproto/lex';
import { describe, expect, it } from 'vitest';
import { recordBytes } from '../src/data-model.js';
import { checkSignedCopy, signCopy, verifySignedCopy } from '../src/signed-copy.js';

const uri = 'entity://did:plc:ana/net.sample.message/3lab7x';
const record = {
  $type: 'net.sample.message',
  text: 'It is booked.',
  link: { $link: 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4' },
  data: { $bytes: 'aGVsbG8' },
};
const facts = { owner: 'did:plc:ana', recipient: 'did:plc:ben', uri, record };
const deliveredAt = new Date('2026-12-23T10:06:00.000Z');

const declarationOf = (key: string, extra: object = {}) => ({
  $type: 'org.example.layer.declaration',
  keys: [{ key, validFrom: '2026-12-23T10:00:00Z', ...extra }],
  createdAt: '2026-12-23T10:00:00Z',
});

describe.each([
  ['P-256', P256Keypair],
  ['K-256', Secp256k1Keypair],
] as const)('signCopy with a %s key', (_curve, Keypair) => {
  it('signs a copy that verifies, also with a declaration without service', async () => {
    const keypair = await Keypair.create();
    const copy = await signCopy({ ...facts, deliveredAt }, keypair);
    expect(copy.deliveredAt).toBe('2026-12-23T10:06:00.000Z');
    expect(await checkSignedCopy(copy)).toEqual({ valid: true });
    expect(await verifySignedCopy(copy, declarationOf(keypair.did()))).toEqual({ valid: true });
    // With decoded links and bytes, as a client library gives them.
    const decoded = { ...copy, record: jsonToLex(record) };
    expect(await verifySignedCopy(decoded, declarationOf(keypair.did()))).toEqual({ valid: true });
    expect(recordBytes(decoded)).toEqual(recordBytes(copy));
  });
});

describe('the checks of a signed copy', () => {
  it('give every reason', async () => {
    const keypair = await P256Keypair.create();
    const copy = await signCopy({ ...facts, deliveredAt }, keypair);
    const declared = declarationOf(keypair.did());
    const cases = [
      [{ ...copy, deliveredAt: 'today' }, declared, 'malformed'],
      [{ ...copy, extra: 1.5 }, declared, 'malformed'],
      [{ ...copy, record: { $link: record.link.$link } }, declared, 'malformed'],
      [{ ...copy, owner: 'did:plc:cyn' }, declared, 'owner'],
      [{ ...copy, record: { ...record, text: 'Cancelled.' } }, declared, 'cid'],
      [copy, undefined, 'declaration'],
      [copy, declarationOf('did:key:zOther'), 'unknown-key'],
      [copy, declarationOf(keypair.did(), { validUntil: copy.deliveredAt }), 'key-not-valid'],
      [{ ...copy, recipient: 'did:plc:cyn' }, declared, 'signature'],
    ] as const;
    for (const [value, declaration, reason] of cases) {
      expect(await verifySignedCopy(value, declaration), reason).toEqual({ valid: false, reason });
    }
  });

  it('refuse to sign what is not an item of the owner', async () => {
    const keypair = await P256Keypair.create();
    await expect(signCopy({ ...facts, owner: 'did:plc:cyn' }, keypair)).rejects.toThrow(TypeError);
    await expect(signCopy({ ...facts, record: { n: 1.5 } }, keypair)).rejects.toThrow(TypeError);
    await expect(signCopy({ ...facts, recipient: 'ben' }, keypair)).rejects.toThrow(TypeError);
  });
});
