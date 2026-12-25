// Publishes our Lexicons as com.atproto.lexicon.schema records. The steps for a
// person are in docs/publishing.md.
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { recordCid } from '../../packages/lexicons/dist/record-cid.js';
import { breakingChanges } from './compare.mjs';
import { evolutionProblems } from './evolution.mjs';
import { GOAT_VERSION } from './goat.mjs';
import { readLexicons, readStatus, STATUS_FILE } from './lexicons.mjs';
import { lintProblems } from './lint.mjs';
import { inNamespace, readNamespace } from './namespace.mjs';
import {
  DEFAULT_PLC_URL,
  getRecord,
  isLoopbackUrl,
  lexiconDid,
  lexiconDnsName,
  resolveAccount,
  resolveTxt as systemResolveTxt,
  SCHEMA_COLLECTION,
  xrpc,
  XrpcError,
} from './network.mjs';
import { assertPublishable } from './publish-guard.mjs';
import { GROUPS } from './status.mjs';

const GOAT = resolve(import.meta.dirname, '../../.tools', `goat-${GOAT_VERSION}`, 'goat');

/** Whether a namespace is one for tests: `.test` is a reserved domain. */
export const isTestNamespace = (/** @type {string} */ namespace) =>
  namespace.split('.')[0] === 'test';

/**
 * The rules of test mode that need no request.
 *
 * @param {boolean} test
 * @param {string} namespace
 * @param {string} plcUrl
 */
export function assertTestMode(test, namespace, plcUrl) {
  if (!test && isTestNamespace(namespace)) {
    throw new Error(`${namespace} is a test namespace, which only test mode (--test) accepts`);
  }
  if (test && !isTestNamespace(namespace)) {
    throw new Error(`test mode accepts only a test namespace (test.*), not ${namespace}`);
  }
  if (test && !isLoopbackUrl(plcUrl)) {
    throw new Error('test mode accepts only an identity directory on this machine');
  }
}

/**
 * Test mode talks to this machine only, and a real run sends the password over
 * `https:` only.
 *
 * @param {boolean} test
 * @param {string} pds
 */
export function assertPds(test, pds) {
  if (test && !isLoopbackUrl(pds)) {
    throw new Error(`test mode accepts only a PDS on this machine, not ${pds}`);
  }
  if (!test && new URL(pds).protocol !== 'https:') {
    throw new Error(`the PDS must use https:, not ${pds}`);
  }
}

/**
 * @param {string[]} names Type names, or one group.
 * @param {Record<string, any>} status
 * @returns {{ types: string[], drafts: string[] }} `drafts` were left out of a group.
 */
function select(names, status) {
  if (names.length === 0) throw new Error('name the types or one group to publish');
  const group = names.length === 1 && GROUPS.includes(names[0] ?? '') ? names[0] : undefined;
  if (group === undefined) {
    const unknown = names.filter((name) => !Object.hasOwn(status, name));
    if (unknown.length > 0) {
      throw new Error(
        `unknown name: ${unknown.join(', ')}. Give type names, or one of ${GROUPS.join(', ')}`,
      );
    }
    return { types: [...new Set(names)].sort(), drafts: [] };
  }
  const members = Object.keys(status)
    .filter((type) => status[type]?.group === group)
    .sort();
  const drafts = members.filter((type) => status[type]?.state === 'draft');
  const types = members.filter((type) => !drafts.includes(type));
  if (types.length === 0) throw new Error(`the group ${group} has no type that can be published`);
  return { types, drafts };
}

/**
 * The types that a Lexicon refers to.
 *
 * @param {unknown} value
 * @returns {string[]}
 */
function references(value) {
  if (Array.isArray(value)) return value.flatMap(references);
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, item]) => {
    const names = key === 'ref' ? [item] : key === 'refs' && Array.isArray(item) ? item : [];
    const types = names
      .filter((name) => typeof name === 'string' && !name.startsWith('#'))
      .map((name) => String(name).split('#')[0] ?? '');
    return [...types, ...references(item)];
  });
}

/** @param {string[]} reasons */
function refuse(reasons) {
  if (reasons.length > 0) {
    throw new Error(`Refusing to publish:\n${reasons.map((r) => `  ${r}`).join('\n')}`);
  }
}

/**
 * Shows what publishing would do and, with `confirm`, does it.
 *
 * @param {object} options
 * @param {string} options.root Repository folder.
 * @param {string[]} options.names Type names, or one group.
 * @param {Record<string, string | undefined>} options.env `LEXICON_ACCOUNT`,
 *   `LEXICON_PASSWORD` (only with `confirm`) and `LEXICON_PLC_URL`.
 * @param {string} [options.confirm] The list that the dry run printed.
 * @param {boolean} [options.test] Test mode: a test namespace on this machine.
 * @param {(line: string) => void} [options.log]
 * @param {import('./network.mjs').ResolveTxt} [options.resolveTxt]
 * @param {typeof globalThis.fetch} [options.fetch]
 * @param {string} [options.goat]
 * @returns {Promise<string>} The list of `<type name>@<CID>`.
 * @throws {Error} When refused or when a request fails. Nothing is written then.
 */
