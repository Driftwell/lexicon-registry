// A small layer in memory: it applies change requests to items and keeps what a
// layer keeps of them. After an item is gone, nothing may hold its content.
import { P256Keypair } from '@atproto/crypto';
import { describe, expect, it } from 'vitest';
import {
  checkChangeRequest,
  compareRequests,
  type ChangeRequest,
  type RequestFacts,
} from '../src/change-requests.js';
import {
  changeSummary,
  changeSummaryFromHistory,
  signChange,
  verifyChange,
} from '../src/change-signature.js';
import { $type as CHANGE } from '../src/generated/org/example/layer/change.defs.js';
import type * as change from '../src/generated/org/example/layer/change.defs.js';
import { $type as PUBLICATION } from '../src/generated/org/example/layer/publication.defs.js';
import { $type as SUGGESTION } from '../src/generated/org/example/layer/suggestion.defs.js';
import { $type as TASK } from '../src/generated/org/example/task.defs.js';
import { applyPatch, readPatch, writePatch } from '../src/json-patch.js';
import { isHistoryRecord, isPublication, isSuggestion } from '../src/layer-records.js';
import { recordCid } from '../src/record-cid.js';

const owner = 'did:plc:ana';
const author = 'did:plc:ben';
const at = '2026-12-23T10:00:00Z';
const item = `entity://${owner}/${TASK}/3lab2c`;
const TEXT = 'quince-7f3a-orchid';

function layer() {
  const items = new Map<string, unknown>();
  const history: change.Main[] = [];
  const suggestions: Record<string, unknown>[] = [];
  const publications: unknown[] = [];

  async function save(request: ChangeRequest) {
    const { operation, requestId, baseCid, sig } = request;
    const uri = request.item ?? item;
    const before = items.get(uri);
    if (baseCid !== undefined && (await recordCid(before)) !== baseCid) throw new Error('stale');
    const after =
      operation === 'create'
        ? request.record
        : operation === 'update'
          ? applyPatch(before, readPatch(request.patch ?? ''))
          : undefined;
    if (after === undefined) items.delete(uri);
    else items.set(uri, after);
    const fields = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
    fields.delete('$type');
    history.push({
      $type: CHANGE,
      item: uri,
      author,
      operation,
      requestId,
      createdAt: at,
      ...(baseCid !== undefined && { baseCid }),
      ...(after !== undefined && { resultCid: await recordCid(after) }),
      changedFields: [...fields],
      ...(sig !== undefined && { sig }),
    } as change.Main);
  }

  /**
   * The CID that a request would give. An update can only be computed while the
   * version that it is based on is current.
   */
  async function resultOf(request: ChangeRequest) {
    const { operation, baseCid, resultCid, record, patch } = request;
    if (resultCid !== undefined) return resultCid;
    if (operation === 'create') return recordCid(record);
    const before = items.get(request.item ?? item);
    if (operation !== 'update' || before === undefined) return undefined;
    if ((await recordCid(before)) !== baseCid) return undefined;
    return recordCid(applyPatch(before, readPatch(patch ?? '')));
  }

  /** Compares a request with the suggestion that has its `requestId`. */
  async function repeat(request: ChangeRequest) {
    const stored = suggestions.find((entry) => entry['requestId'] === request.requestId);
    const resultCid = await resultOf(request);
    return compareRequests(stored as unknown as RequestFacts, {
      ...request,
      ...(resultCid !== undefined && { resultCid }),
    });
  }

  /** Holds a request for the owner, who then accepts or refuses it. */
  async function suggest(request: ChangeRequest) {
    const { requestId, operation, collection, baseCid, patch, record, message, sig } = request;
    // Kept also when the request had none: it is what remains to compare with.
    const resultCid = await resultOf(request);
    const kept = {
      $type: SUGGESTION,
      requester: author,
      requestId,
      operation,
      createdAt: at,
      ...(request.item !== undefined && { item: request.item }),
      ...(collection !== undefined && { collection }),
      ...(baseCid !== undefined && { baseCid }),
      ...(resultCid !== undefined && { resultCid }),
    };
    const content = Object.fromEntries(
      Object.entries({ patch, record, message, sig }).filter(([, value]) => value !== undefined),
    );
    const suggestion: Record<string, unknown> = {
      ...kept,
      status: { $type: `${SUGGESTION}#pending`, ...content },
    };
    suggestions.push(suggestion);
    function decide(state: 'accepted' | 'rejected' | 'stale') {
      suggestion['status'] = { $type: `${SUGGESTION}#outcome`, state, decidedAt: at };
    }
    return {
      async accept() {
        expect(isSuggestion(suggestion)).toBe(true);
        await save(request);
        if (operation === 'create') suggestion['item'] = item;
        decide('accepted');
      },
      decide,
    };
  }

  function publish(cid: string) {
    publications.push({
      $type: PUBLICATION,
      draft: item,
      record: { uri: `at://${owner}/${TASK}/3lab2d`, cid },
      createdAt: at,
    });
  }

  return { items, history, suggestions, publications, save, suggest, repeat, publish };
}

