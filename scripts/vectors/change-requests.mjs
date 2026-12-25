// Vectors of change requests: a patch with the record before and after, one
// signed summary for each operation with the history record that it verifies
// from, and the form of a request. Signs and encodes with the libraries
// directly, not with the package's code, so that its tests compare two paths.
import { P256Keypair, Secp256k1Keypair } from '@atproto/crypto';
import { jsonToLex } from '@atproto/lex';
import { cidForLex, encode } from '@atproto/lex-cbor';
import { createHash } from 'node:crypto';

// Written in one piece, so that `set-namespace` renames them and signs again.
const CHANGE = 'org.example.layer.change';
const SUMMARY = 'org.example.layer.defs#changeSummary';
const GRANT = 'org.example.layer.grant';
const TASK = 'org.example.task';

const owner = 'did:plc:ana';
const other = 'did:plc:cleo';
const author = 'did:plc:ben';
const item = `entity://${owner}/${TASK}/3lab2c`;
const at = '2026-12-23T10:00:00Z';
const requestId = '01JFTB3K5D';

/** @param {unknown} value */
const lex = (value) => /** @type {any} */ (jsonToLex(/** @type {any} */ (value), { strict: true }));

/** @param {unknown} record */
const cidOf = async (record) => (await cidForLex(lex(record))).toString();

/**
 * A key that anyone can derive from its phrase. For tests only: never accept it.
 *
 * @param {typeof P256Keypair | typeof Secp256k1Keypair} Keypair
 */
const testKey = (Keypair) =>
  Keypair.import(createHash('sha256').update('public test key: change author').digest());

const before = { $type: TASK, title: 'Book the venue', status: 'open', createdAt: at };
const after = { ...before, status: 'done' };
const patch = '[{"op":"replace","path":"/status","value":"done"}]';

export async function generate() {
  const p256 = await testKey(P256Keypair);
  const k256 = await testKey(Secp256k1Keypair);
  const baseCid = await cidOf(before);
  const resultCid = await cidOf(after);
  const created = await cidOf(before);
  const grant = { audience: 'did:plc:dan', access: 'read', copy: 'delivered' };

  const operations = [
    {
      operation: 'create',
      signed: { collection: TASK, resultCid: created },
      kept: { item, resultCid: created, changedFields: ['createdAt', 'status', 'title'] },
      keypair: p256,
    },
    {
      operation: 'update',
      signed: { item, baseCid, resultCid },
      kept: { item, baseCid, resultCid, changedFields: ['status'] },
      keypair: k256,
    },
    {
      operation: 'delete',
      signed: { item, baseCid },
      kept: { item, baseCid },
      keypair: p256,
    },
    {
      operation: 'share',
      signed: { item, grant },
      kept: { item, grant, grantUri: `entity://${owner}/${GRANT}/3lab2d` },
      keypair: k256,
    },
  ];

  /** @type {object[]} */
  const summaries = [];
  for (const { operation, signed, kept, keypair } of operations) {
    const summary = { $type: SUMMARY, owner, requestId, operation, ...signed };
    const bytes = encode(lex(summary));
    const sig = {
      key: keypair.did(),
      value: Buffer.from(await keypair.sign(bytes)).toString('base64url'),
    };
    const history = {
      $type: CHANGE,
      author,
      operation,
      requestId,
      createdAt: at,
      ...kept,
      sig,
    };
    summaries.push({
      name: operation,
      summary,
      bytes: Buffer.from(bytes).toString('base64url'),
      history,
      valid: true,
    });

    /**
     * @param {string} name
     * @param {Record<string, unknown>} changes To the history record.
     */
    const altered = (name, changes) =>
      summaries.push({
        name: `${operation}, ${name}`,
        history: { ...history, ...changes },
        valid: false,
      });
    // The address of a create is not signed: its owner and type are.
    const changedItem =
      operation === 'create'
        ? item.replace(TASK, 'net.sample.note')
        : item.replace('3lab2c', '3lab2e');
    altered('another owner', { item: history.item.replace(owner, other) });
    altered('changed item', { item: changedItem });
    altered('another requestId', { requestId: 'another' });
    if ('resultCid' in kept) altered('wrong resultCid', { resultCid: await cidOf({ x: 1 }) });
    if ('baseCid' in kept) altered('wrong baseCid', { baseCid: await cidOf({ x: 2 }) });
  }

  const requests = {
    create: { requestId, operation: 'create', collection: TASK, record: before },
    update: { requestId, operation: 'update', item, baseCid, patch, message: 'Venue confirmed' },
    delete: { requestId, operation: 'delete', item, baseCid },
    share: { requestId, operation: 'share', item, grant },
  };
  const { create, update, share } = requests;
  const remove = requests.delete;
  const sig = { key: p256.did(), value: 'A'.repeat(86) };
  const protectedItem = `entity://${owner}/${GRANT}/3lab2c`;
  /**
   * @param {string} name
   * @param {object} input
   * @param {string} [check]
   */
  const form = (name, input, check = 'malformed') => ({ name, input, check });
  const forms = [
    form('create', create, 'valid'),
    form('update, as in the spec with its patch as text', update, 'valid'),
    form('delete', remove, 'valid'),
    form('share', share, 'valid'),
    form('signed update', { ...update, resultCid, sig }, 'valid'),
    form('signed delete', { ...remove, sig }, 'valid'),
    form('create with an item', { ...create, item }),
    form('create without a record', { ...create, record: undefined }),
    form('update without baseCid', { ...update, baseCid: undefined }),
    form('update with the patch as an array', { ...update, patch: JSON.parse(patch) }),
    form('update with a patch that has a key twice', {
      ...update,
      patch: '[{"op":"remove","path":"/a","path":"/b"}]',
    }),
    form('signed update without resultCid', { ...update, sig }),
    form('delete with a patch', { ...remove, patch }),
    form('delete with resultCid', { ...remove, resultCid }),
    form('share with baseCid', { ...share, baseCid }),
    form('share asking for write', { ...share, grant: { ...grant, access: 'write' } }),
    form('share with several audiences', {
      ...share,
      grant: { ...grant, audience: [author, other] },
    }),
    form('share with items', { ...share, grant: { ...grant, items: [item] } }),
    form('share with operations', { ...share, grant: { ...grant, operations: ['update'] } }),
    form('share with fields', { ...share, grant: { ...grant, fields: ['/status'] } }),
    form('unknown operation', { ...remove, operation: 'purge' }),
    form('requestId with a slash', { ...remove, requestId: 'a/b' }),
    form('create of a grant', { ...create, collection: GRANT }, 'layer-type'),
    form('update of a grant', { ...update, item: protectedItem }, 'layer-type'),
    form('delete of a grant', { ...remove, item: protectedItem }, 'layer-type'),
    form('share of a grant', { ...share, item: protectedItem }, 'layer-type'),
  ];

  /** @param {object} value */
  const file = (value) => `${JSON.stringify(value, null, 2)}\n`;
  return {
    'patch.json': file({
      cases: [{ name: 'replace a plain value', before, patch, after, baseCid, resultCid }],
    }),
    'summaries.json': file({ cases: summaries }),
    'requests.json': file({ cases: forms }),
  };
}
