// An end-to-end check of our public records between two accounts, using only
// what any other service can read. docs/check-template.md explains how to write
// the same kind of check for other records.
import { createHash, randomInt } from 'node:crypto';
import { crc32 } from 'node:zlib';
import { cidForRawBytes, currentDatetimeString, jsonToLex } from '@atproto/lex';
import {
  appliesToVersion,
  content,
  isArticleModified,
  layer,
  license,
  recordCid,
  site,
  statementCounts,
} from '../../packages/lexicons/dist/index.js';
import { PLACEHOLDER_NAMESPACE, readNamespace } from './namespace.mjs';
import {
  DEFAULT_PLC_URL,
  getRecord,
  isLoopbackUrl,
  pdsOf,
  resolveAccount,
  resolveDidDocument,
  resolveTxt as systemResolveTxt,
  xrpc,
  XrpcError,
} from './network.mjs';

const SETTINGS = [
  'LEXICON_CHECK_PDS',
  'LEXICON_CHECK_A_ACCOUNT',
  'LEXICON_CHECK_A_PASSWORD',
  'LEXICON_CHECK_B_ACCOUNT',
  'LEXICON_CHECK_B_PASSWORD',
];

/** @typedef {{ uri: string, cid: string }} Ref */
/** @typedef {{ name: string, did: string, token: string }} Session */

/** A record key of type `tid`: the time in microseconds and a random number. */
function tid() {
  const chars = '234567abcdefghijklmnopqrstuvwxyz';
  let value = (BigInt(Date.now()) * 1000n + BigInt(randomInt(1000))) * 1024n;
  value += BigInt(randomInt(1024));
  let text = '';
  for (let at = 0; at < 13; at++) {
    text = chars[Number(value % 32n)] + text;
    value /= 32n;
  }
  return text;
}

/**
 * A ZIP file of one stored file.
 *
 * @param {string} name
 * @param {string} text
 */
function zip(name, text) {
  const data = Buffer.from(text);
  const file = Buffer.from(name);
  const entry = Buffer.alloc(30);
  entry.writeUInt32LE(0x04034b50, 0);
  entry.writeUInt16LE(20, 4);
  entry.writeUInt32LE(crc32(data), 14);
  entry.writeUInt32LE(data.length, 18);
  entry.writeUInt32LE(data.length, 22);
  entry.writeUInt16LE(file.length, 26);
  const listed = Buffer.alloc(46);
  listed.writeUInt32LE(0x02014b50, 0);
  listed.writeUInt16LE(20, 4);
  entry.copy(listed, 6, 4, 30);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(listed.length + file.length, 12);
  end.writeUInt32LE(entry.length + file.length + data.length, 16);
  return new Uint8Array(Buffer.concat([entry, file, data, listed, file, end]));
}

/**
 * @param {unknown} condition
 * @param {string} what What should have been true.
 * @returns {asserts condition}
 */
function expect(condition, what) {
  if (!condition) throw new Error(`expected ${what}`);
}

/**
 * The settings, checked before any request.
 *
 * @param {Record<string, string | undefined>} env
 * @param {string} namespace
 */
function settings(env, namespace) {
  const missing = SETTINGS.filter((name) => !env[name]);
  if (missing.length > 0) throw new Error(`missing settings: ${missing.join(', ')}`);
  const [pds = '', a = '', aPassword = '', b = '', bPassword = ''] = SETTINGS.map(
    (name) => env[name],
  );
  if (a.toLowerCase() === b.toLowerCase()) throw new Error('the two accounts are the same');
  const local = isLoopbackUrl(pds);
  if (!local && namespace === PLACEHOLDER_NAMESPACE) {
    throw new Error(
      `the namespace ${namespace} is a placeholder, so only a PDS on this machine is accepted`,
    );
  }
  if (!local && !(URL.canParse(pds) && new URL(pds).protocol === 'https:')) {
    throw new Error('LEXICON_CHECK_PDS must be an https: address');
  }
  return { pds, a: { account: a, password: aPassword }, b: { account: b, password: bPassword } };
}

/**
 * Runs the check, and deletes every record that it created.
 *
 * @param {object} options
 * @param {string} options.root Repository folder.
 * @param {Record<string, string | undefined>} options.env The `LEXICON_CHECK_*`
 *   settings and `LEXICON_PLC_URL`.
 * @param {(line: string) => void} [options.log]
 * @param {import('./network.mjs').ResolveTxt} [options.resolveTxt]
 * @param {typeof globalThis.fetch} [options.fetch]
 * @param {AbortSignal} [options.signal] Stops the check before its next step.
 * @throws {Error} When a step or a deletion fails; it names records left behind.
 */
