// Imported by path, so this tests the source and needs no build of dist/.
import { describe, expect, it } from 'vitest';
import { $type as ENTRY } from '../src/generated/community/lexicon/app/entry.defs.js';
import { $type as PROFILE } from '../src/generated/community/lexicon/app/profile.defs.js';
import { $type as SERVICE } from '../src/generated/org/example/registry/service.defs.js';
import { checkServiceRecord, isServiceResultConsistent } from '../src/registry.js';

type Result = Parameters<typeof isServiceResultConsistent>[0];

const account = 'did:plc:abcdefghijklmnopqrstuvwx';
const other = 'did:plc:zyxwvutsrqponmlkjihgfedc';
const uri = `at://${account}/${SERVICE}/3lab2c`;
const cid = 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4';

const record = {
  $type: SERVICE,
  app: `at://${account}/${PROFILE}/self`,
  kind: 'layer',
  url: 'https://layer.example/',
  service: 'did:web:layer.example#entity_layer',
  createdAt: '2026-12-24T10:00:00Z',
};
/** The record with some fields replaced; `undefined` leaves a field out. */
const changed = (fields: Record<string, unknown>) =>
  JSON.parse(JSON.stringify({ ...record, ...fields })) as unknown;

describe('checkServiceRecord', () => {
  it.each([
    ['the record of a layer', {}],
    ['a blog', { kind: 'blog', service: undefined }],
    ['an unknown kind', { kind: 'calendar', service: undefined }],
    ['an app entry', { app: `at://${account}/${ENTRY}/3lab2d` }],
    ['a did:plc service', { service: `${account}#entity_layer` }],
  ])('accepts %s', (_case, fields) => {
    expect(checkServiceRecord(changed(fields), account)).toBe('valid');
  });

  it.each([
    ['no app', { app: undefined }, 'malformed'],
    ['no kind', { kind: undefined }, 'malformed'],
    ['no url', { url: undefined }, 'malformed'],
    ['an app in another account', { app: `at://${other}/${PROFILE}/self` }, 'app-account'],
    ['a handle as authority', { app: `at://layer.example/${PROFILE}/self` }, 'app-account'],
    ['an app of another type', { app: `at://${account}/${SERVICE}/3lab2c` }, 'app-type'],
    ['an app without a record key', { app: `at://${account}/${PROFILE}` }, 'app-type'],
    ['a part after the record key', { app: `at://${account}/${PROFILE}/self/a` }, 'malformed'],
    ['an http address', { url: 'http://layer.example/' }, 'url'],
    ['a layer without a service', { service: undefined }, 'service'],
    ['a service without an ID', { service: 'did:web:layer.example' }, 'service'],
    ['a service that is no DID', { service: 'layer.example#entity_layer' }, 'service'],
    ['a blog with a service', { kind: 'blog' }, 'service'],
  ])('refuses %s', (_case, fields, reason) => {
    expect(checkServiceRecord(changed(fields), account)).toBe(reason);
  });

  it('refuses an account that is no DID', () => {
    expect(checkServiceRecord(record, 'layer.example')).toBe('malformed');
  });
});

const app = {
  $type: PROFILE,
  name: 'Example layer',
  links: [{ uri: 'https://layer.example/' }],
  createdAt: '2026-12-24T10:00:00Z',
};
const active = {
  cid,
  record,
  appCid: cid,
  app,
  host: 'layer.example',
  proof: 'file',
  checkedAt: '2026-12-25T10:00:00Z',
};
const check = (fields: Record<string, unknown>) =>
  isServiceResultConsistent({ uri, ...fields } as unknown as Result);
const shown = (part: Record<string, unknown>) =>
  check({ status: 'active', active: { ...active, ...part } });

describe('isServiceResultConsistent', () => {
  it.each([
    ['an active result with its content', { status: 'active', active }],
    ['a status alone', { status: 'invalid' }],
    ['a hidden result with a reason', { status: 'hidden', reason: 'spam' }],
    ['an unknown extra field', { status: 'hidden', seenAt: '2026-12-25T10:00:00Z' }],
  ])('accepts %s', (_case, fields) => {
    expect(check(fields)).toBe(true);
  });

  it.each([
    ['a hidden result with the active part', { status: 'hidden', active }],
    ['a hidden result with the app', { status: 'hidden', app }],
    ['a deleted result with the record', { status: 'deleted', record }],
    ['an unknown status with the host', { status: 'paused', host: 'layer.example' }],
    ['an active result without the active part', { status: 'active' }],
    ['an active result with a reason', { status: 'active', active, reason: 'spam' }],
  ])('refuses %s', (_case, fields) => {
    expect(check(fields)).toBe(false);
  });

  it.each([
    ['a record that fails the rules', { record: changed({ url: 'http://layer.example/' }) }],
    [
      'the record of another account',
      { record: changed({ app: `at://${other}/${PROFILE}/self` }) },
    ],
    ['an app of another type than named', { app: { ...app, $type: ENTRY } }],
    ['an app that is not valid', { app: { $type: PROFILE, name: 'Example layer' } }],
    ['a wrong host', { host: 'other.example' }],
    ['a parent domain as host', { host: 'example' }],
    ['account indicators', { app: { ...app, accountIndicators: [{ collection: SERVICE }] } }],
  ])('refuses %s', (_case, part) => {
    expect(shown(part)).toBe(false);
  });
});
