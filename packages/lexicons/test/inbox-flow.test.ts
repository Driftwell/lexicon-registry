import { describe, expect, it } from 'vitest';
import { verifyCopyBundle } from '../src/copy-bundle.js';
import { $type as MARKER } from '../src/generated/org/example/layer/deletedMarker.defs.js';
import { $type as COPY } from '../src/generated/org/example/layer/receivedCopy.defs.js';
import { $type as MESSAGE } from '../src/generated/org/example/message.defs.js';
import { $type as TASK } from '../src/generated/org/example/task.defs.js';
import type { Answer } from './copy-mock.js';
import { App, BEN, failure, forbidden, Inbox, NOW, Peer } from './inbox-mock.js';

const ALL = ['inboxRead', 'inboxManage', 'inboxDelete'];
const TEXT = 'It is booked.';

const notice = (uri: string, noticeId: string, event = 'shared') => ({
  event,
  uri,
  collection: uri.split('/')[3] as string,
  noticeId,
});

/** The body of an answer that succeeded. */
function body<Value = Record<string, unknown>>(answer: Answer): Value {
  expect(answer.status, JSON.stringify(answer.body)).toBe(200);
  return answer.body as Value;
}

type Notices = { notices: { sender: string; uri: string; noticeId: string }[]; cursor?: string };
type Copies = {
  copies: { uri: string; sender: string; itemUri: string; cid: string }[];
  cursor?: string;
};
type Senders = { senders: { did: string; decision: string }[] };

async function setup(permissions = ALL, types = [MESSAGE]) {
  const inbox = await Inbox.create();
  const app = await App.create('did:web:mail.example');
  inbox.approve(app, permissions, types);
  const ana = await Peer.create();
  const notices = async (folder?: string) =>
    body<Notices>(await app.call(inbox, 'listNotices', folder ? { folder } : {})).notices;
  const copies = async () => body<Copies>(await app.call(inbox, 'listReceivedCopies')).copies;
  const decide = async (decision: string, did = ana.did) =>
    body(await app.call(inbox, 'setSender', { did, decision }));
  return { inbox, app, ana, notices, copies, decide };
}

/** A setup with one stored copy of a message of an accepted sender. */
async function withCopy() {
  const found = await setup();
  const { inbox, ana, decide, copies } = found;
  await decide('accepted');
  const uri = ana.write(MESSAGE, '3lab7x', TEXT);
  await inbox.receive(ana, notice(uri, 'n1'));
  const [copy] = await copies();
  if (!copy) throw new Error('no copy');
  return { ...found, uri, copy };
}

describe('a request from a stranger', () => {
  it('is listed, accepted and then read as a copy that verifies offline', async () => {
    const { inbox, app, ana, notices, copies, decide } = await setup();
    const uri = ana.write(MESSAGE, '3lab7x', TEXT);
    expect(await inbox.receive(ana, notice(uri, 'n1'))).toEqual({ status: 200 });

    expect(await notices()).toEqual([]);
    expect(await notices('requests')).toMatchObject([{ sender: ana.did, uri }]);
    expect(await copies()).toEqual([]);
    expect(inbox.all(COPY)).toEqual([]);
    expect(ana.fetches).toBe(0);

    await decide('accepted');
    expect(await notices('requests')).toEqual([]);
    expect(await notices()).toMatchObject([{ sender: ana.did, uri }]);

    const [entry] = await copies();
    expect(entry).toMatchObject({ sender: ana.did, itemUri: uri, collection: MESSAGE });
    expect(Object.keys(entry ?? {}).sort()).toEqual([
      'cid',
      'collection',
      'itemUri',
      'receivedAt',
      'sender',
      'uri',
    ]);
    const read = body<{ bundle: unknown }>(
      await app.call(inbox, 'getReceivedCopy', { uri: entry?.uri }),
    );
    expect(await verifyCopyBundle(read.bundle)).toEqual({
      status: 'verified',
      accountKey: 'current',
    });
  });

  it('moves to the inbox and is fetched when the owner shares with the sender', async () => {
    const { inbox, app, ana, notices, copies } = await setup();
    const uri = ana.write(MESSAGE, '3lab7x', TEXT);
    await inbox.receive(ana, notice(uri, 'n1'));
    expect(await notices('requests')).toHaveLength(1);

    await inbox.share(ana.did);
    expect(await notices('requests')).toEqual([]);
    expect(await notices()).toMatchObject([{ sender: ana.did, uri }]);

    const [entry] = await copies();
    const read = body<{ bundle: unknown }>(
      await app.call(inbox, 'getReceivedCopy', { uri: entry?.uri }),
    );
    expect(await verifyCopyBundle(read.bundle)).toMatchObject({ status: 'verified' });
  });

  it('keeps the sender accepted when the copy is no longer available', async () => {
    const { inbox, app, ana, copies, decide } = await setup();
    const uri = ana.write(MESSAGE, '3lab7x', TEXT);
    await inbox.receive(ana, notice(uri, 'n1'));
    ana.layer.grants.length = 0;
    await decide('accepted');
    expect(await copies()).toEqual([]);
    expect(body<Senders>(await app.call(inbox, 'listSenders')).senders).toMatchObject([
      { did: ana.did, decision: 'accepted' },
    ]);
  });
});

