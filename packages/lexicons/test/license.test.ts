import { describe, expect, it } from 'vitest';
import {
  ALL_RIGHTS_RESERVED,
  appliesToVersion,
  isLicenseValue,
  statementCounts,
} from '../src/license.js';
import { isHomepageUrl } from '../src/editor.js';
import { readOrigin } from '../src/origin.js';

const cid = 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4';
const otherCid = 'bafyreie54ai2jwjnmuv524xwifld3glpqtutxz7ufnw2abu3pbct35dr7a';
const subject = { uri: 'at://did:plc:ana/site.standard.document/3lab2c', cid };
const statement = 'at://did:plc:ana/net.sample.statement/3lab2c';

describe('license values', () => {
  it.each(['CC-BY-4.0', 'MIT', 'GPL-2.0', ALL_RIGHTS_RESERVED])('accepts %s', (value) => {
    expect(isLicenseValue(value)).toBe(true);
  });

  it.each(['cc-by-4.0', 'MIT OR Apache-2.0', 'LicenseRef-Other', ''])('rejects "%s"', (value) => {
    expect(isLicenseValue(value)).toBe(false);
  });
});

describe('the account of a license statement', () => {
  it('counts in the account of the subject', () => {
    expect(statementCounts(statement, { subject })).toBe(true);
  });

  it.each([
    ['another account', 'at://did:plc:ben/net.sample.statement/3lab2c', subject.uri],
    ['a statement named by handle', 'at://ana.example.com/net.sample.statement/1', subject.uri],
    ['a subject named by handle', statement, 'at://ana.example.com/site.standard.document/1'],
    ['both by the same handle', 'at://ana.example.com/a.b.c/1', 'at://ana.example.com/a.b.c/2'],
    ['a subject that is not an at:// address', statement, 'https://sample.net/did:plc:ana'],
  ])('does not count: %s', (_case, at, uri) => {
    expect(statementCounts(at, { subject: { uri } })).toBe(false);
  });
});

describe('the version that a statement or tag names', () => {
  it('applies to that version', () => {
    expect(appliesToVersion({ subject }, { ...subject })).toBe(true);
  });

  it.each([
    ['an edited record', { ...subject, cid: otherCid }],
    ['another record', { ...subject, uri: 'at://did:plc:ana/site.standard.document/3lab9d' }],
  ])('does not apply to %s', (_case, shown) => {
    expect(appliesToVersion({ subject }, shown)).toBe(false);
  });
});

describe('reading an origin', () => {
  it.each(['human', 'ai-assisted', 'ai-generated'])('gives the known value %s', (origin) => {
    expect(readOrigin({ origin })).toBe(origin);
  });

  it.each([undefined, null, {}, { origin: 'Human' }, { origin: 'robot' }, { origin: 1 }])(
    'gives "not stated" for %o',
    (tag) => {
      expect(readOrigin(tag)).toBe('not-stated');
    },
  );
});

describe('the homepage of an editor', () => {
  it('accepts an https: URL', () => {
    expect(isHomepageUrl('https://editor.example/about?x=1')).toBe(true);
  });

  it.each([
    'http://editor.example/',
    'javascript:alert(1)',
    'https:editor.example',
    'https:///editor.example',
    ' https://editor.example/',
    '/about',
    '',
  ])('rejects "%s"', (url) => {
    expect(isHomepageUrl(url)).toBe(false);
  });
});
