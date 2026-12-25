// Publishing to a local PDS, and checking what was published.
import { spawn } from 'node:child_process';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { recordCid } from '../packages/lexicons/dist/record-cid.js';
import { checkPublished } from '../scripts/lib/check-published.mjs';
import { getRecord, xrpc } from '../scripts/lib/network.mjs';
import { publishLexicons } from '../scripts/lib/publish.mjs';
import { startNetwork, type Account, type Network } from './network.js';
import {
  DRAFT,
  fileOf,
  lexicon,
  NAMESPACE,
  NOTE,
  publishingSample,
  TAG,
  THING,
} from './publishing-sample.js';

const SCHEMA = 'com.atproto.lexicon.schema';

// The long timeouts are for a busy machine, as when the namespace copy test runs
// this file beside the other tests.
describe('publishing to a local PDS', { timeout: 120_000 }, () => {
  const sample = publishingSample();
  let network: Network;
  let account: Account;
  let count = 0;

  beforeAll(async () => {
    network = await startNetwork();
  }, 120_000);
  afterAll(() => network?.close());

  // A new account for each test, so that each starts without records.
  beforeEach(async () => {
    sample.create();
    account = await network.account(`writer${++count}`);
    for (const name of Object.keys(network.dns)) {
      if (name.startsWith('_lexicon.')) Reflect.deleteProperty(network.dns, name);
    }
    Object.assign(network.dns, sample.dnsFor(account.did));
  }, 60_000);

  const env = () => ({
    LEXICON_ACCOUNT: account.handle,
    LEXICON_PASSWORD: account.password,
    LEXICON_PLC_URL: network.plcUrl,
  });

  async function publish(
    names: string[],
    options: Partial<Parameters<typeof publishLexicons>[0]> = {},
  ) {
    const lines: string[] = [];
    const list = await publishLexicons({
      root: sample.folder.path,
      names,
      env: env(),
      test: true,
      resolveTxt: network.resolveTxt,
      log: (line) => lines.push(line),
      ...options,
    });
    return { list, output: lines.join('\n') };
  }

  const confirmed = async (names: string[]) =>
    publish(names, { confirm: (await publish(names)).list });

  const record = (type: string, repo = account.did) =>
    getRecord(network.pdsUrl, { repo, collection: SCHEMA, rkey: type });

  const records = async () =>
    (
      await xrpc(network.pdsUrl, 'com.atproto.repo.listRecords', {
        params: { repo: account.did, collection: SCHEMA },
      })
    ).records as { uri: string }[];

  const check = () =>
    checkPublished({
      root: sample.folder.path,
      env: { LEXICON_PLC_URL: network.plcUrl },
      test: true,
      resolveTxt: network.resolveTxt,
      log: () => {},
    });

  /** Expects a refusal of both runs that leaves the account and the status file. */
  async function refused(names: string[], reason: string | RegExp) {
    const status = sample.read('lexicons/status.json');
    const before = await records();
    for (const confirm of [undefined, `${NOTE}@bafy`]) {
      await expect(publish(names, { confirm })).rejects.toThrow(reason);
    }
    expect(await records()).toEqual(before);
    expect(sample.read('lexicons/status.json')).toBe(status);
  }

  describe('dry run', () => {
    it('lists a group without its drafts, and writes nothing', async () => {
      const status = sample.read('lexicons/status.json');
      const { list, output } = await publish(['stage-1'], {
        env: { ...env(), LEXICON_PASSWORD: undefined },
      });
      const cid = await recordCid({ $type: SCHEMA, ...lexicon(NOTE) });
      expect(list.split(',')).toEqual([`${NOTE}@${cid}`, expect.stringContaining(`${TAG}@`)]);
      expect(output).toContain(`Skipped, a draft: ${DRAFT}`);
      expect(output).toContain(`create    ${NOTE}`);
      expect(output).toContain(account.did);
      expect(output).toContain(`--confirm ${list}`);
      expect(await records()).toEqual([]);
      expect(sample.read('lexicons/status.json')).toBe(status);
    });

    it('warns of a reference to a type that is not published', async () => {
      const ref = { other: { type: 'ref', ref: THING } };
      sample.change(NOTE, lexicon(NOTE, ref));
      const { output } = await publish([NOTE]);
      expect(output).toContain(`Warning: ${NOTE} refers to ${THING}`);
    });
  });

  describe('refusals', () => {
    it('refuses unknown names and a group with nothing to publish', async () => {
      await refused([`${NAMESPACE}.note.other`], 'unknown name');
      await refused(['stage-1', 'vouch'], 'unknown name');
      await refused(['stage-5'], 'no type that can be published');
    });

    it('refuses the placeholder namespace', async () => {
      // Built from parts, so that set-namespace does not rewrite it.
      const placeholder = ['org', 'example'].join('.');
      sample.folder.write('namespace.json', { namespace: placeholder });
      await expect(publish([NOTE], { test: false })).rejects.toThrow('placeholder');
    });

    it('refuses a draft that is named', async () => {
      await refused([DRAFT], `${DRAFT} is a draft`);
    });

    it('refuses a lint failure', async () => {
      const bad = lexicon(NOTE);
      sample.change(NOTE, { ...bad, defs: { main: { ...bad.defs.main, description: undefined } } });
      await refused(['stage-1'], 'missing-primary-description');
    });

    it('refuses content that was not released', async () => {
      sample.change(NOTE, lexicon(NOTE, { extra: { type: 'boolean' } }), false);
      await refused(['stage-1'], 'release first');
    });

    it('refuses a missing DNS record and one of another account', async () => {
      delete network.dns['_lexicon.note.sample.test'];
      await refused([NOTE], '_lexicon.note.sample.test has no did=');
      network.dns['_lexicon.note.sample.test'] = ['did=did:plc:someoneelse'];
      await refused([NOTE], '_lexicon.note.sample.test names did:plc:someoneelse');
    });

    it('refuses a breaking change to a published type', async () => {
      await confirmed([NOTE]);
      sample.change(NOTE, lexicon(NOTE, {}, []));
      await refused([NOTE], /required|published/);
    });

    it('refuses a breaking change to a record that the status file does not know', async () => {
      await confirmed([NOTE]);
      sample.create();
      sample.change(NOTE, lexicon(NOTE, {}, []));
      await refused([NOTE], 'a breaking change to its record');
    });

    it('keeps the rules of test mode', async () => {
      await expect(publish([NOTE], { test: false })).rejects.toThrow('only test mode');
      const requests: string[] = [];
      const spy: typeof fetch = (input, init) => {
        requests.push(String(input));
        return fetch(input, init);
      };
      const remotePlc = { ...env(), LEXICON_PLC_URL: 'https://plc.directory' };
      await expect(publish([NOTE], { env: remotePlc, fetch: spy })).rejects.toThrow(
        'identity directory on this machine',
      );
      expect(requests).toEqual([]);

      // A DID document that names a server elsewhere.
      const remotePds: typeof fetch = async (input, init) => {
        const response = await spy(input, init);
        if (!String(input).startsWith(network.plcUrl)) return response;
        const text = await response.text();
        return new Response(text.replace(network.pdsUrl, 'https://pds.invalid'));
      };
      await expect(publish([NOTE], { fetch: remotePds })).rejects.toThrow('PDS on this machine');
      expect(requests.every((url) => url.startsWith(network.plcUrl))).toBe(true);

      sample.folder.write('namespace.json', { namespace: 'net.sample' });
      await expect(publish([NOTE])).rejects.toThrow('only a test namespace');
    });
  });

  describe('writing', () => {
    it('publishes a group and records it', async () => {
      const { list } = await confirmed(['stage-1']);
      const status = sample.status();
      for (const type of [NOTE, TAG]) {
        const written = await record(type);
        expect(written?.value).toEqual({ $type: SCHEMA, ...lexicon(type) });
        expect(list).toContain(`${type}@${written?.cid}`);
        expect(status[type]).toEqual({
          group: 'stage-1',
          state: 'published',
          uri: `at://${account.did}/${SCHEMA}/${type}`,
          cid: written?.cid,
        });
      }
      expect(status[DRAFT]).toEqual({ group: 'stage-1', state: 'draft' });
      expect(await records()).toHaveLength(2);
    });

    it('refuses a missing, partial, added or stale list', async () => {
      const { list } = await publish(['stage-1']);
      const [first = '', second = ''] = list.split(',');
      for (const confirm of ['', first, `${list},${first}`, `${first},${second}x`]) {
        await expect(publish(['stage-1'], { confirm })).rejects.toThrow('confirmed list');
      }
      sample.change(NOTE, lexicon(NOTE, { extra: { type: 'boolean' } }));
      await expect(publish(['stage-1'], { confirm: list })).rejects.toThrow('confirmed list');
      expect(await records()).toEqual([]);
    });

    it('writes nothing again, and records a record that is already there', async () => {
      await confirmed([NOTE]);
      const status = sample.read('lexicons/status.json');
      sample.create();
      const requests: string[] = [];
      const spy: typeof fetch = (input, init) => {
        requests.push(String(input));
        return fetch(input, init);
      };
      const { list } = await publish([NOTE]);
      const { output } = await publish([NOTE], { confirm: list, fetch: spy });
      expect(output).toContain(`unchanged ${NOTE}`);
      expect(requests.filter((url) => url.includes('applyWrites'))).toEqual([]);
      expect(sample.read('lexicons/status.json')).toBe(status);
    });

    it('updates a record with a compatible change', async () => {
      // Published by the status file, the type could not change at all.
      await confirmed([NOTE]);
      sample.create();
      sample.change(NOTE, lexicon(NOTE, { extra: { type: 'boolean' } }));
      const { output } = await confirmed([NOTE]);
      expect(output).toContain(`update    ${NOTE}`);
      expect((await record(NOTE))?.cid).toBe(sample.status()[NOTE].cid);
    });

    it('changes nothing when the server refuses the writes', async () => {
      const status = sample.read('lexicons/status.json');
      const { list } = await publish(['stage-1']);
      // A repository that changed since it was read.
      const stale: typeof fetch = async (input, init) => {
        if (!String(input).includes('getLatestCommit')) return fetch(input, init);
        const cid = await recordCid({ stale: true });
        return new Response(JSON.stringify({ cid, rev: 'x' }));
      };
      await expect(publish(['stage-1'], { confirm: list, fetch: stale })).rejects.toThrow(
        'applyWrites',
      );
      expect(await records()).toEqual([]);
      expect(sample.read('lexicons/status.json')).toBe(status);
    });
  });

  describe('checking what is published', () => {
    it('passes, then fails for a changed file, and changes nothing', async () => {
      await confirmed(['stage-1']);
      const status = sample.read('lexicons/status.json');
      const before = await records();
      expect(await check()).toEqual([]);
      sample.change(NOTE, lexicon(NOTE, { extra: { type: 'boolean' } }), false);
      expect(await check()).toEqual([expect.stringMatching(`^${NOTE}: .*differs`)]);
      expect(sample.read('lexicons/status.json')).toBe(status);
      expect(await records()).toEqual(before);
    });

    it('fails for missing DNS, another account and a deleted record', async () => {
      await confirmed([NOTE]);
      const name = '_lexicon.note.sample.test';
      Reflect.deleteProperty(network.dns, name);
      expect(await check()).toEqual([expect.stringContaining(`${NOTE}: the DNS name ${name}`)]);
      const other = await network.account(`other${count}`);
      network.dns[name] = [`did=${other.did}`];
      expect(await check()).toEqual([expect.stringContaining('has no schema record')]);
      network.dns[name] = [`did=${account.did}`];
      const session = await xrpc(network.pdsUrl, 'com.atproto.server.createSession', {
        body: { identifier: account.did, password: account.password },
      });
      await xrpc(network.pdsUrl, 'com.atproto.repo.deleteRecord', {
        token: session.accessJwt,
        body: { repo: account.did, collection: SCHEMA, rkey: NOTE },
      });
      expect(await check()).toEqual([expect.stringContaining('has no schema record')]);
    });

    it('passes when nothing is published', async () => {
      expect(await check()).toEqual([]);
    });
  });

  describe('as commands', () => {
    /** Runs a script without blocking, because the servers run in this process. */
    function run(script: string, args: string[], extra: Record<string, string> = {}) {
      sample.folder.write('dns.json', network.dns);
      const child = spawn(
        process.execPath,
        [resolve(import.meta.dirname, '../scripts', script), ...args],
        {
          env: {
            ...process.env,
            ...env(),
            LEXICON_TEST_DNS: join(sample.folder.path, 'dns.json'),
            LEXICON_TEST_ROOT: sample.folder.path,
            ...extra,
          },
        },
      );
      let output = '';
      child.stdout.on('data', (data) => (output += data));
      child.stderr.on('data', (data) => (output += data));
      return new Promise<{ code: number | null; output: string }>((done) =>
        child.on('close', (code) => done({ code, output })),
      );
    }

    it('publishes and checks without printing the password', async () => {
      const dry = await run('publish-lexicons.mjs', ['stage-1', '--test']);
      expect(dry.code).toBe(0);
      const list = /--confirm (\S+)/.exec(dry.output)?.[1] ?? '';

      const wrong = 'wrong-password-123';
      const failed = await run('publish-lexicons.mjs', ['stage-1', '--test', '--confirm', list], {
        LEXICON_PASSWORD: wrong,
      });
      expect(failed.code).toBe(1);
      expect(failed.output).toContain('login failed');
      expect(failed.output).not.toContain(wrong);
      expect(await records()).toEqual([]);

      const bare = await run('publish-lexicons.mjs', ['stage-1', '--test', '--confirm']);
      expect(bare.code).toBe(1);

      const done = await run('publish-lexicons.mjs', ['stage-1', '--test', '--confirm', list]);
      expect(done.code).toBe(0);
      expect(done.output).not.toContain(account.password);
      expect(await records()).toHaveLength(2);

      const passing = await run('check-published.mjs', ['--test']);
      expect(passing.code).toBe(0);
      sample.change(TAG, lexicon(TAG, { extra: { type: 'boolean' } }), false);
      const failing = await run('check-published.mjs', ['--test']);
      expect(failing.code).toBe(1);
      expect(failing.output).toContain(TAG);
      expect(sample.read(`lexicons/${fileOf(TAG)}`)).toContain('extra');
    });
  });
});
