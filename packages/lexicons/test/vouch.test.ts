import { describe, expect, it } from 'vitest';
import { $type as ACCEPT } from '../src/generated/org/example/vouch/accept.defs.js';
import { $type as PERSON } from '../src/generated/org/example/vouch/person.defs.js';
import { checkVouch, vouchExpiryLimit } from '../src/vouch.js';

const cid = 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4';
const otherCid = 'bafyreiewetasitknzuxzms47yukcszscorshgybgpznpd4bwfuigexyexe';
const uri = `at://did:plc:ana/${PERSON}/3lab2c2222222`;
const now = new Date('2027-01-01T00:00:00Z');

type Vouch = Parameters<typeof checkVouch>[0];
type Acceptance = Parameters<typeof checkVouch>[1][number];

const vouch = (record: Partial<Vouch['record']> = {}, address = uri): Vouch => ({
  uri: address,
  cid,
  record: {
    $type: PERSON,
    subject: 'did:plc:ben',
    basis: 'in-person',
    createdAt: '2026-12-23T10:00:00Z',
    expiresAt: '2027-12-23T10:00:00Z',
    ...record,
  } as Vouch['record'],
});

const acceptance = (account = 'did:plc:ben', version = cid, address = uri): Acceptance => ({
  uri: `at://${account}/${ACCEPT}/3lab2c3333333`,
  record: {
    $type: ACCEPT,
    vouch: { uri: address, cid: version },
    createdAt: '2026-12-23T11:00:00Z',
  } as Acceptance['record'],
});

const check = (record: Partial<Vouch['record']> = {}, at = now) =>
  checkVouch(vouch(record), [acceptance()], at);

describe('checkVouch', () => {
  it('counts an accepted vouch', () => {
    expect(check()).toBe('valid');
  });

  it('finds the right acceptance among others', () => {
    const others = [acceptance('did:plc:cleo'), acceptance('did:plc:ben', otherCid)];
    expect(checkVouch(vouch(), [...others, acceptance()], now)).toBe('valid');
  });

  it.each(['2027-12-23T10:00:00Z', '2028-01-01T00:00:00Z'])('has expired at %s', (at) => {
    expect(check({}, new Date(at))).toBe('expired');
  });

  it('has not expired a millisecond before', () => {
    expect(check({}, new Date('2027-12-23T09:59:59.999Z'))).toBe('valid');
  });

  it('refuses 13 months', () => {
    expect(check({ expiresAt: '2028-01-23T10:00:00Z' })).toBe('too-long');
  });

  it('allows exactly one year and no more, also with a time zone', () => {
    expect(check({ expiresAt: '2027-12-23T11:00:00+01:00' })).toBe('valid');
    expect(check({ expiresAt: '2027-12-23T10:00:00.001Z' })).toBe('too-long');
  });

  it('ends a year from 29 February on 28 February', () => {
    const createdAt = '2028-02-29T10:00:00Z';
    const at = new Date('2028-03-01T00:00:00Z');
    expect(check({ createdAt, expiresAt: '2029-02-28T10:00:00Z' }, at)).toBe('valid');
    expect(check({ createdAt, expiresAt: '2029-02-28T10:00:01Z' }, at)).toBe('too-long');
  });

  it('allows a clock that is up to 5 minutes ahead', () => {
    const expiresAt = '2027-12-23T10:00:00Z';
    expect(check({ createdAt: '2027-01-01T00:05:00Z', expiresAt })).toBe('valid');
    expect(check({ createdAt: '2027-01-01T00:05:00.001Z', expiresAt })).toBe('not-yet-valid');
  });

  it('refuses a vouch dated a year ahead', () => {
    const dates = { createdAt: '2028-01-01T00:00:00Z', expiresAt: '2029-01-01T00:00:00Z' } as const;
    expect(check(dates)).toBe('not-yet-valid');
  });

  it('needs an acceptance', () => {
    expect(checkVouch(vouch(), [], now)).toBe('not-accepted');
  });

  it.each([
    ['of an older version', acceptance('did:plc:ben', otherCid)],
    ['in another account', acceptance('did:plc:cleo')],
    ['of another vouch', acceptance('did:plc:ben', cid, `${uri}x`)],
    ['that is no acceptance record', { ...acceptance(), uri }],
  ])('does not count an acceptance %s', (_case, wrong) => {
    expect(checkVouch(vouch(), [wrong], now)).toBe('not-accepted');
  });

  it('refuses a vouch for its own author, even with an acceptance', () => {
    const own = vouch({ subject: 'did:plc:ana' });
    expect(checkVouch(own, [acceptance('did:plc:ana')], now)).toBe('self-vouch');
  });

  it.each([
    ['an address by handle', vouch({}, `at://ana.example.com/${PERSON}/3lab2c2222222`)],
    ['an address of another type', vouch({}, `at://did:plc:ana/${ACCEPT}/3lab2c2222222`)],
    ['no expiry', vouch({ expiresAt: undefined })],
    ['a date without a time', vouch({ createdAt: '2026-12-23' as never })],
    ['no subject', vouch({ subject: undefined })],
  ])('calls %s malformed', (_case, wrong) => {
    expect(checkVouch(wrong, [acceptance()], now)).toBe('malformed');
  });
});

describe('vouchExpiryLimit', () => {
  it.each([
    ['2026-12-23T10:00:00Z', '2027-12-23T10:00:00.000Z'],
    ['2028-02-29T10:00:00Z', '2029-02-28T10:00:00.000Z'],
    ['2027-02-28T10:00:00Z', '2028-02-28T10:00:00.000Z'],
    ['2027-01-01T00:30:00+01:00', '2027-12-31T23:30:00.000Z'],
  ])('is a year after %s', (createdAt, limit) => {
    expect(vouchExpiryLimit(createdAt)).toBe(limit);
  });

  it('refuses a text that is no datetime', () => {
    expect(() => vouchExpiryLimit('next year')).toThrow(TypeError);
  });
});
