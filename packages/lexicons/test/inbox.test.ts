import { describe, expect, it } from 'vitest';
import { OWNER_PERMISSIONS } from '../src/connect.js';
import { $type as GRANT } from '../src/generated/org/example/layer/grant.defs.js';
import { $type as MARKER } from '../src/generated/org/example/layer/deletedMarker.defs.js';
import { $type as NOTICE } from '../src/generated/org/example/layer/notice.defs.js';
import { $type as COPY } from '../src/generated/org/example/layer/receivedCopy.defs.js';
import { $type as MESSAGE } from '../src/generated/org/example/message.defs.js';
import { $type as TASK } from '../src/generated/org/example/task.defs.js';
import {
  COPY_SCOPE,
  INBOX_METHODS,
  inboxTypes,
  isDeletedMarker,
  isInboxNotice,
  isListedRequest,
  isReceivedCopyUri,
  placeNotice,
} from '../src/inbox.js';

const OWNER = 'did:plc:ben';
const SENDER = 'did:plc:ana';
const NOW = new Date('2026-12-25T10:00:00Z');
const CID = 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4';
const item = `entity://${SENDER}/${MESSAGE}/3lab7x`;
const method = (name: string) => GRANT.replace(/grant$/, name);

describe('INBOX_METHODS', () => {
  it('gives each of the eight methods its permission', () => {
    expect(INBOX_METHODS).toEqual({
      [method('listNotices')]: 'inboxRead',
      [method('listReceivedCopies')]: 'inboxRead',
      [method('getReceivedCopy')]: 'inboxRead',
      [method('listSenders')]: 'inboxRead',
      [method('getSenderRule')]: 'inboxRead',
      [method('setSender')]: 'inboxManage',
      [method('setSenderRule')]: 'inboxManage',
      [method('deleteReceivedCopy')]: 'inboxDelete',
    });
    expect(new Set(Object.values(INBOX_METHODS))).toEqual(new Set(OWNER_PERMISSIONS));
    expect(COPY_SCOPE).toBe(`rpc:${method('getSignedCopy')}?aud=*`);
  });
});

describe('inboxTypes', () => {
  const grant = (changes: object) => ({
    $type: GRANT,
    audience: 'did:web:mail.example',
    access: 'read',
    createdAt: '2026-12-01T00:00:00Z',
    ...changes,
  });
  const types = (...grants: unknown[]) => inboxTypes(grants, OWNER, NOW);

  it('takes the collections of the active grants, each once', () => {
    expect(
      types(
        grant({ collections: [MESSAGE] }),
        grant({ collections: [MESSAGE, TASK], access: 'write' }),
      ),
    ).toEqual([MESSAGE, TASK]);
  });

  it('takes nothing from an expired, unknown, invalid or item grant', () => {
    expect(
      types(
        grant({ collections: [MESSAGE], expiresAt: '2026-12-25T10:00:00Z' }),
        grant({ collections: [MESSAGE], access: 'own' }),
        grant({ collections: [COPY] }),
        grant({ items: [`entity://${OWNER}/${TASK}/3lab2c`] }),
        {},
      ),
    ).toEqual([]);
  });
});

describe('isReceivedCopyUri', () => {
  it('accepts only a received copy of the owner', () => {
    expect(isReceivedCopyUri(`entity://${OWNER}/${COPY}/3lab9c`, OWNER)).toBe(true);
    for (const uri of [
      `entity://${SENDER}/${COPY}/3lab9c`,
      `entity://${OWNER}/${MESSAGE}/3lab9c`,
      `at://${OWNER}/${COPY}/3lab9c`,
      `entity://${OWNER}/${COPY}`,
      'x',
    ]) {
      expect(isReceivedCopyUri(uri, OWNER), uri).toBe(false);
    }
  });
});

describe('placeNotice', () => {
  it.each([
    ['accepted', 'inbox'],
    ['declined', 'requests'],
    ['blocked', 'drop'],
    ['muted', 'requests'],
  ])('puts a notice of a %s sender in %s, whatever the rule says', (decision, expected) => {
    for (const ruleOn of [false, true]) {
      for (const vouched of [false, true]) {
        expect(placeNotice({ decision, ruleOn, vouched })).toBe(expected);
      }
    }
  });

  it('lets in an undecided sender only with the rule on and a vouch', () => {
    expect(placeNotice({ ruleOn: true, vouched: true })).toBe('inbox');
    expect(placeNotice({ ruleOn: false, vouched: true })).toBe('requests');
    expect(placeNotice({ ruleOn: true, vouched: false })).toBe('requests');
    expect(placeNotice({ ruleOn: false, vouched: false })).toBe('requests');
  });
});

describe('isListedRequest', () => {
  const at = '2026-12-24T10:00:00Z';

  it('hides a blocked sender, and a declined one up to the decision', () => {
    expect(isListedRequest(at)).toBe(true);
    expect(isListedRequest(at, { decision: 'blocked', decidedAt: at })).toBe(false);
    expect(isListedRequest(at, { decision: 'declined', decidedAt: at })).toBe(false);
    expect(isListedRequest('2026-12-24T10:00:01Z', { decision: 'declined', decidedAt: at })).toBe(
      true,
    );
    expect(isListedRequest(at, { decision: 'muted', decidedAt: at })).toBe(true);
  });
});

describe('records without content', () => {
  const notice = {
    $type: NOTICE,
    sender: SENDER,
    event: 'shared',
    uri: item,
    collection: MESSAGE,
    noticeId: '01JFTB3K5D',
    receivedAt: '2026-12-24T10:00:00Z',
    folder: 'requests',
  };
  const marker = { $type: MARKER, uri: item, cid: CID, deletedAt: '2026-12-24T10:00:00Z' };

  it('accepts a notice and a marker with their fields only', () => {
    expect(isInboxNotice(notice)).toBe(true);
    expect(isDeletedMarker(marker)).toBe(true);
  });

  it.each(['subject', 'text', 'extra'])('refuses the field %s in both', (name) => {
    expect(isInboxNotice({ ...notice, [name]: 'Venue' })).toBe(false);
    expect(isDeletedMarker({ ...marker, [name]: 'Venue' })).toBe(false);
  });

  it('refuses a notice of an item that is not the sender’s, and other wrong values', () => {
    for (const changes of [
      { sender: OWNER },
      { collection: TASK },
      { noticeId: 'It is booked.' },
      { uri: 'https://layer.example' },
      { $type: MARKER },
    ]) {
      expect(isInboxNotice({ ...notice, ...changes })).toBe(false);
    }
    expect(isDeletedMarker({ ...marker, uri: 'https://layer.example' })).toBe(false);
    expect(isDeletedMarker({ ...marker, cid: 'x' })).toBe(false);
  });
});