describe('lists', () => {
  it('are paged, newest first, and filtered by type', async () => {
    const { inbox, app, ana } = await setup(ALL, [MESSAGE, TASK]);
    for (const [type, key] of [
      [MESSAGE, 'a'],
      [TASK, 'b'],
      [MESSAGE, 'c'],
    ] as const) {
      await inbox.receive(ana, notice(ana.write(type, key, TEXT), key));
    }
    const list = async (input: Record<string, unknown>) =>
      body<Notices>(await app.call(inbox, 'listNotices', { folder: 'requests', ...input }));
    const ids = (found: Notices) => found.notices.map((entry) => entry.noticeId);

    const first = await list({ limit: 2 });
    expect(ids(first)).toEqual(['c', 'b']);
    const last = await list({ limit: 2, cursor: first.cursor });
    expect(ids(last)).toEqual(['a']);
    expect(last.cursor).toBeUndefined();
    expect(ids(await list({ collection: TASK }))).toEqual(['b']);

    body(await app.call(inbox, 'setSender', { did: ana.did, decision: 'accepted' }));
    const copies = async (input: Record<string, unknown>) =>
      body<Copies>(await app.call(inbox, 'listReceivedCopies', input));
    const page = await copies({ limit: 2 });
    expect(page.copies).toHaveLength(2);
    expect((await copies({ limit: 2, cursor: page.cursor })).copies).toHaveLength(1);
    expect((await copies({ collection: TASK })).copies).toHaveLength(1);
  });

  it('refuse a limit above 100, another folder and another decision', async () => {
    const { inbox, app, ana } = await setup();
    const invalid = failure('InvalidRequest');
    expect(await app.call(inbox, 'listNotices', { limit: 101 })).toEqual(invalid);
    expect(await app.call(inbox, 'listNotices', { folder: 'spam' })).toEqual(invalid);
    expect(await app.call(inbox, 'setSender', { did: ana.did, decision: 'muted' })).toEqual(
      invalid,
    );
    for (const uri of [`entity://${ana.did}/${COPY}/k1`, `entity://${BEN}/${MESSAGE}/k1`]) {
      expect(await app.call(inbox, 'getReceivedCopy', { uri })).toEqual(invalid);
      expect(await app.call(inbox, 'deleteReceivedCopy', { uri })).toEqual(invalid);
    }
  });
});

