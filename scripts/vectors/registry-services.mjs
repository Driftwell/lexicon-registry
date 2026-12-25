// Vectors of the service listings: every example of their Lexicons, the cases
// that only a rule function refuses, and app records of the community types.
import { join } from 'node:path';
import { exampleCases, examples, testCase } from '../lib/example-cases.mjs';
import { readJson } from '../lib/lexicons.mjs';

// Written in one piece, so that `set-namespace` renames them.
const SERVICE = 'org.example.registry.service';
const SEARCH = 'org.example.registry.searchServices';
const GET = 'org.example.registry.getServices';
const DEFS = 'org.example.registry.defs';
const PROFILE = 'community.lexicon.app.profile';
const ENTRY = 'community.lexicon.app.entry';

const account = 'did:plc:abcdefghijklmnopqrstuvwx';
const other = 'did:plc:zyxwvutsrqponmlkjihgfedc';

/**
 * A service record with the account that holds it.
 *
 * @param {string} name
 * @param {Record<string, unknown>} value
 * @param {'schema' | 'rule'} [refusedBy]
 */
const recordCase = (name, value, refusedBy) => ({
  ...testCase(name, SERVICE, 'main', value, refusedBy),
  account,
});

function recordCases() {
  const layer = readJson(join(examples, SERVICE, 'valid/layer.json'));
  /** @param {Record<string, unknown>} fields `undefined` leaves a field out. */
  const changed = (fields) => JSON.parse(JSON.stringify({ ...layer, ...fields }));
  /**
   * @param {string} name
   * @param {Record<string, unknown>} fields
   */
  const refused = (name, fields) => recordCase(`rule: ${name}`, changed(fields), 'rule');

  return [
    ...exampleCases(SERVICE, { record: true }).map((found) => ({ ...found, account })),
    recordCase('rule: an unknown kind', changed({ kind: 'calendar', service: undefined })),
    refused('an app in another account', { app: `at://${other}/${PROFILE}/self` }),
    refused('a handle as authority of the app', { app: `at://layer.example/${PROFILE}/self` }),
    refused('an app of another type', { app: `at://${account}/${SERVICE}/3lab2c` }),
    refused('an app without a record key', { app: `at://${account}/${PROFILE}` }),
    refused('an http address', { url: 'http://layer.example/' }),
    refused('a layer without a service', { service: undefined }),
    refused('a service without a service ID', { service: 'did:web:layer.example' }),
    refused('a blog with a service', { kind: 'blog' }),
  ];
}

function appCases() {
  const link = (/** @type {string} */ path, /** @type {string} */ role) => ({
    uri: `https://layer.example/${path}`,
    role: `community.lexicon.app.defs#${role}`,
  });
  const profile = {
    $type: PROFILE,
    name: 'Example layer',
    description: 'Keeps private items for its users.',
    status: 'community.lexicon.app.defs#released',
    links: [
      link('', 'linkRoleWebsite'),
      link('privacy', 'linkRolePrivacyPolicy'),
      link('terms', 'linkRoleTermsOfService'),
    ],
    createdAt: '2026-12-24T10:00:00Z',
  };
  const unlinked = { ...profile, links: undefined };
  return [
    testCase('app: a profile with details', PROFILE, 'main', profile),
    testCase('app: an entry', ENTRY, 'main', { ...profile, $type: ENTRY }),
    testCase(
      'app: a profile without links',
      PROFILE,
      'main',
      JSON.parse(JSON.stringify(unlinked)),
      'schema',
    ),
  ];
}

function resultCases() {
  const uri = `at://${account}/${SERVICE}/3lab2c`;
  const { active } = readJson(join(examples, DEFS, 'valid/serviceResult/active.json'));

  /**
   * @param {string} name
   * @param {Record<string, unknown>} fields
   * @param {'rule'} [refusedBy]
   */
  const result = (name, fields, refusedBy) =>
    testCase(`rule: ${name}`, DEFS, 'serviceResult', { uri, ...fields }, refusedBy);
  /**
   * @param {string} name
   * @param {Record<string, unknown>} fields
   */
  const content = (name, fields) =>
    result(name, { status: 'active', active: { ...active, ...fields } }, 'rule');

  return [
    result('unknown extra field', { status: 'hidden', seenAt: '2026-12-25T10:00:00Z' }),
    result('hidden with the active part', { status: 'hidden', active }, 'rule'),
    result('hidden with the app', { status: 'hidden', app: active.app }, 'rule'),
    result('active without the active part', { status: 'active' }, 'rule'),
    result('active with a reason', { status: 'active', active, reason: 'spam' }, 'rule'),
    content('a wrong host', { host: 'other.example' }),
    content('an app of another type than the record names', {
      app: { ...active.app, $type: ENTRY },
    }),
    content('account indicators', {
      app: { ...active.app, accountIndicators: [{ collection: SERVICE }] },
    }),
  ];
}

export function generate() {
  const cases = [
    ...recordCases(),
    ...appCases(),
    ...exampleCases(SEARCH),
    ...exampleCases(GET),
    ...exampleCases(DEFS, { defs: ['serviceResult', 'activeService'] }),
    ...resultCases(),
  ];
  return { 'cases.json': `${JSON.stringify({ cases }, null, 2)}\n` };
}
