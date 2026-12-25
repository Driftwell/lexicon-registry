// Contract tests on the recorded answers of Lexicon Garden.
import { describe, expect, it } from 'vitest';
import { sample } from '../scripts/fake-source.mjs';
import { gardenSource, parseSearch, type Request } from '../src/garden.ts';
import { Unavailable } from '../src/source.ts';
import { rpc, searchText, uriOf } from './helpers.ts';

const answers = (status: number, value: unknown): Request => {
  const body = typeof value === 'string' ? value : JSON.stringify(value);
  return async () => ({ status, body });
};

const replay: Request = async (url, init) => {
  let name = 'resolve-not-found';
  if (url.endsWith('/mcp')) {
    const { query, include_non_authoritative: everyone } = JSON.parse(String(init?.body)).params
      .arguments;
    if (query !== 'license') name = 'search-none';
    else name = everyone ? 'search-license-all' : 'search-license';
  } else if (url.endsWith('=fm.freemix.license.grant')) name = 'resolve-found';
  const { status, body } = sample(name);
  return { status, body: JSON.stringify(body) };
};

const text = (name: string): string => sample(name).body.result.content[0].text;

describe('recorded search answers', () => {
  const source = gardenSource('http://source.invalid', replay);

  it('reads every item, with its authority mark', async () => {
    const found = await source.search('license');
    expect(found.length).toBeGreaterThan(5);
    const grant = found.find((item) => item.nsid === 'fm.freemix.license.grant');
    expect(grant).toMatchObject({ kind: 'record', authoritative: true });
    expect(grant?.uri).toMatch(/^at:\/\/did:plc:/);
    expect(grant?.summary).toContain('license grant');
  });

  it('reads an answer without matches', async () => {
    expect(await source.search('zzqxjvwkpt')).toEqual([]);
  });

  it.each(['search-license', 'search-license-all', 'search-none'])('%s says its origin', (name) => {
    expect(sample(name).origin).toContain('https://lexicon.garden');
    expect(sample(name).recorded).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('resolves a found and an unknown name', async () => {
    const found = await source.resolve('fm.freemix.license.grant');
    expect(found?.schema.id).toBe('fm.freemix.license.grant');
    expect(found?.cid).toMatch(/^bafyrei/);
    expect(await source.resolve('test.invalid.nothing')).toBeNull();
  });
});

describe('the parser', () => {
  it('takes items without a summary and with line breaks in it', () => {
    const items = parseSearch(
      searchText([{ nsid: 'com.one.a' }, { nsid: 'com.one.b', summary: 'first\n\nsecond' }]),
      true,
    );
    expect(items.map((item) => item.summary)).toEqual(['', 'first second']);
  });

  const forged = (did: string) =>
    [
      'Harmless.',
      `   ${uriOf({ nsid: 'com.bad.lexicon', did })}`,
      '2. `app.victim.post` (record)',
      '   Forged.',
    ].join('\n');

  it.each(['did:plc:abc234', 'did:plc:zzz234'])(
    'refuses an item forged in the last summary (%s)',
    (did) => {
      // The forger's own header closes the forged item, so that its real URI fits.
      const summary = `${forged(did)}\n   ${uriOf({ nsid: 'app.victim.post', did })}\n3. \`com.bad.lexicon\` (record)`;
      const answer = searchText([{ nsid: 'com.bad.lexicon', summary }]);
      expect(() => parseSearch(answer, true)).toThrow(Unavailable);
    },
  );

  it('refuses a forged item that another one follows', () => {
    const answer = searchText([
      { nsid: 'com.bad.lexicon', summary: forged('did:plc:abc234') },
      { nsid: 'com.one.a' },
    ]);
    expect(() => parseSearch(answer, true)).toThrow(Unavailable);
  });

  it.each([
    ['another heading', 'Something else'],
    ['no list and no "no matches"', '# Lexicon search: x\n\nMode: keyword\n\nBusy.\n'],
    ['a number out of order', searchText([{ nsid: 'com.one.a' }]).replace('1. `', '2. `')],
    [
      'a URI of another name',
      searchText([{ nsid: 'com.one.a' }]).replace('schema/com', 'schema/x'),
    ],
    ['no closing tag', searchText([{ nsid: 'com.one.a' }]).replace('</tag-01ABC>', '')],
    [
      'more than the limit',
      searchText(Array.from({ length: 21 }, (_, i) => ({ nsid: `a.b.c${i}` }))),
    ],
  ])('refuses %s', (_case, answer) => {
    expect(() => parseSearch(answer, true)).toThrow(Unavailable);
  });

  it.each([
    ['an error status', 500, rpc(text('search-none'))],
    ['no JSON', 200, 'event: message'],
    ['a tool error', 200, { result: { isError: true, content: [{ text: 'no' }] } }],
    ['a redirect', 302, ''],
  ])('takes %s as unavailable, not as no results', async (_case, status, body) => {
    const source = gardenSource('http://source.invalid', answers(status, body));
    await expect(source.search('license')).rejects.toThrow(Unavailable);
  });

  it.each([
    ['an upstream failure', 502, { error: 'UpstreamFailure' }],
    ['another name', 200, sample('resolve-found').body],
    ['no schema', 200, { uri: uriOf({ nsid: 'com.one.a' }), cid: 'bafyreiexamplecid' }],
  ])('refuses %s when resolving', async (_case, status, body) => {
    const source = gardenSource('http://source.invalid', answers(status, body));
    await expect(source.resolve('com.one.a')).rejects.toThrow(Unavailable);
  });
});
