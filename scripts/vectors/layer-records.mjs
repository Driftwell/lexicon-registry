// Vectors of the layer records: reading a declaration, checking a grant, and
// which history records, suggestions and draft links hold no content. The keys
// and CIDs are made with the libraries directly, not with the package's code.
// The signatures show the shape only: they verify nothing.
import { P256Keypair } from '@atproto/crypto';
import { jsonToLex } from '@atproto/lex';
import { cidForLex } from '@atproto/lex-cbor';
import { createHash } from 'node:crypto';

// Written in one piece, so that `set-namespace` renames them.
const DECLARATION = 'org.example.layer.declaration';
const GRANT = 'org.example.layer.grant';
const CHANGE = 'org.example.layer.change';
const SUGGESTION = 'org.example.layer.suggestion';
const PENDING = 'org.example.layer.suggestion#pending';
const OUTCOME = 'org.example.layer.suggestion#outcome';
const PUBLICATION = 'org.example.layer.publication';
const TASK = 'org.example.task';

const owner = 'did:plc:ana';
const other = 'did:plc:ben';
const item = `entity://${owner}/${TASK}/3lab2c`;
const at = '2026-12-23T10:00:00Z';
const ended = '2027-03-01T00:00:00Z';

/** @param {Record<string, unknown>} record */
async function cidOf(record) {
  const value = /** @type {any} */ (jsonToLex(/** @type {any} */ (record), { strict: true }));
  return (await cidForLex(value)).toString();
}

/**
 * A key that anyone can derive from its phrase. For tests only: never accept it.
 *
 * @param {string} name
 */
const testKey = async (name) =>
  (
    await P256Keypair.import(createHash('sha256').update(`public test key: ${name}`).digest())
  ).did();

/** @param {string} key */
function declarations(key) {
  const base = {
    $type: DECLARATION,
    service: 'did:web:layer.example#entity_layer',
    keys: [{ key, validFrom: at }],
    createdAt: at,
  };
  const { service, ...rest } = base;
  const left = { ...rest, keys: [{ key, validFrom: at, validUntil: ended }], updatedAt: ended };
  const layer = {
    result: 'layer',
    service,
    did: 'did:web:layer.example',
    serviceId: 'entity_layer',
  };
  /**
   * @param {string} name
   * @param {object | undefined} record Left out when there is no declaration.
   * @param {object} reading
   */
  const read = (name, record, reading) => ({ name, ...(record && { record }), reading });
  /** @param {string} value */
  const invalid = (value) =>
    read(`service ${JSON.stringify(value)}`, { ...base, service: value }, { result: 'invalid' });
  return {
    cases: [
      read('with a service', base, layer),
      read('without a service', left, { result: 'no-layer' }),
      read('no declaration', undefined, { result: 'no-layer' }),
      invalid('https://layer.example'),
      invalid('did:web:layer.example'),
      invalid('did:web:layer.example#'),
      invalid('did:web:layer.example#a#b'),
      invalid('did:key:abc#entity_layer'),
      invalid('did:web:Layer.example#entity_layer'),
      invalid(''),
      read('no keys', { ...base, keys: [] }, { result: 'invalid' }),
    ],
    keys: [
      ['while it was valid', '2027-01-01T00:00:00Z', true],
      ['at validFrom', at, true],
      ['before validFrom', '2026-12-23T09:59:59.999Z', false],
      ['a millisecond before validUntil', '2027-02-28T23:59:59.999Z', true],
      ['at validUntil', ended, false],
    ].map(([name, time, found]) => ({
      name: `ended key, ${name}`,
      record: left,
      key,
      at: time,
      found,
    })),
  };
}