describe('decisions and the sender rule', () => {
  it('hide what waits from a declined sender, and show what comes later', async () => {
    const { inbox, ana, notices, decide } = await setup();
    await inbox.receive(ana, notice(ana.write(MESSAGE, 'a', TEXT), 'n1'));
    await decide('declined');
    expect(await notices('requests')).toEqual([]);
    await inbox.receive(ana, notice(ana.write(MESSAGE, 'b', TEXT), 'n2'));
    expect(await notices('requests')).toMatchObject([{ noticeId: 'n2' }]);
    expect(ana.fetches).toBe(0);
  });

  it('store nothing more from a blocked sender, who gets the same answer', async () => {
    const { inbox, ana, notices, copies, decide } = await withCopy();
    await decide('blocked');
    const uri = ana.write(MESSAGE, 'b', TEXT);
    const records = inbox.records.size;
    expect(await inbox.receive(ana, notice(uri, 'n2'))).toEqual({ status: 200 });
    expect(inbox.records.size).toBe(records);
    expect(await copies()).toHaveLength(1);
    expect(await notices('requests')).toEqual([]);
  });

  it('let in a vouched sender only while the rule is on', async () => {
    const { inbox, app, ana, notices, copies, decide } = await setup();
    const write = (key: string) => notice(ana.write(MESSAGE, key, TEXT), key);
    inbox.vouched.add(ana.did);

    expect(body(await app.call(inbox, 'getSenderRule'))).toEqual({ enabled: false });
    await inbox.receive(ana, write('a'));
    expect(await notices()).toEqual([]);

    body(await app.call(inbox, 'setSenderRule', { enabled: true }));
    expect(body(await app.call(inbox, 'getSenderRule'))).toEqual({ enabled: true });
    // What already arrived stays where it is.
    expect(await notices('requests')).toHaveLength(1);
    await inbox.receive(ana, write('b'));
    expect(await notices()).toMatchObject([{ noticeId: 'b' }]);
    expect(await copies()).toHaveLength(1);

    await decide('declined');
    await inbox.receive(ana, write('c'));
    expect(await notices('requests')).toMatchObject([{ noticeId: 'c' }]);
  });

  it('make a sender known by the first share, and never replace a decision', async () => {
    const { inbox, app, ana, notices, decide } = await setup();
    const senders = async () =>
      body<Senders>(await app.call(inbox, 'listSenders')).senders.map(({ did, decision }) => ({
        did,
        decision,
      }));
    expect(await senders()).toEqual([]);
    await inbox.share(ana.did);
    expect(await senders()).toEqual([{ did: ana.did, decision: 'accepted' }]);
    await inbox.receive(ana, notice(ana.write(MESSAGE, 'a', TEXT), 'n1'));
    expect(await notices()).toHaveLength(1);

    await decide('blocked');
    await inbox.share(ana.did);
    expect(await senders()).toEqual([{ did: ana.did, decision: 'blocked' }]);
  });
});

describe('deletion', () => {
  it('stays final when the notice is repeated or the items are listed', async () => {
    const { inbox, app, ana, uri, copy, copies } = await withCopy();
    const remove = () => app.call(inbox, 'deleteReceivedCopy', { uri: copy.uri });
    expect(body(await remove())).toEqual({ uri: copy.uri });
    const gone = async () => {
      expect(await copies()).toEqual([]);
      expect(inbox.all(COPY)).toEqual([]);
      expect(JSON.stringify([...inbox.records])).not.toContain(TEXT);
    };
    await gone();
    expect(await app.call(inbox, 'getReceivedCopy', { uri: copy.uri })).toEqual(
      failure('CopyNotFound'),
    );
    const fetches = ana.fetches;

    await inbox.receive(ana, notice(uri, 'n1'));
    // Also after the notice ID was forgotten: the stored notice still tells.
    inbox.layer.forgetNoticeIds();
    await inbox.receive(ana, notice(uri, 'n1'));
    await inbox.checkShared(ana);
    expect(ana.fetches).toBe(fetches);
    await gone();

    // A new notice carries no CID, so the version is fetched and then dropped.
    await inbox.receive(ana, notice(uri, 'n2', 'updated'));
    expect(ana.fetches).toBe(fetches + 1);
    await gone();

    expect(body(await remove())).toEqual({ uri: copy.uri });
    expect(inbox.all(MARKER)).toHaveLength(1);
  });

  it('removes one version, and a new one arrives as usual', async () => {
    const { inbox, app, ana, uri, copy, copies } = await withCopy();
    ana.write(MESSAGE, '3lab7x', 'It is cancelled.');
    await inbox.receive(ana, notice(uri, 'n2', 'updated'));
    expect(await copies()).toHaveLength(2);

    body(await app.call(inbox, 'deleteReceivedCopy', { uri: copy.uri }));
    const left = await copies();
    expect(left).toHaveLength(1);
    expect(left[0]?.cid).not.toBe(copy.cid);

    ana.write(MESSAGE, '3lab7x', 'It is booked again.');
    await inbox.receive(ana, notice(uri, 'n3', 'updated'));
    expect(await copies()).toHaveLength(2);
  });

  it('keeps one record for a version that arrives twice, also after "deleted"', async () => {
    const { inbox, ana, uri, copies } = await withCopy();
    await inbox.receive(ana, notice(uri, 'n2', 'updated'));
    await inbox.receive(ana, notice(uri, 'n3', 'deleted'));
    await inbox.receive(ana, notice(uri, 'n4', 'unshared'));
    expect(await copies()).toHaveLength(1);
  });
});