describe.each(['directly', 'through a suggestion'])('a change %s', (way) => {
  it('leaves no content behind, and its signatures verify', async () => {
    const model = layer();
    const keypair = await P256Keypair.create();
    let requests = 0;

    async function send(fields: Omit<ChangeRequest, 'requestId' | 'sig' | 'message'>) {
      const unsigned = { requestId: `r${++requests}`, message: `about ${TEXT}`, ...fields };
      const sig = await signChange(changeSummary(owner, unsigned), keypair);
      const request = { ...unsigned, sig } as ChangeRequest;
      expect(checkChangeRequest(request)).toBe('valid');
      if (way === 'directly') return model.save(request);
      const { accept } = await model.suggest(request);
      // While it waits, the owner sees all of it.
      if (request.operation !== 'delete') {
        expect(JSON.stringify(model.suggestions.at(-1))).toContain(TEXT);
      }
      await accept();
    }

    const record = { $type: TASK, title: `Buy ${TEXT}`, createdAt: at };
    const created = await recordCid(record);
    await send({ operation: 'create', collection: TASK, record, resultCid: created });
    expect(JSON.stringify(model.items.get(item))).toContain(TEXT);

    const patch = writePatch([{ op: 'add', path: '/description', value: `Ask for ${TEXT}` }]);
    const changed = await recordCid(applyPatch(record, readPatch(patch)));
    await send({
      operation: 'update',
      item: item as `entity:${string}`,
      baseCid: created,
      patch,
      resultCid: changed,
    });
    model.publish(changed);
    await send({ operation: 'delete', item: item as `entity:${string}`, baseCid: changed });

    expect(model.items.size).toBe(0);
    const kept = JSON.stringify([model.history, model.suggestions, model.publications]);
    expect(kept).not.toContain(TEXT);
    expect(model.history.map((entry) => entry.operation)).toEqual(['create', 'update', 'delete']);
    expect(model.suggestions).toHaveLength(way === 'directly' ? 0 : 3);
    expect(model.suggestions.every(isSuggestion)).toBe(true);
    expect(model.publications.every(isPublication)).toBe(true);
    for (const entry of model.history) {
      expect(isHistoryRecord(entry)).toBe(true);
      expect(
        await verifyChange(
          changeSummaryFromHistory(entry),
          entry.sig as NonNullable<typeof entry.sig>,
        ),
      ).toBe(true);
    }
  });
});

describe.each(['rejected', 'stale'] as const)('a %s request sent without resultCid', (state) => {
  const record = { $type: TASK, title: 'Buy bread', createdAt: at };
  const uri = item as `entity:${string}`;
  const titled = (value: string) => writePatch([{ op: 'replace', path: '/title', value }]);

  it('of a create is compared by the CID that the layer kept', async () => {
    const model = layer();
    const request: ChangeRequest = {
      requestId: 'r1',
      operation: 'create',
      collection: TASK,
      record,
    };
    (await model.suggest(request)).decide(state);
    expect(model.suggestions.every(isSuggestion)).toBe(true);
    expect(await model.repeat(request)).toBe('same');
    expect(await model.repeat({ ...request, record: { ...record, title: 'Buy milk' } })).toBe(
      'different',
    );
  });

  it('of an update is compared by the CID that the layer kept', async () => {
    const model = layer();
    model.items.set(item, record);
    const request: ChangeRequest = {
      requestId: 'r1',
      operation: 'update',
      item: uri,
      baseCid: await recordCid(record),
      patch: titled('Buy milk'),
    };
    const held = await model.suggest(request);
    // It is stale because the item changed before the owner decided.
    if (state === 'stale') model.items.set(item, { ...record, title: 'Buy rice' });
    held.decide(state);
    expect(model.suggestions.every(isSuggestion)).toBe(true);
    expect(await model.repeat(request)).toBe('same');

    const otherPatch = titled('Buy eggs');
    const resultCid = await recordCid(applyPatch(record, readPatch(otherPatch)));
    expect(await model.repeat({ ...request, patch: otherPatch, resultCid })).toBe('different');
    // Without resultCid, another patch shows only while the base is current.
    expect(await model.repeat({ ...request, patch: otherPatch })).toBe(
      state === 'rejected' ? 'different' : 'same',
    );
  });
});
