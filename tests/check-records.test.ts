// The record check against a local PDS.
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { checkRecords } from '../scripts/lib/check-records.mjs';
import { xrpc } from '../scripts/lib/network.mjs';
import { PLACEHOLDER_NAMESPACE } from '../scripts/lib/namespace.mjs';
import { startNetwork, type Account, type Network } from './network.js';
import { sampleFolder } from './sample.js';

const root = resolve(import.meta.dirname, '..');

describe('record check on a local PDS', () => {
  const sample = sampleFolder();
  let network: Network;
  let a: Account;
  let b: Account;

  beforeAll(async () => {
    network = await startNetwork();
    a = await network.account('ana');
    b = await network.account('ben');
  }, 120_000);
  afterAll(() => network?.close());

  const env = () => ({
    LEXICON_CHECK_PDS: network.pdsUrl,
    LEXICON_CHECK_A_ACCOUNT: a.handle,
    LEXICON_CHECK_A_PASSWORD: a.password,
    LEXICON_CHECK_B_ACCOUNT: b.handle,
    LEXICON_CHECK_B_PASSWORD: b.password,
    LEXICON_PLC_URL: network.plcUrl,
  });

  async function check(options: Partial<Parameters<typeof checkRecords>[0]> = {}) {
    const lines: string[] = [];
    const error: unknown = await checkRecords({
      root,
      env: env(),
      resolveTxt: network.resolveTxt,
      log: (line) => lines.push(line),
      ...options,
    }).then(
      () => undefined,
      (thrown: unknown) => thrown,
    );
    const output = [...lines, error instanceof Error ? error.message : ''].join('\n');
    for (const secret of [a.password, b.password]) expect(output).not.toContain(secret);
    return { error, output };
  }

  /** Every record of an account, except its profile. */
  async function records(account: Account) {
    const { collections } = await xrpc(network.pdsUrl, 'com.atproto.repo.describeRepo', {
      params: { repo: account.did },
    });
    const all = await Promise.all(
      (collections as string[]).map(async (collection) => {
        const listed = await xrpc(network.pdsUrl, 'com.atproto.repo.listRecords', {
          params: { repo: account.did, collection },
        });
        return (listed.records as { uri: string }[]).map((record) => record.uri);
      }),
    );
    return all.flat();
  }

  /** Records the requests, and fails those that `broken` picks. */
  function watch(broken: (url: string) => boolean = () => false) {
    const requests: string[] = [];
    const fetcher: typeof fetch = async (input, init) => {
      requests.push(String(input));
      if (broken(String(input))) throw new TypeError('the connection broke');
      return fetch(input, init);
    };
    return { requests, fetcher };
  }

  it('passes, reports each validationStatus and leaves no record', async () => {
    const { error, output } = await check();
    expect(error).toBeUndefined();
    // Seven writes: six new records and the changed article. The PDS knows
    // site.standard.document, and none of our types.
    expect(output.match(/validationStatus: valid/g)).toHaveLength(3);
    expect(output.match(/validationStatus: unknown/g)).toHaveLength(4);
    expect(output).toContain(`author: ${a.handle}`);
    expect(output).toContain('license: CC-BY-4.0');
    expect(output).toContain('changed: no');
    expect(output).toContain('The record check passed.');
    expect(await records(a)).toEqual([]);
    expect(await records(b)).toEqual([]);
  });

  it('deletes its records after a failure, and keeps other records', async () => {
    const session = await xrpc(network.pdsUrl, 'com.atproto.server.createSession', {
      body: { identifier: a.did, password: a.password },
    });
    const { uri } = await xrpc(network.pdsUrl, 'com.atproto.repo.createRecord', {
      token: session.accessJwt,
      body: {
        repo: a.did,
        collection: 'test.sample.note',
        record: { $type: 'test.sample.note', text: 'keep' },
      },
    });
    const { fetcher } = watch((url) => url.includes('uploadBlob'));
    const { error, output } = await check({ fetch: fetcher });
    expect(String(error)).toContain('the connection broke');
    expect(output.match(/ {2}deleted /g)).toHaveLength(5);
    expect(await records(a)).toEqual([uri]);
    expect(await records(b)).toEqual([]);
  });

  it('names a record that it cannot delete', async () => {
    const { fetcher } = watch((url) => url.includes('deleteRecord'));
    const { error } = await check({ fetch: fetcher });
    expect(String(error)).toContain(`left behind, delete it by hand: at://${b.did}/`);
  });

  it('stops when asked, and deletes what it wrote', async () => {
    const before = await records(b);
    const controller = new AbortController();
    const { error, output } = await check({
      signal: controller.signal,
      log: (line) => {
        if (line.startsWith('  account B writes')) controller.abort(new Error('stopped'));
      },
    });
    expect(String(error)).toContain('stopped');
    expect(output).not.toContain('passed');
    expect(await records(b)).toEqual(before);
  });

  it('writes nothing with a missing setting or one account twice', async () => {
    const { requests, fetcher } = watch();
    const missing = await check({
      env: { ...env(), LEXICON_CHECK_B_PASSWORD: undefined },
      fetch: fetcher,
    });
    expect(missing.output).toContain('missing settings: LEXICON_CHECK_B_PASSWORD');
    const same = await check({
      env: { ...env(), LEXICON_CHECK_B_ACCOUNT: a.handle },
      fetch: fetcher,
    });
    expect(same.output).toContain('the same');
    expect(requests).toEqual([]);

    // The same account, given once by handle and once by DID.
    const twice = await check({
      env: { ...env(), LEXICON_CHECK_B_ACCOUNT: a.did, LEXICON_CHECK_B_PASSWORD: a.password },
      fetch: fetcher,
    });
    expect(twice.output).toContain('two different accounts');
    expect(requests.every((url) => url.includes('createSession'))).toBe(true);
  });

  it('refuses the placeholder namespace on a server elsewhere', async () => {
    // Its own folder, so that the refusal is tested after a namespace change too.
    sample.write('namespace.json', { namespace: PLACEHOLDER_NAMESPACE });
    const { requests, fetcher } = watch();
    const { output } = await check({
      root: sample.path,
      env: { ...env(), LEXICON_CHECK_PDS: 'https://pds.invalid' },
      fetch: fetcher,
    });
    expect(output).toContain('placeholder');
    expect(requests).toEqual([]);
  });

  it('runs as a command', async () => {
    sample.write('dns.json', network.dns);
    const child = spawn(process.execPath, [join(root, 'scripts/check-records.mjs')], {
      env: { ...process.env, ...env(), LEXICON_TEST_DNS: join(sample.path, 'dns.json') },
    });
    let output = '';
    child.stdout.on('data', (data) => (output += data));
    child.stderr.on('data', (data) => (output += data));
    const code = await new Promise((done) => child.on('close', done));
    expect(output).toContain('The record check passed.');
    expect(code).toBe(0);
    expect(output).not.toContain(a.password);
    expect(output).not.toContain(b.password);
  });
});