function grants() {
  const base = {
    $type: GRANT,
    audience: other,
    items: [item],
    access: 'write',
    operations: ['update'],
    fields: ['/status'],
    copy: 'cached',
    createdAt: '2026-12-23T10:05:00Z',
  };
  /** @param {string[]} names */
  const without = (...names) =>
    Object.fromEntries(Object.entries(base).filter(([name]) => !names.includes(name)));
  const noTarget = without('items');
  const plain = without('operations', 'fields', 'copy');
  const collections = { ...noTarget, fields: undefined, collections: [TASK] };
  const nothing = { access: 'none', operations: [], copy: 'live', fields: [] };
  const usual = { access: 'write', operations: ['update'], copy: 'cached', fields: ['/status'] };
  const defaults = { access: 'write', operations: ['update'], copy: 'cached' };
  /**
   * @param {string} name
   * @param {object} grant
   * @param {string} check
   * @param {object} [terms]
   * @param {string} [now]
   */
  const testCase = (name, grant, check, terms = nothing, now = '2027-01-01T00:00:00Z') => ({
    name,
    owner,
    now,
    grant: JSON.parse(JSON.stringify(grant)),
    check,
    terms,
  });
  const expiring = { ...base, expiresAt: ended };
  return {
    cases: [
      testCase('the grant of the spec', base, 'valid', usual),
      testCase('missing operations, copy and fields', plain, 'valid', defaults),
      testCase('every future task', { ...collections, operations: ['create'] }, 'valid', {
        ...defaults,
        operations: ['create'],
      }),
      testCase('a public record', { ...plain, items: [`at://${owner}/${TASK}/3lab2c`] }, 'valid', {
        ...defaults,
      }),
      testCase('both items and collections', { ...base, collections: [TASK] }, 'target'),
      testCase('neither items nor collections', noTarget, 'target'),
      testCase(
        'create without collections',
        { ...base, operations: ['create'] },
        'create-without-collections',
      ),
      testCase('a grant on the grant type', { ...collections, collections: [GRANT] }, 'layer-type'),
      testCase(
        'an item that is a grant',
        { ...base, items: [`entity://${owner}/${GRANT}/3lab2c`] },
        'layer-type',
      ),
      testCase(
        'an item of another owner',
        { ...base, items: [item, `entity://${other}/${TASK}/3lab2c`] },
        'other-owner',
      ),
      testCase('an item that is no address', { ...base, items: ['entity:x'] }, 'malformed'),
      testCase('unknown access', { ...base, access: 'admin' }, 'valid'),
      testCase('read has no operations', { ...base, access: 'read' }, 'valid', {
        ...usual,
        access: 'read',
        operations: [],
      }),
      testCase('suggest is narrowed too', { ...plain, access: 'suggest' }, 'valid', {
        ...defaults,
        access: 'suggest',
      }),
      testCase('only unknown operations', { ...base, operations: ['purge'] }, 'valid', {
        ...usual,
        operations: [],
      }),
      testCase('unknown copy mode', { ...base, copy: 'forever' }, 'valid', {
        ...usual,
        copy: 'live',
      }),
      testCase('an empty list of fields', { ...base, fields: [] }, 'valid', {
        ...usual,
        fields: [],
      }),
      testCase(
        'a millisecond before it expires',
        expiring,
        'valid',
        usual,
        '2027-02-28T23:59:59.999Z',
      ),
      testCase('expired', expiring, 'valid', nothing, ended),
    ],
  };
}

