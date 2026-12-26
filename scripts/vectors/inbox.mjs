// Vectors of the inbox rules and records. Writes the expected values by hand,
// so that the package's tests compare two paths. The signed bundle is that of
// the signed copy vectors.
import { bundles } from './signed-copy.mjs';

// Written in one piece, so that `set-namespace` renames them.
const METHODS = {
  'org.example.layer.listNotices': 'inboxRead',
  'org.example.layer.listReceivedCopies': 'inboxRead',
  'org.example.layer.getReceivedCopy': 'inboxRead',
  'org.example.layer.listSenders': 'inboxRead',
  'org.example.layer.getSenderRule': 'inboxRead',
  'org.example.layer.setSender': 'inboxManage',
  'org.example.layer.setSenderRule': 'inboxManage',
  'org.example.layer.deleteReceivedCopy': 'inboxDelete',
};
const GRANT = 'org.example.layer.grant';
const NOTICE = 'org.example.layer.notice';
const MARKER = 'org.example.layer.deletedMarker';
const COPY = 'org.example.layer.receivedCopy';
const DECISION = 'org.example.layer.senderDecision';
const RULE = 'org.example.layer.senderRule';
const MESSAGE = 'org.example.message';
const TASK = 'org.example.task';

const OWNER = 'did:plc:ben';
const SENDER = 'did:plc:ana';
const TIME = '2026-12-23T10:07:00Z';
const LATER = '2026-12-23T10:07:01Z';
const NOW = '2026-12-25T10:00:00Z';
const CID = 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4';
const ITEM = `entity://${SENDER}/${MESSAGE}/3lab7x`;

/** @param {unknown} value */
const file = (value) => `${JSON.stringify(value, null, 2)}\n`;

function permissions() {
  return Object.entries(METHODS).flatMap(([method, needed]) =>
    [[], ['inboxRead'], ['inboxManage'], ['inboxDelete']].map((held) => ({
      name: `${method.split('.').at(-1)} with ${held[0] ?? 'no permission'}`,
      method,
      permissions: held,
      expected: held.includes(needed),
    })),
  );
}

function types() {
  /** @param {object} changes */
  const grant = (changes) => ({
    $type: GRANT,
    audience: 'did:web:mail.example',
    access: 'read',
    createdAt: '2026-12-01T00:00:00Z',
    ...changes,
  });
  /**
   * @param {string} name
   * @param {object[]} grants
   * @param {string[]} expected
   */
  const given = (name, grants, expected) => ({ name, owner: OWNER, now: NOW, grants, expected });
  return [
    given('no grant', [], []),
    given('one type', [grant({ collections: [MESSAGE] })], [MESSAGE]),
    given(
      'two grants, each type once',
      [grant({ collections: [MESSAGE] }), grant({ collections: [MESSAGE, TASK], access: 'write' })],
      [MESSAGE, TASK],
    ),
    given('expired grant', [grant({ collections: [MESSAGE], expiresAt: NOW })], []),
    given('unknown access', [grant({ collections: [MESSAGE], access: 'own' })], []),
    given('grant on a type of the layer', [grant({ collections: [COPY] })], []),
    given('grant on single items', [grant({ items: [`entity://${OWNER}/${TASK}/3lab2c`] })], []),
  ];
}

function placement() {
  /**
   * @param {string | undefined} decision
   * @param {boolean} ruleOn
   * @param {boolean} vouched
   * @param {string} expected
   */
  const given = (decision, ruleOn, vouched, expected) => ({
    name: `${decision ?? 'no decision'}, rule ${ruleOn ? 'on' : 'off'}, ${vouched ? '' : 'not '}vouched`,
    ...(decision === undefined ? {} : { decision }),
    ruleOn,
    vouched,
    expected,
  });
  const decided = [
    ['accepted', 'inbox'],
    ['declined', 'requests'],
    ['blocked', 'drop'],
    ['muted', 'requests'],
  ];
  return [
    given(undefined, false, false, 'requests'),
    given(undefined, false, true, 'requests'),
    given(undefined, true, false, 'requests'),
    given(undefined, true, true, 'inbox'),
    ...decided.flatMap(([decision, expected = '']) => [
      given(decision, false, false, expected),
      given(decision, true, true, expected),
    ]),
  ];
}

