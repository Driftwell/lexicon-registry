// Vectors of the mail records. The expected results are written by hand.
import { jsonToLex } from '@atproto/lex';
import { cidForLex } from '@atproto/lex-cbor';

// Written in one piece, so that `set-namespace` renames them and computes again.
const MESSAGE = 'org.example.message';
const SENT = 'org.example.mail.sent';
const STATE = 'org.example.mail.state';

const ANA = 'did:plc:ana';
const BEN = 'did:plc:ben';
const NOW = '2026-12-23T10:05:00Z';
const URI = `entity://${ANA}/${MESSAGE}/3lab7x`;

/** @param {number} count */
const dids = (count, from = 0) =>
  Array.from({ length: count }, (_, index) => `did:web:r${from + index}.example`);

/** @param {Record<string, unknown>} value */
const without = (value, /** @type {string} */ name) =>
  Object.fromEntries(Object.entries(value).filter(([key]) => key !== name));

const message = {
  $type: MESSAGE,
  to: [BEN],
  subject: 'Venue',
  text: 'It is booked.',
  createdAt: NOW,
};

export async function generate() {
  const cid = (
    await cidForLex(/** @type {any} */ (jsonToLex(message, { strict: true })))
  ).toString();
  const ref = { uri: URI, cid };
  const recipient = { did: BEN, role: 'to', requestId: '01JFTB3K5E', state: 'sending' };
  const sent = {
    $type: SENT,
    messageCid: cid,
    requestId: '01JFTB3K5D',
    recipients: [recipient],
    createdAt: NOW,
    updatedAt: NOW,
  };
  const state = { $type: STATE, message: ref, read: true, archived: false, updatedAt: NOW };

  /**
   * @param {string} type
   * @param {string} name
   * @param {object} record
   * @param {string} [check]
   * @param {string} [reason] Absent for a valid case.
   */
  const given = (type, name, record, check = 'valid', reason) => ({
    name,
    type,
    record,
    check,
    ...(reason === undefined ? {} : { reason }),
  });
  /**
   * @param {string} name
   * @param {object} changes
   * @param {string} [check]
   * @param {string} [reason]
   */
  const m = (name, changes, check, reason) =>
    given(MESSAGE, name, { ...message, ...changes }, check, reason);
  /**
   * @param {string} name
   * @param {object} changes
   * @param {string} [check]
   * @param {string} [reason]
   */
  const s = (name, changes, check, reason) =>
    given(SENT, name, { ...sent, ...changes }, check, reason);
  /** @param {number} count */
  const recipients = (count) =>
    dids(count).map((did, index) => ({ ...recipient, did, requestId: `share-${index}` }));

  // The schema library takes such an object for a link, and would read it as text.
  const link = { '/': 1, bytes: 1 };
  const notText = 'an object is not text';

  const share = {
    requestId: '01JFTB3K5F',
    operation: 'share',
    grant: { audience: BEN, access: 'read', copy: 'delivered' },
  };
  /** @param {string} type */
  const shareOf = (type) => ({ ...share, item: `entity://${ANA}/${type}/3lab7x` });

  const cases = [
    m('To only', {}),
    m('To and Cc', { cc: ['did:plc:cyn'] }),
    m('Bcc only', { to: [] }),
    m('reply', { reply: { root: ref, parent: ref } }),
    m('50 recipients in to', { to: dids(50) }),
    m('51 recipients in to', { to: dids(51) }, 'too-many-recipients', 'more than 50 recipients'),
    m('50 recipients in cc', { to: [], cc: dids(50) }),
    m(
      '51 recipients in cc',
      { to: [], cc: dids(51) },
      'too-many-recipients',
      'more than 50 recipients',
    ),
    m('50 recipients in to and cc', { to: dids(30), cc: dids(20, 30) }),
    m(
      '51 recipients in to and cc',
      { to: dids(30), cc: dids(21, 30) },
      'too-many-recipients',
      'more than 50 recipients',
    ),
    m('subject of 300 graphemes', { subject: 'é'.repeat(300) }),
    m(
      'subject of 301 graphemes',
      { subject: 'a'.repeat(301) },
      'malformed',
      'the subject has more than 300 graphemes',
    ),
    // One grapheme of 25 bytes, 120 times.
    m('subject of 3000 bytes', { subject: '👨‍👩‍👧‍👦'.repeat(120) }),
    m(
      'subject of 3001 bytes',
      { subject: `${'👨‍👩‍👧‍👦'.repeat(120)}a` },
      'malformed',
      'the subject has more than 3000 bytes',
    ),
    m('text of 100000 bytes', { text: 'é'.repeat(50_000) }),
    m(
      'text of 100001 bytes',
      { text: `${'é'.repeat(50_000)}a` },
      'malformed',
      'the text has more than 100000 bytes',
    ),
    m('handle in to', { to: ['ben.example'] }, 'malformed', 'a recipient is a DID, not a handle'),
    m('bcc field', { bcc: ['did:plc:cyn'] }, 'unknown-field', 'a message has no bcc field'),
    m('recipient count', { recipientCount: 2 }, 'unknown-field', 'it hints at Bcc'),
    m(
      'unknown field in a reply',
      { reply: { root: ref, parent: { ...ref, bcc: BEN } } },
      'unknown-field',
      'a reference has only uri and cid',
    ),
    m(
      'reply to a public record',
      { reply: { root: ref, parent: { uri: `at://${ANA}/${MESSAGE}/3lab7x`, cid } } },
      'malformed',
      'a reply names entity:// addresses',
    ),
    given(MESSAGE, 'without to', without(message, 'to'), 'malformed', 'to is required'),

    s('send record without messageUri', {}),
    s('send record with messageUri', { messageUri: URI }),
    s('a Bcc recipient', { recipients: [{ ...recipient, role: 'bcc' }] }),
    s('50 recipients', { recipients: recipients(50) }),
    s(
      '51 recipients',
      { recipients: recipients(51) },
      'too-many-recipients',
      'more than 50 recipients',
    ),
    s('no recipient', { recipients: [] }, 'malformed', 'at least one recipient'),
    s(
      'unknown role',
      { recipients: [{ ...recipient, role: 'from' }] },
      'malformed',
      'a role is to, cc or bcc',
    ),
    s(
      'unknown state',
      { recipients: [{ ...recipient, state: 'read' }] },
      'malformed',
      'not a state of a delivery',
    ),
    s(
      'messageUri that is no private address',
      { messageUri: `at://${ANA}/${MESSAGE}/3lab7x` },
      'malformed',
      'the message is a private item',
    ),

    given(STATE, 'state', state),
    given(STATE, 'state without read', without(state, 'read'), 'malformed', 'read is required'),
    given(
      STATE,
      'state of a public record',
      { ...state, message: { uri: `at://${ANA}/${MESSAGE}/3lab7x`, cid } },
      'malformed',
      'the message is a private item',
    ),

    m('object as text', { text: link }, 'malformed', notText),
    m(
      'object with a bcc list as subject',
      { subject: { ...link, bcc: [BEN] } },
      'malformed',
      notText,
    ),
    m(
      'object with a toString member as text',
      { text: { ...link, toString: 1 } },
      'malformed',
      notText,
    ),
    s('object as requestId of a send record', { requestId: link }, 'malformed', notText),
    given(
      STATE,
      'object as updatedAt of a state',
      { ...state, updatedAt: link },
      'malformed',
      notText,
    ),
  ];

  const value = {
    cases,
    checkShare: [
      { name: 'share of a message', input: shareOf(MESSAGE), check: 'valid' },
      { name: 'share of a send record', input: shareOf(SENT), check: 'never-shared' },
      { name: 'share of a message state', input: shareOf(STATE), check: 'never-shared' },
    ],
  };
  return { 'cases.json': `${JSON.stringify(value, null, 2)}\n` };
}
