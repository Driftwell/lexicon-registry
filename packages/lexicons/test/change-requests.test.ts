import { describe, expect, it } from 'vitest';
import {
  checkChangeRequest,
  compareRequests,
  isRequestId,
  readCurrentCid,
  type RequestFacts,
} from '../src/change-requests.js';
import { isHistoryRecord } from '../src/layer-records.js';
import { $type as CHANGE } from '../src/generated/org/example/layer/change.defs.js';
import { $type as GRANT } from '../src/generated/org/example/layer/grant.defs.js';
import * as requestChange from '../src/generated/org/example/layer/requestChange.defs.js';
import { $type as SUGGESTION } from '../src/generated/org/example/layer/suggestion.defs.js';
import { $type as TASK } from '../src/generated/org/example/task.defs.js';

const item = `entity://did:plc:ana/${TASK}/3lab2c`;
const cid = 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4';
const other = 'bafkreifjjcie6lypi6ny7amxnfftagclbuxndqonfipmb64f2km2devei4';
const patch = '[{"op":"replace","path":"/status","value":"done"}]';
const sig = { key: 'did:key:zDnaerDaTF5BXEavCrfRZEk316dpbLsfPDZ3WJ5hRTPFU2169', value: 'AAAA' };
const grant = { audience: 'did:plc:ben', access: 'read' };
const requestId = '01JFTB3K5D';

const requests = {
  create: {
    requestId,
    operation: 'create',
    collection: TASK,
    record: {
      $type: TASK,
      title: 'x',
      file: { $type: 'blob', ref: { $link: other }, mimeType: 'text/plain', size: 1 },
    },
  },
  update: { requestId, operation: 'update', item, baseCid: cid, patch },
  delete: { requestId, operation: 'delete', item, baseCid: cid },
  share: { requestId, operation: 'share', item, grant },
};

describe('the form of a request', () => {
  it.each(Object.values(requests))(
    'accepts $operation, with a message and a signature',
    (request) => {
      expect(checkChangeRequest(request)).toBe('valid');
      const signed = 'record' in request || 'patch' in request ? { resultCid: cid, sig } : { sig };
      expect(checkChangeRequest({ ...request, message: 'x', ...signed })).toBe('valid');
    },
  );

  const fields = {
    item,
    baseCid: cid,
    patch,
    collection: TASK,
    record: {},
    grant,
    resultCid: cid,
  };
  const optional = { create: ['resultCid'], update: ['resultCid'], delete: [], share: [] };

  it.each(Object.entries(requests))(
    'refuses other and missing fields of %s',
    (operation, request) => {
      for (const [name, value] of Object.entries(fields)) {
        if (Object.hasOwn(request, name)) {
          expect(checkChangeRequest({ ...request, [name]: undefined }), name).toBe('malformed');
        } else if (!(optional[operation as keyof typeof optional] as string[]).includes(name)) {
          expect(checkChangeRequest({ ...request, [name]: value }), name).toBe('malformed');
        }
      }
      expect(checkChangeRequest({ ...request, note: 'x' })).toBe('malformed');
    },
  );

  it.each([
    ['a share with items', { ...requests.share, grant: { ...grant, items: [item] } }],
    ['a share with operations', { ...requests.share, grant: { ...grant, operations: ['share'] } }],
    ['a share with fields', { ...requests.share, grant: { ...grant, fields: [] } }],
    ['a share asking for write', { ...requests.share, grant: { ...grant, access: 'write' } }],
    [
      'a share to several',
      { ...requests.share, grant: { ...grant, audience: ['did:plc:ben', 'did:plc:cleo'] } },
    ],
    ['another field in sig', { ...requests.delete, sig: { ...sig, x: 1 } }],
    ['a signed update without resultCid', { ...requests.update, sig }],
    ['a signed create without resultCid', { ...requests.create, sig }],
    ['a patch that is none', { ...requests.update, patch: '{}' }],
    ['an item that is no address', { ...requests.delete, item: 'https://example.com/x' }],
    ['an unknown operation', { ...requests.delete, operation: 'purge' }],
    ['a requestId with a space', { ...requests.delete, requestId: 'a b' }],
    ['no object', 'x'],
  ])('refuses %s', (_, request) => {
    expect(checkChangeRequest(request)).toBe('malformed');
  });

  it('names a request on a type of the layer', () => {
    const uri = `entity://did:plc:ana/${GRANT}/3lab2c`;
    for (const request of [
      { ...requests.create, collection: GRANT },
      { ...requests.update, item: uri },
      { ...requests.delete, item: uri },
      { ...requests.share, item: uri },
    ]) {
      expect(checkChangeRequest(request)).toBe('layer-type');
    }
  });

  it.each(['deletedMarker', 'notice', 'receivedCopy', 'senderDecision', 'senderRule'])(
    'names a request on the inbox record %s',
    (name) => {
      const type = GRANT.replace(/grant$/, name);
      const item = `entity://did:plc:ana/${type}/3lab2c`;
      expect(checkChangeRequest({ ...requests.create, collection: type })).toBe('layer-type');
      expect(checkChangeRequest({ ...requests.delete, item })).toBe('layer-type');
    },
  );

  it('knows the characters and length of a requestId', () => {
    expect(isRequestId('Az09._~:-')).toBe(true);
    expect(isRequestId('a'.repeat(128))).toBe(true);
    for (const value of ['', 'a'.repeat(129), 'a/b', 'é', 'a\n', 1]) {
      expect(isRequestId(value)).toBe(false);
    }
  });
});