export async function checkRecords({
  root,
  env,
  log = console.log,
  resolveTxt = systemResolveTxt,
  fetch = globalThis.fetch,
  signal,
}) {
  const config = settings(env, readNamespace(root));
  const plcUrl = env['LEXICON_PLC_URL'] || DEFAULT_PLC_URL;
  const identity = { resolveTxt, plcUrl, fetch };

  /** Records that may exist, by address. */
  const created = /** @type {Map<string, Session>} */ (new Map());

  /** @param {string} name */
  const step = (name) => {
    signal?.throwIfAborted();
    log(name);
  };

  /**
   * @param {'A' | 'B'} name
   * @param {{ account: string, password: string }} login
   * @returns {Promise<Session>}
   */
  async function logIn(name, { account, password }) {
    try {
      const session = await xrpc(config.pds, 'com.atproto.server.createSession', {
        body: { identifier: account, password },
        fetch,
      });
      return { name, did: session.did, token: session.accessJwt };
    } catch (error) {
      if (!(error instanceof XrpcError)) throw error;
      throw new Error(`login of account ${name} failed: ${error.message}`, { cause: error });
    }
  }

  /**
   * @param {Session} session
   * @param {string} method
   * @param {any} record
   * @param {string} rkey
   * @returns {Promise<Ref>}
   */
  async function write(session, method, record, rkey) {
    const collection = record.$type;
    const uri = `at://${session.did}/${collection}/${rkey}`;
    // Remembered first: an answer that gets lost must not leave a record.
    const isNew = !created.has(uri);
    created.set(uri, session);
    log(`  account ${session.name} writes ${uri}`);
    let answer;
    try {
      answer = await xrpc(config.pds, method, {
        token: session.token,
        body: { repo: session.did, collection, rkey, record },
        fetch,
      });
    } catch (error) {
      // An answer below 500 means that nothing was created.
      if (isNew && error instanceof XrpcError && error.status < 500) created.delete(uri);
      throw error;
    }
    log(`  validationStatus: ${answer.validationStatus ?? 'not given'}`);
    return { uri: answer.uri, cid: answer.cid };
  }

  /** @param {Session} session @param {any} record */
  const create = (session, record) =>
    write(session, 'com.atproto.repo.createRecord', record, tid());

  /**
   * A record through the public API, validated, with its CID checked.
   *
   * @param {string} uri
   * @param {{ safeValidate: (value: any) => { success: boolean } }} schema
   * @returns {Promise<{ uri: string, cid: string, value: any, pds: string }>}
   */
  async function read(uri, schema) {
    const match = /^at:\/\/(did:[^/]+)\/([^/]+)\/([^/]+)$/.exec(uri);
    expect(match, `an at:// address with a DID, not ${uri}`);
    const [, repo = '', collection = '', rkey = ''] = match;
    const pds = pdsOf(await resolveDidDocument(repo, identity));
    const record = await getRecord(pds, { repo, collection, rkey }, fetch);
    expect(record, `a record at ${uri}`);
    expect(record.uri === uri, `the address ${uri}`);
    expect(schema.safeValidate(jsonToLex(record.value)).success, `a valid record at ${uri}`);
    expect((await recordCid(record.value)) === record.cid, `the CID of ${uri} to match it`);
    return { ...record, pds };
  }

  /** @param {Ref} ref */
  const strongRef = ({ uri, cid }) => ({ uri, cid });

  async function run() {
    step('Log in');
    const a = await logIn('A', config.a);
    const b = await logIn('B', config.b);
    expect(a.did !== b.did, 'two different accounts');

    step('1. Account A writes an article, a license statement and an origin tag');
    const createdAt = currentDatetimeString();
    const article = {
      $type: site.standard.document.$type,
      site: 'https://original.invalid',
      title: 'Record check',
      publishedAt: createdAt,
      content: {
        $type: 'at.markpub.markdown',
        text: { $type: 'at.markpub.text', markdown: 'A test article of the record check.' },
      },
    };
    const original = await create(a, article);
    const statementRef = await create(a, {
      $type: license.statement.$type,
      subject: strongRef(original),
      license: 'CC-BY-4.0',
      createdAt,
    });
    const tagRef = await create(a, {
      $type: content.origin.$type,
      subject: strongRef(original),
      origin: 'human',
      createdAt,
    });
    const shown = await read(original.uri, site.standard.document.main);
    const statement = await read(statementRef.uri, license.statement.main);
    const tag = await read(tagRef.uri, content.origin.main);
    for (const [name, found] of /** @type {const} */ ([
      ['statement', statement],
      ['origin tag', tag],
    ])) {
      expect(statementCounts(found.uri, found.value), `the ${name} in the account of the article`);
      expect(appliesToVersion(found.value, shown), `the ${name} to name the article's CID`);
    }
    log('  read back: all valid, and the statement and tag count for the article');

    step('2. Account B writes a copy, and a reader starts from the copy record alone');
    const copy = await create(b, { ...article, site: 'https://copy.invalid' });
    const copyRecordRef = await create(b, {
      $type: license.copy.$type,
      original: strongRef(original),
      copy: strongRef(copy),
      author: a.did,
      license: statement.value.license,
      modified: false,
      createdAt,
    });
    const { value: found } = await read(copyRecordRef.uri, license.copy.main);
    const source = await read(found.original.uri, site.standard.document.main);
    const republished = await read(found.copy.uri, site.standard.document.main);
    expect(source.cid === found.original.cid, 'the original to be the copied version');
    expect(republished.cid === found.copy.cid, 'the copy to be the recorded version');
    expect(found.original.uri.startsWith(`at://${found.author}/`), 'the author of the original');
    const handle = (
      await resolveDidDocument(found.author, identity).then((document) =>
        document.alsoKnownAs?.find((/** @type {string} */ name) => name.startsWith('at://')),
      )
    )?.slice('at://'.length);
    expect(handle, 'a handle of the author');
    const author = await resolveAccount(handle, identity);
    expect(author.did === found.author, `the handle ${handle} to resolve to the author`);
    const modified = isArticleModified(source.value, republished.value);
    expect(modified === found.modified, '"modified" to say whether the content was changed');
    log(`  original: ${source.uri}`);
    log(`  author: ${handle}`);
    log(`  license: ${found.license}`);
    log(`  changed: ${found.modified ? 'yes' : 'no'}`);

    step('3. Account A changes the article');
    await write(
      a,
      'com.atproto.repo.putRecord',
      { ...article, title: 'Record check, changed' },
      original.uri.split('/').at(-1) ?? '',
    );
    const changed = await read(original.uri, site.standard.document.main);
    expect(changed.cid !== shown.cid, 'a new CID');
    expect(!appliesToVersion(statement.value, changed), 'the old statement not to count');
    expect(!appliesToVersion(tag.value, changed), 'the old origin tag not to count');
    log('  the old statement and origin tag no longer count');

    step('4. Account A writes an editor record with a bundle');
    const bytes = zip('index.html', '<!doctype html><title>Record check</title>');
    const { blob } = await xrpc(config.pds, 'com.atproto.repo.uploadBlob', {
      token: a.token,
      bytes,
      contentType: 'application/zip',
      fetch,
    });
    const editorRef = await create(a, {
      $type: layer.editor.$type,
      name: 'Record check',
      version: '1.0.0',
      collections: [site.standard.document.$type],
      bundle: blob,
      createdAt,
    });
    const editor = await read(editorRef.uri, layer.editor.main);
    const link = editor.value.bundle.ref.$link;
    const downloaded = await xrpc(editor.pds, 'com.atproto.sync.getBlob', {
      params: { did: a.did, cid: link },
      raw: true,
      fetch,
    });
    expect(
      (await cidForRawBytes(downloaded)).toString() === link,
      'the hash of the downloaded bundle to match its reference',
    );
    log(`  bundle: SHA-256 ${createHash('sha256').update(downloaded).digest('hex')} matches`);
  }

  async function cleanUp() {
    /** @type {string[]} */
    const left = [];
    for (const [uri, session] of [...created].reverse()) {
      const [repo = '', collection = '', rkey = ''] = uri.slice('at://'.length).split('/');
      try {
        await xrpc(config.pds, 'com.atproto.repo.deleteRecord', {
          token: session.token,
          body: { repo, collection, rkey },
          fetch,
        });
        log(`  deleted ${uri}`);
      } catch (error) {
        left.push(`${uri} (${/** @type {Error} */ (error).message})`);
      }
    }
    return left;
  }

  /** @type {Error | undefined} */
  let failure;
  try {
    await run();
  } catch (error) {
    failure = /** @type {Error} */ (error);
  }
  if (created.size > 0) log('Delete the test records');
  const left = await cleanUp();
  const problems = [
    ...(failure ? [`the check failed: ${failure.message}`] : []),
    ...left.map((record) => `left behind, delete it by hand: ${record}`),
  ];
  if (problems.length > 0) throw new Error(problems.join('\n'), { cause: failure });
  log('The record check passed.');
}
