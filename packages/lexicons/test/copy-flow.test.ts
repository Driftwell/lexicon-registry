import { describe, expect, it } from 'vitest';
import * as getSignedCopy from '../src/generated/org/example/layer/getSignedCopy.defs.js';
import { verifySignedCopy } from '../src/signed-copy.js';
import { ALICE, BEN, Layer, MESSAGE, Sender } from './copy-mock.js';

const uri = `entity://${ALICE}/${MESSAGE}/3lab7x`;
const record = { $type: MESSAGE, to: [BEN], text: 'It is booked.' };
const notice = { event: 'shared', uri, collection: MESSAGE, noticeId: '01JFTB3K5D' };

async function withItem(copy?: string) {
  const layer = await Layer.create(ALICE);
  layer.items.set(uri, record);
  layer.grants.push({ audience: BEN, items: [uri], ...(copy === undefined ? {} : { copy }) });
  return layer;
}

const call = (layer: Layer, caller = BEN, item = uri) =>
  layer.getSignedCopy(caller, { owner: ALICE, uri: item });

const errorOf = (error: string) => ({ status: 400, body: { error } });

describe('getSignedCopy', () => {
  it('gives the caller with a delivered grant a copy that verifies', async () => {
    const layer = await withItem('delivered');
    const { status, body } = await call(layer);
    expect(status).toBe(200);
    expect(getSignedCopy.$output.schema.safeParse(body).success).toBe(true);
    expect(body).toMatchObject({ owner: ALICE, recipient: BEN, uri, record });
    expect(await verifySignedCopy(body, layer.declaration())).toEqual({ valid: true });
  });

  it('answers CopyNotAllowed for a grant that is not delivered', async () => {
    for (const copy of [undefined, 'live', 'cached']) {
      expect(await call(await withItem(copy))).toEqual(errorOf('CopyNotAllowed'));
    }
  });

  it('answers ItemNotFound alike for a missing item and one without a grant', async () => {
    const layer = await withItem('delivered');
    expect(await call(layer, 'did:plc:cyn')).toEqual(errorOf('ItemNotFound'));
    expect(await call(layer, BEN, `${uri}y`)).toEqual(errorOf('ItemNotFound'));
  });

  it('answers AccountUnavailable, and InvalidRequest for another address', async () => {
    const layer = await withItem('delivered');
    const at = `at://${ALICE}/${MESSAGE}/3lab7x`;
    expect(await call(layer, BEN, at)).toEqual(errorOf('InvalidRequest'));
    layer.available = false;
    expect(await call(layer)).toEqual(errorOf('AccountUnavailable'));
  });
});

describe('notify', () => {
  it('delivers a notice once, also when it is repeated with a fresh token', async () => {
    const layer = await Layer.create(BEN);
    const sender = await Sender.create(ALICE);
    expect(await sender.send(layer, notice, layer.declaration())).toEqual({ status: 200 });
    expect(await sender.send(layer, notice, layer.declaration())).toEqual({ status: 200 });
    expect(sender.calls).toBe(2);
    expect(layer.notices).toEqual([{ sender: ALICE, input: notice }]);
  });

  it('refuses a sender who does not own the item', async () => {
    const layer = await Layer.create(BEN);
    const other = await Sender.create('did:plc:cyn');
    expect(await other.send(layer, notice, layer.declaration())).toMatchObject({ status: 401 });
    expect(layer.notices).toEqual([]);
  });

  it('sends nothing without a layer or with an invalid declaration', async () => {
    const layer = await Layer.create(BEN);
    const sender = await Sender.create(ALICE);
    const left = { ...layer.declaration(), service: undefined };
    expect(await sender.send(layer, notice, undefined)).toBe('no-layer');
    expect(await sender.send(layer, notice, left)).toBe('no-layer');
    expect(await sender.send(layer, notice, { service: 'x' })).toBe('invalid');
    expect(sender.calls).toBe(0);
  });
});
