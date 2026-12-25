import { describe, expect, it } from 'vitest';
import { checkChangeRequest, NEVER_SHARED_TYPES } from '../src/change-requests.js';
import { checkConnectRequest } from '../src/connect.js';
import { $type as SENT } from '../src/generated/org/example/mail/sent.defs.js';
import { $type as STATE } from '../src/generated/org/example/mail/state.defs.js';
import { $type as MESSAGE } from '../src/generated/org/example/message.defs.js';
import { checkGrant, isProtectedType } from '../src/layer-records.js';
import { checkMessage, latestStates } from '../src/mail.js';
import { AUDIENCE, keys, NOW, OWNER, request, serviceDocument } from './connect-helpers.js';

const uri = `entity://${OWNER}/${MESSAGE}/3lab7x`;
const state = (message: string, read: boolean, updatedAt: string) => ({
  $type: STATE,
  message: { uri: message, cid: 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4' },
  read,
  archived: false,
  updatedAt,
});

describe('message states', () => {
  it('counts the newest of each message, and of equal times the later one', () => {
    const latest = latestStates([
      state(uri, true, '2026-12-23T11:00:00Z'),
      state(uri, false, '2026-12-23T10:00:00Z'),
      state(`${uri}y`, false, '2026-12-23T10:00:00Z'),
      // The same instant in another zone.
      state(`${uri}y`, true, '2026-12-23T11:00:00+01:00'),
      { ...state(uri, false, '2026-12-24T00:00:00Z'), read: 'no' },
    ]);
    expect([...latest.values()].map((record) => [record.message.uri, record.read])).toEqual([
      [uri, true],
      [`${uri}y`, true],
    ]);
  });
});

describe('what is no record', () => {
  it('is malformed', () => {
    for (const value of [undefined, null, 'text', {}]) {
      expect(checkMessage(value)).toBe('malformed');
    }
  });
});

describe('send records and message states', () => {
  it('are never shared, in any case of the letters', () => {
    expect(NEVER_SHARED_TYPES).toEqual([SENT, STATE]);
    const share = {
      requestId: 'a',
      operation: 'share',
      item: `entity://${OWNER}/${SENT.replace(/sent$/, 'Sent')}/3lab7x`,
      grant: { audience: 'did:plc:ben', access: 'read' },
    };
    expect(checkChangeRequest(share)).toBe('never-shared');
  });

  it('can otherwise be changed like any item', () => {
    for (const type of [SENT, STATE]) {
      const item = `entity://${OWNER}/${type}/3lab7x`;
      const remove = {
        requestId: 'a',
        operation: 'delete',
        item,
        baseCid: 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4',
      };
      expect(checkChangeRequest(remove)).toBe('valid');
    }
  });

  it('are normal types that a connect request can ask for', async () => {
    const keypair = await keys.ES256K();
    for (const type of [SENT, STATE]) {
      expect(isProtectedType(type)).toBe(false);
      const token = await request(keypair, {
        types: [
          {
            type,
            access: 'write',
            operations: ['create', 'update'],
            copy: 'cached',
            reason: 'Mail',
          },
        ],
      });
      const check = await checkConnectRequest({
        token,
        didDocument: serviceDocument(keypair),
        audience: AUDIENCE,
        owner: OWNER,
        now: NOW,
        remember: () => true,
      });
      expect(check).toMatchObject({ valid: true });
    }
  });

  it('are not covered by a grant on messages', () => {
    const grant = {
      $type: 'org.example.layer.grant',
      audience: 'did:web:mail.example',
      collections: [MESSAGE],
      access: 'write',
      createdAt: '2026-12-23T10:00:00Z',
    };
    expect(checkGrant(grant, OWNER)).toBe('valid');
    for (const type of NEVER_SHARED_TYPES) expect(grant.collections).not.toContain(type);
  });
});