/** @param {string} key */
async function records(key) {
  const baseCid = await cidOf({ $type: TASK, title: 'Book the venue', createdAt: at });
  const resultCid = await cidOf({
    $type: TASK,
    title: 'Book the venue',
    status: 'done',
    createdAt: at,
  });
  const sig = { key, value: 'A'.repeat(86) };
  const grant = { audience: other, access: 'read', copy: 'delivered', expiresAt: ended };
  const content = [
    ['a patch', { patch: '[]' }],
    ['a record', { record: { title: 'x' } }],
    ['a message', { message: 'Venue confirmed' }],
  ];

  const request = { item, author: other, requestId: '01JFTB3K5D', createdAt: at };
  const update = {
    $type: CHANGE,
    ...request,
    operation: 'update',
    baseCid,
    resultCid,
    changedFields: ['status'],
    sig,
  };
  const create = {
    $type: CHANGE,
    ...request,
    operation: 'create',
    resultCid,
    changedFields: ['title'],
  };
  const remove = { $type: CHANGE, ...request, operation: 'delete', baseCid };
  const share = {
    $type: CHANGE,
    ...request,
    operation: 'share',
    grantUri: `entity://${owner}/${GRANT}/3lab2c`,
    grant,
    sig,
  };

  const waiting = {
    $type: SUGGESTION,
    requester: other,
    requestId: '01JFTB3K5D',
    createdAt: at,
  };
  const patch = '[{"op":"replace","path":"/status","value":"done"}]';
  const pendingUpdate = {
    ...waiting,
    operation: 'update',
    item,
    baseCid,
    resultCid,
    status: { $type: PENDING, patch, message: 'Venue confirmed', sig },
  };
  const pendingShare = {
    ...waiting,
    operation: 'share',
    item,
    status: { $type: PENDING, grant, sig },
  };
  const pendingCreate = {
    ...waiting,
    operation: 'create',
    collection: TASK,
    status: { $type: PENDING, record: { $type: TASK, title: 'x', createdAt: at } },
  };
  const pendingDelete = {
    ...waiting,
    operation: 'delete',
    item,
    baseCid,
    status: { $type: PENDING },
  };
  /** @param {string} state */
  const outcome = (state) => ({ $type: OUTCOME, state, decidedAt: ended });
  const decided = { ...pendingUpdate, status: outcome('accepted') };
  const refused = { ...pendingShare, status: { ...outcome('rejected'), grant } };

  const link = {
    $type: PUBLICATION,
    draft: `entity://${owner}/site.standard.document/3lab2c`,
    record: { uri: `at://${owner}/site.standard.document/3lab2d`, cid: resultCid },
    createdAt: at,
  };

  /**
   * @param {'history' | 'suggestion' | 'publication'} kind
   * @param {string} name
   * @param {object} record
   * @param {boolean} valid
   */
  const testCase = (kind, name, record, valid) => ({ kind, name, record, valid });
  /**
   * @param {string} name
   * @param {Record<string, unknown>} record
   */
  const pending = async (name, record) => ({
    ...testCase('suggestion', name, record, true),
    cid: await cidOf(record),
  });

  return {
    cases: [
      testCase('history', 'update', update, true),
      testCase('history', 'create', create, true),
      testCase('history', 'delete', remove, true),
      testCase('history', 'share', share, true),
      ...content.map(([what, field]) =>
        testCase('history', `history with ${what}`, { ...update, ...Object(field) }, false),
      ),
      testCase('history', 'content under another name', { ...update, before: 'x' }, false),
      testCase(
        'history',
        'content in the signature',
        { ...update, sig: { ...sig, p: 'x' } },
        false,
      ),
      testCase('history', 'content in the grant', { ...share, grant: { ...grant, p: 'x' } }, false),
      testCase('history', 'content as a $type', { ...update, sig: { $type: 'x', ...sig } }, false),
      testCase('history', 'create with an earlier CID', { ...create, baseCid }, false),
      testCase('history', 'delete with a new CID', { ...remove, resultCid }, false),
      testCase('history', 'share with a CID', { ...share, baseCid }, false),
      testCase('history', 'share without its grant', { ...share, grant: undefined }, false),
      testCase('history', 'unknown operation', { ...update, operation: 'purge' }, false),

      await pending('pending update', pendingUpdate),
      await pending('pending share', pendingShare),
      await pending('pending create', pendingCreate),
      await pending('pending delete', pendingDelete),
      testCase('suggestion', 'accepted update', decided, true),
      testCase('suggestion', 'rejected share', refused, true),
      testCase(
        'suggestion',
        'refused create',
        { ...pendingCreate, status: outcome('rejected') },
        true,
      ),
      testCase('suggestion', 'stale delete', { ...pendingDelete, status: outcome('stale') }, true),
      ...content.map(([what, field]) =>
        testCase(
          'suggestion',
          `outcome with ${what}`,
          { ...decided, status: { ...outcome('accepted'), ...Object(field) } },
          false,
        ),
      ),
      testCase('suggestion', 'content beside the outcome', { ...decided, patch }, false),
      testCase(
        'suggestion',
        'unknown form',
        { ...decided, status: { $type: 'net.sample.form', patch } },
        false,
      ),
      testCase(
        'suggestion',
        'rejected share without its grant',
        { ...pendingShare, status: outcome('rejected') },
        false,
      ),
      testCase(
        'suggestion',
        'accepted create without its item',
        { ...pendingCreate, status: outcome('accepted') },
        false,
      ),
      testCase(
        'suggestion',
        'pending update without its patch',
        { ...pendingUpdate, status: { $type: PENDING } },
        false,
      ),

      testCase('publication', 'link', link, true),
      ...content.map(([what, field]) =>
        testCase('publication', `link with ${what}`, { ...link, ...Object(field) }, false),
      ),
      testCase(
        'publication',
        'content in the reference',
        { ...link, record: { ...link.record, value: 'x' } },
        false,
      ),
      testCase('publication', 'draft that is public', { ...link, draft: link.record.uri }, false),
      testCase(
        'publication',
        'published record that is private',
        { ...link, record: { ...link.record, uri: item } },
        false,
      ),
    ].map((found) => JSON.parse(JSON.stringify(found))),
  };
}

export async function generate() {
  const key = await testKey('layer of Ana');
  /** @param {unknown} value */
  const file = (value) => `${JSON.stringify(value, null, 2)}\n`;
  return {
    'declaration.json': file(declarations(key)),
    'grant.json': file(grants()),
    'records.json': file(await records(key)),
  };
}