function requests() {
  /**
   * @param {string} name
   * @param {string} receivedAt
   * @param {string | undefined} decision Made at `TIME`.
   * @param {boolean} expected
   */
  const given = (name, receivedAt, decision, expected) => ({
    name,
    receivedAt,
    ...(decision === undefined ? {} : { decision: { decision, decidedAt: TIME } }),
    expected,
  });
  return [
    given('no decision', TIME, undefined, true),
    given('blocked, before the decision', TIME, 'blocked', false),
    given('blocked, after the decision', LATER, 'blocked', false),
    given('declined, at the time of the decision', TIME, 'declined', false),
    given('declined, after the decision', LATER, 'declined', true),
    given('unknown decision', TIME, 'muted', true),
  ];
}

function addresses() {
  /**
   * @param {string} name
   * @param {string} uri
   * @param {boolean} [expected]
   */
  const given = (name, uri, expected = false) => ({ name, uri, owner: OWNER, expected });
  return [
    given('received copy of the owner', `entity://${OWNER}/${COPY}/3lab9c`, true),
    given('copy of another owner', `entity://${SENDER}/${COPY}/3lab9c`),
    given('item of another type', `entity://${OWNER}/${MESSAGE}/3lab9c`),
    given('at:// address', `at://${OWNER}/${COPY}/3lab9c`),
    given('address without a key', `entity://${OWNER}/${COPY}`),
  ];
}

/**
 * Cases of a record that only its schema checks.
 *
 * @param {Record<string, unknown>} record
 * @param {[string, object][]} wrong Changes that make it refused.
 */
function bySchema(record, wrong) {
  return [
    { name: 'its fields', record, expected: true },
    ...wrong.map(([name, changes]) => ({
      name,
      record: { ...record, ...changes },
      expected: false,
    })),
  ];
}

/**
 * Cases of a record that may keep no content.
 *
 * @param {Record<string, unknown>} record
 * @param {[string, object][]} wrong Changes that make it refused.
 */
function closed(record, wrong) {
  return [
    { name: 'its fields only', record, expected: true },
    ...[
      .../** @type {[string, object][]} */ ([
        ['a subject', { subject: 'Venue' }],
        ['a text', { text: 'It is booked.' }],
        ['another $type', { $type: GRANT }],
      ]),
      ...wrong,
    ].map(([name, changes]) => ({ name, record: { ...record, ...changes }, expected: false })),
  ];
}

export async function generate() {
  const notice = {
    $type: NOTICE,
    sender: SENDER,
    event: 'shared',
    uri: ITEM,
    collection: MESSAGE,
    noticeId: '01JFTB3K5D',
    receivedAt: TIME,
    folder: 'requests',
  };
  const marker = { $type: MARKER, uri: ITEM, cid: CID, deletedAt: TIME };
  const [first] = (await bundles()).cases;
  return {
    'cases.json': file({
      permissions: permissions(),
      types: types(),
      placement: placement(),
      requests: requests(),
      addresses: addresses(),
      notices: closed(notice, [
        ['item of another account', { sender: OWNER }],
        ['another collection', { collection: TASK }],
        ['content as noticeId', { noticeId: 'It is booked.' }],
      ]),
      markers: closed(marker, [['a cid that is none', { cid: 'x' }]]),
      decisions: bySchema({ $type: DECISION, did: SENDER, decision: 'accepted', decidedAt: TIME }, [
        ['a handle as did', { did: 'ana.example' }],
        ['no time', { decidedAt: undefined }],
      ]),
      senderRules: bySchema({ $type: RULE, enabled: true, updatedAt: TIME }, [
        ['text as enabled', { enabled: 'yes' }],
        ['no enabled', { enabled: undefined }],
      ]),
    }),
    'received-copy.json': file({ $type: COPY, bundle: first?.bundle }),
  };
}