describe('repeats of a request', () => {
  const same = (stored: RequestFacts, repeated: RequestFacts) =>
    expect(compareRequests(stored, repeated)).toBe('same');
  const different = (stored: RequestFacts, repeated: RequestFacts) =>
    expect(compareRequests(stored, repeated)).toBe('different');

  it('compares an update by item and CIDs', () => {
    const stored = { $type: CHANGE, operation: 'update', item, baseCid: cid, resultCid: other };
    same(stored, { ...requests.update, resultCid: other });
    same(stored, requests.update);
    same({ ...stored, resultCid: undefined }, { ...requests.update, resultCid: other });
    different(stored, { ...requests.update, resultCid: cid });
    different(stored, { ...requests.update, baseCid: other });
    different(stored, { ...requests.update, item: `${item}d` });
    different(stored, requests.delete);
  });

  it('compares a delete by item and base', () => {
    same({ operation: 'delete', item, baseCid: cid }, requests.delete);
    different({ operation: 'delete', item, baseCid: other }, requests.delete);
  });

  it('compares a create by type and result, from history or a suggestion', () => {
    const history = { operation: 'create', item, resultCid: cid };
    const waiting = { $type: SUGGESTION, operation: 'create', collection: TASK, resultCid: cid };
    for (const stored of [history, waiting]) {
      same(stored, { ...requests.create, resultCid: cid });
      different(stored, { ...requests.create, resultCid: other });
      different(stored, requests.create);
      different(stored, { ...requests.create, collection: 'net.sample.note', resultCid: cid });
    }
  });

  it('compares a share with its history record, which keeps no CID', () => {
    const history = {
      $type: CHANGE,
      item,
      author: 'did:plc:ben',
      operation: 'share',
      requestId,
      createdAt: '2026-12-23T10:00:00Z',
      grantUri: `entity://did:plc:ana/${GRANT}/3lab2e`,
      grant,
    };
    expect(isHistoryRecord(history)).toBe(true);
    expect(isHistoryRecord({ ...history, resultCid: cid })).toBe(false);
    same(history, requests.share);
    // So the answer to a repeat has no `cid`.
    expect(requestChange.$output.schema.safeParse({ status: 'accepted', uri: item }).success).toBe(
      true,
    );
  });

  it('compares a share by item, audience, copy and expiry', () => {
    const history = { operation: 'share', item, grant };
    const waiting = { operation: 'share', item, status: { grant } };
    for (const stored of [history, waiting]) {
      same(stored, requests.share);
      same(stored, { ...requests.share, grant: { ...grant, copy: 'cached' } });
      different(stored, { ...requests.share, grant: { ...grant, copy: 'live' } });
      different(stored, { ...requests.share, grant: { ...grant, audience: 'did:plc:cleo' } });
      different(stored, {
        ...requests.share,
        grant: { ...grant, expiresAt: '2027-03-01T00:00:00Z' },
      });
      different(stored, { ...requests.share, item: `${item}d` });
    }
  });
});

describe('the current CID of a StaleBase error', () => {
  it('is read from the body', () => {
    expect(readCurrentCid({ body: { error: 'StaleBase', currentCid: cid } })).toBe(cid);
  });

  it.each([
    { body: { error: 'StaleBase' } },
    { body: { error: 'StaleBase', currentCid: 'x' } },
    { body: { error: 'StaleBase', currentCid: 1 } },
    { body: { error: 'ItemNotFound', currentCid: cid } },
    { body: new Uint8Array() },
    new Error('StaleBase'),
    undefined,
    null,
  ])('is absent in %j', (error) => {
    expect(readCurrentCid(error)).toBeUndefined();
  });
});
