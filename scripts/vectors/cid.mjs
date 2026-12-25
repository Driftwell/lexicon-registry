// Vectors of record CIDs: records in their JSON form with their CIDs, and
// records that have none. Computed with the libraries directly, not with the
// package's code; the package's tests also encode each record on their own.
import { jsonToLex } from '@atproto/lex';
import { cidForLex } from '@atproto/lex-cbor';

const link = 'bafyreifrkdbnkvfjujntdaeigolnrjj3srrs53tfixjhmacclps72qlov4';
// The CID of the raw bytes "hello".
const file = 'bafkreibm6jg3ux5qumhcn2b3flc3tyu6dmlb4xa7u5bf44yegnrjhc4yeq';
const blob = { $type: 'blob', ref: { $link: file }, mimeType: 'text/plain', size: 5 };

/** @type {[string, Record<string, unknown>][]} */
const records = [
  ['empty record', {}],
  [
    'record with a type',
    { $type: 'net.sample.note', text: 'Hello', createdAt: '2026-12-25T10:00:00Z' },
  ],
  ['fields in one order', { a: 1, b: 2, aa: 3 }],
  ['fields in another order', { aa: 3, b: 2, a: 1 }],
  ['keys ordered by their length in bytes', { é: 1, zz: 2, z: 3, '€': 4, aaaa: 5 }],
  ['nested objects and arrays', { a: { b: [{ c: [] }, [1, [2]], {}] } }],
  ['text that is not ASCII', { text: 'Ünïcode, 漢字, 😀 and a\u0000zero' }],
  ['text of 300 characters', { text: 'x'.repeat(300) }],
  ['é as one code point', { text: '\u00e9' }],
  ['é as a letter and a combining mark', { text: 'e\u0301' }],
  [
    'integers at the limits of their sizes',
    { n: [0, 23, 24, 255, 256, 65535, 65536, 4294967295, 4294967296, 9007199254740991] },
  ],
  ['negative integers', { n: [-1, -24, -25, -256, -257, -4294967297, -9007199254740991] }],
  ['null and booleans', { a: null, b: true, c: false }],
  ['link', { ref: { $link: link } }],
  ['bytes', { data: { $bytes: 'AAECAwQF' } }],
  ['empty bytes', { data: { $bytes: '' } }],
  ['blob of a file', { $type: 'net.sample.note', file: blob }],
];

/** @type {[string, unknown][]} */
const refused = [
  ['array as the record', [1]],
  ['text as the record', 'a'],
  ['null as the record', null],
  ['link as the record', { $link: link }],
  ['number that is not whole', { n: 1.5 }],
  ['integer above the limit', { n: 9007199254740992 }],
  ['integer below the limit', { n: -9007199254740992 }],
  ['lone surrogate in text', { text: '\ud800' }],
  ['lone surrogate in a key', { '\udc00': 1 }],
  ['__proto__ key', JSON.parse('{ "__proto__": 1 }')],
  ['empty $type', { $type: '' }],
  ['$type that is not text', { a: { $type: 1 } }],
  ['$link that is not a CID', { a: { $link: 'x' } }],
  ['$link with another field', { a: { $link: link, b: 1 } }],
  ['$bytes that are not base64', { a: { $bytes: '!' } }],
  [
    'blob without a size',
    { file: { $type: 'blob', ref: { $link: file }, mimeType: 'text/plain' } },
  ],
];

export async function generate() {
  const cases = [];
  for (const [name, record] of records) {
    const value = /** @type {any} */ (jsonToLex(/** @type {any} */ (record), { strict: true }));
    cases.push({ name, record, cid: (await cidForLex(value)).toString() });
  }
  cases.push(...refused.map(([name, record]) => ({ name, record, refused: true })));
  return { 'cases.json': `${JSON.stringify({ cases }, null, 2)}\n` };
}
