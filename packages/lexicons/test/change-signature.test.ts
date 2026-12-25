import { P256Keypair, Secp256k1Keypair } from '@atproto/crypto';
import { describe, expect, it } from 'vitest';
import {
  changeSummary,
  changeSummaryBytes,
  changeSummaryFromHistory,
  signChange,
  verifyChange,
  type ChangeSummary,
} from '../src/change-signature.js';
import { $type as CHANGE } from '../src/generated/org/example/layer/change.defs.js';
import { $type as TASK } from '../src/generated/org/example/task.defs.js';

const owner = 'did:plc:ana';
const item = `entity://${owner}/${TASK}/3lab2c`;
const cid = 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4';
const other = 'bafkreifjjcie6lypi6ny7amxnfftagclbuxndqonfipmb64f2km2devei4';
const requestId = '01JFTB3K5D';
const grant = { audience: 'did:plc:ben' as const, access: 'read' as const };

const updated = { requestId, operation: 'update', item, baseCid: cid, resultCid: other };
const requests = [
  { requestId, operation: 'create', collection: TASK, resultCid: cid },
  updated,
  { requestId, operation: 'delete', item, baseCid: cid },
  { requestId, operation: 'share', item, grant },
];

/** The history record that a layer keeps of a request. */
const history = (request: (typeof requests)[number], sig: { key: string; value: string }) => ({
  $type: CHANGE,
  author: 'did:plc:ben' as const,
  createdAt: '2026-12-23T10:00:00Z' as const,
  ...request,
  collection: undefined,
  item: item as `entity:${string}`,
  ...(request.operation === 'share' ? { grantUri: item } : {}),
  sig,
});

describe.each([
  ['P-256', P256Keypair],
  ['K-256', Secp256k1Keypair],
])('signatures with %s', (_, Keypair) => {
  it.each(requests)('verify for $operation, also from history', async (request) => {
    const keypair = await Keypair.create();
    const summary = changeSummary(owner, request);
    const sig = await signChange(summary, keypair);
    expect(sig.value).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(await verifyChange(summary, sig)).toBe(true);

    const record = history(request, sig) as Parameters<typeof changeSummaryFromHistory>[0];
    const rebuilt = changeSummaryFromHistory(record);
    expect(changeSummaryBytes(rebuilt)).toEqual(changeSummaryBytes(summary));
    expect(await verifyChange(rebuilt, sig)).toBe(true);
  });

  it.each(requests)('fail when a value of $operation changes', async (request) => {
    const keypair = await Keypair.create();
    const summary = changeSummary(owner, request);
    const sig = await signChange(summary, keypair);
    const changes: Record<string, unknown> = {
      $type: 'x',
      owner: 'did:plc:cleo',
      requestId: 'another',
      operation: 'purge',
      item: `${item}d`,
      collection: 'net.sample.note',
      baseCid: other,
      resultCid: item,
      grant: { ...grant, copy: 'delivered' },
    };
    for (const name of Object.keys(summary)) {
      const altered = { ...summary, [name]: changes[name] } as ChangeSummary;
      expect(await verifyChange(altered, sig), name).toBe(false);
    }
    const another = await Keypair.create();
    expect(await verifyChange(summary, { ...sig, key: another.did() })).toBe(false);
    for (const value of [`${sig.value}=`, sig.value.slice(2), '!']) {
      expect(await verifyChange(summary, { ...sig, value })).toBe(false);
    }
    expect(await verifyChange(summary, { ...sig, key: 'did:plc:ana' })).toBe(false);
  });
});

describe('the summary', () => {
  it('takes only the fields of the operation', () => {
    const all = { ...updated, message: 'x', patch: '[]', collection: TASK };
    expect(Object.keys(changeSummary(owner, all))).toEqual([
      '$type',
      'owner',
      'requestId',
      'operation',
      'item',
      'baseCid',
      'resultCid',
    ]);
    expect(changeSummary(owner, all).$type).toBe(CHANGE.replace(/change$/, 'defs#changeSummary'));
  });

  it('needs every field of the operation', () => {
    expect(() => changeSummary(owner, { ...updated, resultCid: undefined })).toThrow(TypeError);
    expect(() => changeSummary(owner, { requestId, operation: 'purge' })).toThrow(TypeError);
  });
});
