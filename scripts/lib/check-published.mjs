// Checks that every published Lexicon resolves from the network and matches the
// repository. It only reads.
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { readLexicons, readStatus } from './lexicons.mjs';
import { readNamespace } from './namespace.mjs';
import {
  DEFAULT_PLC_URL,
  getRecord,
  lexiconDid,
  pdsOf,
  resolveDidDocument,
  resolveTxt as systemResolveTxt,
  SCHEMA_COLLECTION,
} from './network.mjs';
import { assertPds, assertTestMode } from './publish.mjs';

/**
 * @param {object} options
 * @param {string} options.root Repository folder.
 * @param {Record<string, string | undefined>} options.env `LEXICON_PLC_URL`.
 * @param {boolean} [options.test] Test mode: a test namespace on this machine.
 * @param {(line: string) => void} [options.log]
 * @param {import('./network.mjs').ResolveTxt} [options.resolveTxt]
 * @param {typeof globalThis.fetch} [options.fetch]
 * @returns {Promise<string[]>} Problems; empty when the check passes.
 */
export async function checkPublished({
  root,
  env,
  test = false,
  log = console.log,
  resolveTxt = systemResolveTxt,
  fetch = globalThis.fetch,
}) {
  const lexicons = join(root, 'lexicons');
  const status = readStatus(lexicons);
  const types = Object.keys(status)
    .filter((type) => status[type]?.state === 'published')
    .sort();
  const plcUrl = env['LEXICON_PLC_URL'] || DEFAULT_PLC_URL;
  assertTestMode(test, readNamespace(root), plcUrl);
  if (types.length === 0) {
    log('No type is marked published, so there is nothing to check.');
    return [];
  }
  const docs = new Map(readLexicons(lexicons).map(({ doc }) => [doc.id, doc]));

  /** @type {string[]} */
  const problems = [];
  for (const type of types) {
    try {
      const doc = docs.get(type);
      if (!doc) throw new Error('has no Lexicon in lexicons/');
      const did = await lexiconDid(type, resolveTxt);
      const pds = pdsOf(await resolveDidDocument(did, { plcUrl, localOnly: test, fetch }));
      assertPds(test, pds);
      const record = await getRecord(
        pds,
        { repo: did, collection: SCHEMA_COLLECTION, rkey: type },
        fetch,
      );
      if (!record) throw new Error(`${did} has no schema record of this name`);
      if (!isDeepStrictEqual(record.value, { $type: SCHEMA_COLLECTION, ...doc })) {
        throw new Error(`the record ${record.uri} differs from the file in lexicons/`);
      }
      if (record.uri !== status[type].uri) {
        throw new Error(`resolves to ${record.uri}, but the recorded uri is ${status[type].uri}`);
      }
      log(`  ok ${type}`);
    } catch (error) {
      problems.push(`${type}: ${/** @type {Error} */ (error).message}`);
    }
  }
  if (problems.length === 0) log(`All ${types.length} published types resolve and match.`);
  return problems;
}
