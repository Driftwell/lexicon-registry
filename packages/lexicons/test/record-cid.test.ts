import { jsonToLex } from '@atproto/lex';
import { recordCid } from '@driftwell/lexicons';
import { describe, expect, it } from 'vitest';

const link = 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4';
const file = 'bafkreifjjcie6lypi6ny7amxnfftagclbuxndqonfipmb64f2km2devei4';
const blob = { $type: 'blob', ref: { $link: file }, mimeType: 'text/plain', size: 5 };

describe('the CID of a record', () => {
  it('is CIDv1, DAG-CBOR, SHA-256, as text', async () => {
    expect(await recordCid({})).toMatch(/^bafyrei[a-z2-7]{52}$/);
  });

  it('does not depend on the order of fields', async () => {
    expect(await recordCid({ a: 1, b: { c: 2, d: 3 } })).toBe(
      await recordCid({ b: { d: 3, c: 2 }, a: 1 }),
    );
  });

  it('is the same from the JSON form and the decoded form', async () => {
    const json = { link: { $link: link }, data: { $bytes: 'AAEC' }, file: blob, list: [1, null] };
    const decoded = jsonToLex(json, { strict: true });
    const cid = await recordCid(json);
    expect(await recordCid(decoded)).toBe(cid);
    expect(await recordCid({ ...json, data: { $bytes: 'AAEC' }, absent: undefined })).toBe(cid);
    expect(await recordCid({ ...json, data: Buffer.from([0, 1, 2]) })).toBe(cid);
  });

  it('takes decoded bytes of any length that the JSON form takes', async () => {
    const bytes = new Uint8Array(200_000).fill(7);
    expect(await recordCid({ data: bytes })).toBe(
      await recordCid({ data: { $bytes: Buffer.from(bytes).toString('base64') } }),
    );
  });

  it('encodes links and bytes as such, not as their JSON text', async () => {
    expect(await recordCid({ a: { $link: link } })).not.toBe(await recordCid({ a: link }));
    expect(await recordCid({ a: { $bytes: 'AAEC' } })).not.toBe(await recordCid({ a: 'AAEC' }));
  });

  it('keeps text as it is', async () => {
    expect(await recordCid({ a: '\u00e9' })).not.toBe(await recordCid({ a: 'e\u0301' }));
  });

  it('takes $bytes with complete padding or none', async () => {
    const cid = await recordCid({ a: { $bytes: 'AA' } });
    expect(await recordCid({ a: { $bytes: 'AA==' } })).toBe(cid);
  });

  it('does not change the record', async () => {
    const record = { a: { $link: link }, b: undefined, c: new Uint8Array([1]) };
    await recordCid(record);
    expect(record).toEqual({ a: { $link: link }, b: undefined, c: new Uint8Array([1]) });
  });

  class Note {
    text = 'a';
  }
  const cycle: Record<string, unknown> = {};
  cycle.self = cycle;

  it.each<[string, unknown]>([
    ['a top-level array', [1]],
    ['a top-level string', 'a'],
    ['a top-level number', 1],
    ['null', null],
    ['nothing', undefined],
    ['a top-level link', { $link: link }],
    ['top-level bytes', new Uint8Array([1])],
    ['a float', { a: 1.5 }],
    ['NaN', { a: NaN }],
    ['an infinite number', { a: Infinity }],
    ['an integer that is too large', { a: 2 ** 53 }],
    ['an integer that is too small', { a: -(2 ** 53) }],
    ['a lone surrogate in a string', { a: '\ud800' }],
    ['a lone surrogate in a key', { '\udc00': 1 }],
    ['a "__proto__" key', JSON.parse('{"__proto__": 1}')],
    ['an empty $type', { $type: '' }],
    ['a $type that is not text', { a: { $type: 1 } }],
    ['a bad $link', { a: { $link: 'x' } }],
    ['$bytes with incomplete padding', { a: { $bytes: 'AA=' } }],
    ['an object with equal / and bytes', { a: { '/': 'a', bytes: 'a' } }],
    ['a $link with another field', { a: { $link: link, b: 1 } }],
    ['bad $bytes', { a: { $bytes: '!' } }],
    ['a blob without a size', { a: { ...blob, size: undefined } }],
    ['a Date', { a: new Date(0) }],
    ['a Map', { a: new Map() }],
    ['a class instance', new Note()],
    ['a function', { a: () => 1 }],
    ['a BigInt', { a: 1n }],
    ['undefined in an array', { a: [undefined] }],
    ['a hole in an array', { a: new Array(1) }],
    ['a cycle', cycle],
  ])('is refused for %s', async (_case, record) => {
    await expect(recordCid(record)).rejects.toThrow();
  });
});