describe('access', () => {
  const calls = (did: string, uri: string) =>
    [
      ['listNotices', {}],
      ['listReceivedCopies', {}],
      ['getReceivedCopy', { uri }],
      ['listSenders', {}],
      ['getSenderRule', {}],
      ['setSender', { did, decision: 'blocked' }],
      ['setSenderRule', { enabled: true }],
      ['deleteReceivedCopy', { uri }],
    ] as const;

  async function expectForbidden(
    app: App,
    inbox: Inbox,
    did: string,
    uri: string,
    options: { token?: false } = {},
  ) {
    for (const [name, input] of calls(did, uri)) {
      expect(await app.call(inbox, name, input, options), name).toEqual(forbidden);
    }
  }

  it('does not let an app with only inboxRead delete or manage', async () => {
    const { inbox, ana, copy } = await withCopy();
    const reader = await App.create('did:web:reader.example');
    inbox.approve(reader, ['inboxRead'], [MESSAGE]);
    const before = JSON.stringify([...inbox.records]);
    for (const [name, input] of calls(ana.did, copy.uri).slice(5)) {
      expect(await reader.call(inbox, name, input), name).toEqual(forbidden);
    }
    expect(JSON.stringify([...inbox.records])).toBe(before);
    body(await reader.call(inbox, 'getReceivedCopy', { uri: copy.uri }));
  });

  it('opens nothing to an app with only a grant on messages', async () => {
    const { inbox, ana, copy } = await withCopy();
    const granted = await App.create('did:web:notes.example');
    inbox.approve(granted, [], [MESSAGE]);
    await expectForbidden(granted, inbox, ana.did, copy.uri);
  });

  it('answers everyone else alike: another account, the owner, no or a bad token', async () => {
    const { inbox, app, ana, copy } = await withCopy();
    const other = await App.create('did:plc:cyn');
    const owner = await App.create(BEN);
    for (const caller of [other, owner]) {
      await expectForbidden(caller, inbox, ana.did, copy.uri);
    }
    await expectForbidden(app, inbox, ana.did, copy.uri, { token: false });
    // Signed with a key that is not the app's.
    const thief = await App.create(app.did);
    await expectForbidden(thief, inbox, ana.did, copy.uri);
  });

  it('keeps to the approved types', async () => {
    const { inbox, app, ana, copy, copies, notices } = await withCopy();
    await inbox.receive(ana, notice(ana.write(TASK, '3lab2c', TEXT), 'n2'));
    expect(inbox.all(COPY)).toHaveLength(2);
    expect(await copies()).toEqual([copy]);
    expect(await notices()).toHaveLength(1);
    const task = inbox.all(COPY)[1]?.[0] as string;
    expect(await app.call(inbox, 'getReceivedCopy', { uri: task })).toEqual(
      failure('CopyNotFound'),
    );
    expect(await app.call(inbox, 'deleteReceivedCopy', { uri: task })).toEqual(forbidden);
    expect(inbox.all(COPY)).toHaveLength(2);
  });

  it('answers AccountUnavailable while the imported permission waits', async () => {
    const { inbox, app, ana, copy } = await withCopy();
    inbox.waiting.add(app.did);
    for (const [name, input] of calls(ana.did, copy.uri)) {
      expect(await app.call(inbox, name, input), name).toEqual(failure('AccountUnavailable'));
    }
  });

  it('stops the procedures, not the queries, after a confirmed move', async () => {
    const { inbox, app, ana, copy, copies } = await withCopy();
    inbox.moves = [
      {
        moveId: 'q3J9fH2kLmN8pQrS5tUvWx',
        manifestCid: copy.cid,
        state: 'open',
        changed: false,
        hold: { newService: 'did:web:new.example#entity_layer', heldUntil: NOW.toISOString() },
      },
    ];
    const before = JSON.stringify([...inbox.records]);
    for (const [name, input] of calls(ana.did, copy.uri).slice(5)) {
      expect(await app.call(inbox, name, input), name).toEqual(failure('AccountUnavailable'));
    }
    expect(JSON.stringify([...inbox.records])).toBe(before);
    expect(await copies()).toHaveLength(1);
  });
});
