// Vectors of the validity of vouches: a time, a vouch, the acceptances read and
// the result. The CIDs are computed with the libraries directly, not with the
// package's code.
import { jsonToLex } from '@atproto/lex';
import { cidForLex } from '@atproto/lex-cbor';

const PERSON = 'org.example.vouch.person';
const ACCEPT = 'org.example.vouch.accept';

const voucher = 'did:plc:ana';
const subject = 'did:plc:ben';
const other = 'did:plc:cleo';
const vouchUri = `at://${voucher}/${PERSON}/3lab2c2222222`;

/** The vouch of the spec. */
const base = {
  $type: PERSON,
  subject,
  basis: 'in-person',
  createdAt: '2026-12-23T10:00:00Z',
  expiresAt: '2027-12-23T10:00:00Z',
};
const usual = '2027-01-01T00:00:00Z';

/** @param {Record<string, unknown>} record */
async function cidOf(record) {
  const value = /** @type {any} */ (jsonToLex(/** @type {any} */ (record), { strict: true }));
  return (await cidForLex(value)).toString();
}

/**
 * @param {string} account Where the acceptance is.
 * @param {{ uri: string, cid: string }} accepted
 */
const acceptance = (account, accepted) => ({
  uri: `at://${account}/${ACCEPT}/3lab2c3333333`,
  record: { $type: ACCEPT, vouch: accepted, createdAt: '2026-12-23T11:00:00Z' },
});

/**
 * One case. By default the vouch is accepted by its subject.
 *
 * @param {string} name
 * @param {string} result
 * @param {object} [options]
 * @param {Partial<typeof base>} [options.record] Fields that differ from the spec vouch.
 * @param {string} [options.now]
 * @param {(vouch: { uri: string, cid: string }) => unknown[] | Promise<unknown[]>} [options.acceptances]
 */
async function testCase(name, result, { record, now = usual, acceptances } = {}) {
  const value = { ...base, ...record };
  const vouch = { uri: vouchUri, cid: await cidOf(value) };
  return {
    name,
    now,
    vouch: { ...vouch, record: value },
    acceptances: acceptances ? await acceptances(vouch) : [acceptance(value.subject, vouch)],
    result,
  };
}

const leap = { createdAt: '2028-02-29T10:00:00Z' };
const afterLeap = '2028-03-01T00:00:00Z';

export async function generate() {
  const cases = await Promise.all([
    testCase('accepted vouch', 'valid'),
    testCase('a millisecond before it expires', 'valid', { now: '2027-12-23T09:59:59.999Z' }),
    testCase('at the time it expires', 'expired', { now: base.expiresAt }),
    testCase('after it expired', 'expired', { now: '2028-06-01T00:00:00Z' }),
    testCase('13 months', 'too-long', { record: { expiresAt: '2028-01-23T10:00:00Z' } }),
    testCase('a second more than a year', 'too-long', {
      record: { expiresAt: '2027-12-23T10:00:01Z' },
    }),
    testCase('a year from 29 February', 'valid', {
      record: { ...leap, expiresAt: '2029-02-28T10:00:00Z' },
      now: afterLeap,
    }),
    testCase('a second more than a year from 29 February', 'too-long', {
      record: { ...leap, expiresAt: '2029-02-28T10:00:01Z' },
      now: afterLeap,
    }),
    testCase('created 5 minutes ahead', 'valid', {
      record: { createdAt: '2027-01-01T00:05:00Z' },
    }),
    testCase('created more than 5 minutes ahead', 'not-yet-valid', {
      record: { createdAt: '2027-01-01T00:05:01Z' },
    }),
    testCase('dated a year ahead', 'not-yet-valid', {
      record: { createdAt: '2028-01-01T00:00:00Z', expiresAt: '2029-01-01T00:00:00Z' },
    }),
    testCase('no acceptance', 'not-accepted', { acceptances: () => [] }),
    testCase('acceptance of an older version', 'not-accepted', {
      acceptances: async (vouch) => [
        acceptance(subject, { uri: vouch.uri, cid: await cidOf({ ...base, basis: 'video-call' }) }),
      ],
    }),
    testCase('acceptance from another account', 'not-accepted', {
      acceptances: (vouch) => [acceptance(other, vouch)],
    }),
    testCase('the right acceptance after a wrong one', 'valid', {
      acceptances: (vouch) => [acceptance(other, vouch), acceptance(subject, vouch)],
    }),
    testCase('vouch for its own author', 'self-vouch', { record: { subject: voucher } }),
  ]);
  return { 'cases.json': `${JSON.stringify({ cases }, null, 2)}\n` };
}