export async function publishLexicons({
  root,
  names,
  env,
  confirm,
  test = false,
  log = console.log,
  resolveTxt = systemResolveTxt,
  fetch = globalThis.fetch,
  goat = GOAT,
}) {
  const lexicons = join(root, 'lexicons');
  const released = join(root, 'lexicons-released');
  const namespace = readNamespace(root);
  const status = readStatus(lexicons);
  const plcUrl = env['LEXICON_PLC_URL'] || DEFAULT_PLC_URL;
  const { types, drafts } = select(names, status);
  assertTestMode(test, namespace, plcUrl);

  /** @type {string[]} */
  const local = [];
  try {
    assertPublishable({ namespace, status, types });
  } catch (error) {
    // Its reasons join those of the other checks, under one heading.
    local.push(/** @type {Error} */ (error).message.replace(/^Refusing to publish: /, ''));
  }
  const docs = new Map(readLexicons(lexicons).map(({ doc }) => [doc.id, doc]));
  const copies = new Map(readLexicons(released).map(({ doc }) => [doc.id, doc]));
  for (const type of types) {
    if (!docs.has(type)) local.push(`${type}: has no Lexicon`);
    else if (!isDeepStrictEqual(docs.get(type), copies.get(type))) {
      local.push(`${type}: differs from the last package release, so release first`);
    }
  }
  local.push(
    ...lintProblems({
      dir: lexicons,
      exceptions: join(root, 'lint-exceptions.json'),
      goat,
    }),
    ...evolutionProblems({ lexicons, released, changelog: join(root, 'CHANGELOG.md') }),
  );
  refuse(local);

  const account = env['LEXICON_ACCOUNT'];
  if (!account) throw new Error('set LEXICON_ACCOUNT to the handle or DID of the account');
  const { did, handle, pds } = await resolveAccount(account, {
    resolveTxt,
    plcUrl,
    localOnly: test,
    fetch,
  });
  assertPds(test, pds);

  /** @type {string[]} */
  const remote = [];
  for (const type of types) {
    try {
      const named = await lexiconDid(type, resolveTxt);
      if (named !== did) {
        remote.push(`${type}: the DNS name ${lexiconDnsName(type)} names ${named}, not ${did}`);
      }
    } catch (error) {
      remote.push(`${type}: ${/** @type {Error} */ (error).message}`);
    }
  }

  // Read before the records, so that a change in between makes the write fail.
  const head = await xrpc(pds, 'com.atproto.sync.getLatestCommit', { params: { did }, fetch });
  const items = [];
  for (const type of types) {
    const doc = docs.get(type);
    const record = { $type: SCHEMA_COLLECTION, ...doc };
    const present = await getRecord(
      pds,
      { repo: did, collection: SCHEMA_COLLECTION, rkey: type },
      fetch,
    );
    const cid = await recordCid(record);
    if (present) {
      const before = { ...present.value };
      delete before.$type;
      remote.push(
        ...breakingChanges(before, doc).map(
          (change) => `${type} ${change} (a breaking change to its record needs a new name)`,
        ),
      );
    }
    const action = !present ? 'create' : present.cid === cid ? 'unchanged' : 'update';
    items.push({ type, record, cid, action });
  }
  refuse(remote);

  const list = items.map(({ type, cid }) => `${type}@${cid}`).join(',');
  log(`Account: ${handle ?? '(no handle)'} (${did}) on ${pds}`);
  for (const type of drafts) log(`Skipped, a draft: ${type}`);
  for (const { type, action } of items) log(`  ${action.padEnd(9)} ${type}`);
  for (const type of types) {
    for (const other of new Set(references(docs.get(type)))) {
      if (
        inNamespace(other, namespace) &&
        !types.includes(other) &&
        status[other]?.state !== 'published'
      ) {
        log(`Warning: ${type} refers to ${other}, which is not selected and not published`);
      }
    }
  }

  if (confirm === undefined) {
    log('Nothing was written. To publish exactly this, run the same command again with:');
    log(`  --confirm ${list}`);
    return list;
  }
  if (confirm !== list) {
    throw new Error(
      'the confirmed list is not the one of this selection now. Run without --confirm, check the list and confirm that one. Nothing was written',
    );
  }
  const password = env['LEXICON_PASSWORD'];
  if (!password) throw new Error('set LEXICON_PASSWORD to an app password of the account');

  const writes = items.filter((item) => item.action !== 'unchanged');
  if (writes.length > 0) {
    let session;
    try {
      session = await xrpc(pds, 'com.atproto.server.createSession', {
        body: { identifier: did, password },
        fetch,
      });
    } catch (error) {
      if (error instanceof XrpcError)
        throw new Error(`login failed: ${error.message}`, { cause: error });
      throw error;
    }
    if (session.did !== did) throw new Error(`login gave another account than ${did}`);
    const answer = await xrpc(pds, 'com.atproto.repo.applyWrites', {
      token: session.accessJwt,
      body: {
        repo: did,
        swapCommit: head.cid,
        writes: writes.map(({ type, record, action }) => ({
          $type: `com.atproto.repo.applyWrites#${action}`,
          collection: SCHEMA_COLLECTION,
          rkey: type,
          value: record,
        })),
      },
      fetch,
    });
    writes.forEach(({ type, cid }, at) => {
      const written = answer.results?.[at]?.cid;
      if (written !== cid) {
        throw new Error(
          `${type} was written with the CID ${written}, not ${cid}. The records are written, but ${STATUS_FILE} is unchanged`,
        );
      }
    });
  }

  for (const { type, cid } of items) {
    const uri = `at://${did}/${SCHEMA_COLLECTION}/${type}`;
    status[type] = { ...status[type], state: 'published', uri, cid };
  }
  writeFileSync(join(lexicons, STATUS_FILE), `${JSON.stringify(status, null, 2)}\n`);
  log(
    `Published ${items.length} types, ${writes.length} of them written now. Commit lexicons/${STATUS_FILE}.`,
  );
  return list;
}
