// Vectors of the files of private items (`layer.getFile`, `layer.uploadFile`
// and the file rules of `layer.requestChange`). Computes CIDs and signs with the
// libraries directly and writes the expected values by hand, so that the
// package's tests compare two paths.
import { P256Keypair, Secp256k1Keypair } from '@atproto/crypto';
import { createHash } from 'node:crypto';
import { CID } from 'multiformats/cid';
import { create } from 'multiformats/hashes/digest';

// Written in one piece, so that `set-namespace` renames them and signs again.
const GET = 'org.example.layer.getFile';
const UPLOAD = 'org.example.layer.uploadFile';
const TASK = 'org.example.task';
const ARTICLE = 'org.example.article';

const OWNER = 'did:plc:ana';
const OTHER_OWNER = 'did:plc:dan';
const APP = 'did:web:app.example';
const OTHER_APP = 'did:web:other.example';
const SERVER = 'did:web:layer.example#entity_layer';
const NOW = '2026-12-26T10:00:00Z';
const IAT = Date.parse(NOW) / 1000;
const DAY = 24 * 60 * 60;

const ITEM = `entity://${OWNER}/${TASK}/3lab2c`;
const SECOND = `entity://${OWNER}/${TASK}/3lab2d`;
const PUBLIC = `at://${OWNER}/${ARTICLE}/3lab2e`;

/** @param {number} seconds After `NOW`. */
const at = (seconds) => new Date(Date.parse(NOW) + seconds * 1000).toISOString();

/** @param {unknown} value */
const file = (value) => `${JSON.stringify(value, null, 2)}\n`;

/**
 * A file with its bytes in base64, its CID and the reference to it.
 *
 * @param {Buffer} bytes
 * @param {string} mimeType
 */
function fileOf(bytes, mimeType) {
  const digest = createHash('sha256').update(bytes).digest();
  // CIDv1 of codec raw (0x55) over SHA-256 (0x12).
  const cid = CID.createV1(0x55, create(0x12, digest)).toString();
  return {
    bytes: bytes.toString('base64'),
    cid,
    blob: { $type: 'blob', ref: { $link: cid }, mimeType, size: bytes.length },
  };
}

const NOTES = fileOf(Buffer.from('notes of the meeting'), 'text/plain');
const PLAN = fileOf(Buffer.from('plan of the venue'), 'text/plain');
const PAGE = fileOf(Buffer.from('<script>alert(1)</script>'), 'text/html');
const BINARY = fileOf(Buffer.from(Array.from({ length: 256 }, (_, i) => i)), 'image/png');
const JSON_FILE = fileOf(Buffer.from('{ "a" : 1 }\n'), 'application/json');

function cases() {
  return {
    cases: [
      { name: 'text', ...NOTES },
      { name: 'HTML, served only as a download', ...PAGE },
      { name: 'all 256 byte values', ...BINARY },
      { name: 'JSON, never parsed or rewritten', ...JSON_FILE },
    ],
  };
}

/**
 * @param {string} title
 * @param {{ blob: object }} [attached]
 */
const task = (title, attached) => ({
  $type: TASK,
  title,
  ...(attached ? { file: attached.blob } : {}),
  createdAt: NOW,
});

/**
 * @param {string[]} [operations]
 * @param {object} [changes]
 */
const grant = (operations = ['create', 'update', 'delete'], changes = {}) => ({
  do: 'grant',
  id: 'app',
  audience: APP,
  record: {
    $type: 'org.example.layer.grant',
    audience: APP,
    collections: [TASK, ARTICLE],
    access: 'write',
    operations,
    createdAt: NOW,
    ...changes,
  },
});

/**
 * @param {{ bytes: string, blob: { mimeType: string } }} uploaded
 * @param {object} expected
 * @param {object} [changes]
 */
const upload = (uploaded, expected, changes = {}) => ({
  do: 'upload',
  caller: APP,
  owner: OWNER,
  type: uploaded.blob.mimeType,
  body: uploaded.bytes,
  ...changes,
  expected,
});

/**
 * @param {{ blob: object }} uploaded
 * @param {number} [expiry] Seconds after `NOW`.
 */
const held = (uploaded, expiry = DAY) => ({ blob: uploaded.blob, expiresAt: at(expiry) });

/** @param {string} error */
const failed = (error) => ({ error });

const accepted = { status: 'accepted' };
const pending = { status: 'pending' };

/**
 * @param {string} operation
 * @param {string} uri
 * @param {object | undefined} record
 * @param {object} expected
 * @param {object} [changes]
 */
const change = (operation, uri, record, expected, changes = {}) => ({
  do: 'change',
  caller: APP,
  owner: OWNER,
  requestId: 'request-1',
  operation,
  uri,
  ...(record ? { record } : {}),
  ...changes,
  expected,
});

/**
 * @param {string} uri
 * @param {{ cid: string }} wanted
 * @param {{ bytes: string, blob: { mimeType: string } } | string} result The file, or the error.
 * @param {object} [changes]
 */
const get = (uri, wanted, result, changes = {}) => ({
  do: 'get',
  caller: APP,
  owner: OWNER,
  uri,
  cid: wanted.cid,
  ...changes,
  expected:
    typeof result === 'string'
      ? failed(result)
      : { body: result.bytes, type: result.blob.mimeType },
});

/** @param {{ cid: string }} of @param {boolean} expected */
const stored = (of, expected) => ({ do: 'stored', cid: of.cid, expected });

/** @param {number} seconds */
const wait = (seconds) => ({ do: 'wait', seconds });

/** @param {boolean} accept @param {'accepted' | 'rejected' | 'stale'} expected */
const decide = (accept, expected, requestId = 'request-1') => ({
  do: 'decide',
  requestId,
  accept,
  expected: { status: expected },
});

/**
 * An item that the owner made, with its files.
 *
 * @param {string} uri
 * @param {object} record
 * @param {{ bytes: string, blob: object }[]} files
 */
const item = (uri, record, ...files) => ({
  do: 'item',
  uri,
  record,
  files: files.map(({ bytes, blob }) => ({ bytes, blob })),
});

/**
 * @param {string} name
 * @param {object[]} steps
 * @param {object} [limits] Limits of the server that differ from the defaults.
 */
const scenario = (name, steps, limits) => ({ name, ...(limits ? { limits } : {}), steps });

const suggestOnly = grant(undefined, { access: 'suggest' });

function state() {
  /**
   * @param {{ blob: object } | undefined} attached
   * @param {object} expected
   * @param {object} [changes]
   */
  const create = (attached, expected, changes) =>
    change('create', ITEM, task('Book the venue', attached), expected, changes);

  return {
    cases: [
      scenario('upload, create, read', [
        grant(),
        upload(NOTES, held(NOTES)),
        create(NOTES, accepted),
        get(ITEM, NOTES, NOTES),
        wait(2 * DAY),
        get(ITEM, NOTES, NOTES),
      ]),
      scenario('a held file cannot be read, not even by the uploader', [
        grant(),
        create(undefined, accepted),
        upload(NOTES, held(NOTES)),
        get(ITEM, NOTES, 'FileNotFound'),
      ]),
      scenario('never used: gone after expiresAt', [
        grant(),
        upload(NOTES, held(NOTES)),
        wait(DAY - 1),
        stored(NOTES, true),
        wait(1),
        stored(NOTES, false),
        create(NOTES, failed('FileNotFound')),
      ]),
      scenario('uploading again extends the hold', [
        grant(),
        upload(NOTES, held(NOTES)),
        wait(3600),
        upload(NOTES, held(NOTES, DAY + 3600)),
        wait(DAY - 1),
        create(NOTES, accepted),
      ]),
      scenario('a suggestion older than expiresAt is accepted', [
        suggestOnly,
        upload(NOTES, held(NOTES)),
        create(NOTES, pending),
        wait(2 * DAY),
        stored(NOTES, true),
        decide(true, 'accepted'),
        get(ITEM, NOTES, NOTES),
      ]),
      scenario('a suggestion older than expiresAt is refused', [
        suggestOnly,
        upload(NOTES, held(NOTES)),
        create(NOTES, pending),
        wait(2 * DAY),
        decide(false, 'rejected'),
        stored(NOTES, false),
      ]),
      scenario('a suggestion takes over the hold', [
        suggestOnly,
        upload(NOTES, held(NOTES)),
        create(NOTES, pending),
        create(NOTES, failed('FileNotFound'), { requestId: 'request-2' }),
      ]),
      scenario('a new upload survives the refusal of a suggestion', [
        suggestOnly,
        upload(NOTES, held(NOTES)),
        create(NOTES, pending),
        upload(NOTES, held(NOTES)),
        decide(false, 'rejected'),
        stored(NOTES, true),
      ]),
      scenario('a suggestion is out of date when its item is deleted', [
        item(ITEM, task('Book the venue')),
        suggestOnly,
        upload(NOTES, held(NOTES)),
        change('update', ITEM, task('Book the venue', NOTES), pending),
        { do: 'delete', uri: ITEM },
        stored(NOTES, false),
        decide(true, 'stale'),
      ]),
      scenario(
        'waiting suggestions reach the limit',
        [
          suggestOnly,
          upload(NOTES, held(NOTES)),
          create(NOTES, pending),
          upload(PLAN, held(PLAN)),
          create(PLAN, pending, { requestId: 'request-2', uri: SECOND }),
          upload(PAGE, failed('UploadLimitReached')),
          upload(NOTES, held(NOTES)),
          decide(false, 'rejected', 'request-2'),
          upload(PAGE, held(PAGE)),
        ],
        { heldFiles: 2 },
      ),
      scenario(
        'the limit of bytes',
        [
          grant(),
          upload(NOTES, held(NOTES)),
          upload(PLAN, failed('UploadLimitReached')),
          create(NOTES, accepted),
          upload(PLAN, held(PLAN)),
        ],
        { heldBytes: 30 },
      ),
      scenario('the item stops using the file', [
        grant(),
        upload(NOTES, held(NOTES)),
        create(NOTES, accepted),
        change('update', ITEM, task('Book the venue'), accepted, { requestId: 'request-2' }),
        get(ITEM, NOTES, 'FileNotFound'),
        stored(NOTES, false),
      ]),
      scenario('a file stays while another item uses it', [
        item(ITEM, task('One', NOTES), NOTES),
        item(SECOND, task('Two', NOTES), NOTES),
        grant(),
        { do: 'delete', uri: ITEM },
        stored(NOTES, true),
        get(SECOND, NOTES, NOTES),
        { do: 'delete', uri: SECOND },
        stored(NOTES, false),
      ]),
      scenario('a file that the caller can read goes into a second item', [
        item(ITEM, task('One', NOTES), NOTES),
        grant(),
        change('create', SECOND, task('Two', NOTES), accepted),
        get(SECOND, NOTES, NOTES),
      ]),
      scenario('a grant with field limits reads every file', [
        item(ITEM, task('One', NOTES), NOTES),
        grant(['update'], { fields: ['/status'] }),
        get(ITEM, NOTES, NOTES),
      ]),
      scenario('grant removed between upload and use', [
        grant(),
        upload(NOTES, held(NOTES)),
        { do: 'revoke', id: 'app' },
        stored(NOTES, false),
        grant(),
        create(NOTES, failed('FileNotFound')),
      ]),
      scenario('held files go when the grant expires', [
        grant(undefined, { expiresAt: at(3600) }),
        upload(NOTES, held(NOTES)),
        wait(3600),
        stored(NOTES, false),
      ]),
      scenario('losing one of two grants deletes nothing', [
        grant(),
        { ...grant(), id: 'second' },
        upload(NOTES, held(NOTES)),
        { do: 'revoke', id: 'app' },
        create(NOTES, accepted),
      ]),
      scenario('a guessed CID', [
        item(SECOND, task('Secret', PLAN), PLAN),
        grant(['update'], { collections: undefined, items: [ITEM] }),
        item(ITEM, task('One')),
        get(ITEM, PLAN, 'FileNotFound'),
        get(ITEM, NOTES, 'FileNotFound'),
        change('update', ITEM, task('One', PLAN), failed('FileNotFound')),
        change('update', ITEM, task('One', NOTES), failed('FileNotFound')),
      ]),
      scenario('a file held by another caller', [
        grant(),
        {
          ...grant(),
          id: 'other',
          audience: OTHER_APP,
          record: { ...grant().record, audience: OTHER_APP },
        },
        upload(NOTES, held(NOTES)),
        create(NOTES, failed('FileNotFound'), { caller: OTHER_APP }),
      ]),
      scenario('a file held for another owner', [
        grant(),
        { ...grant(), id: 'dan', owner: OTHER_OWNER },
        upload(NOTES, held(NOTES), { owner: OTHER_OWNER }),
        create(NOTES, failed('FileNotFound')),
      ]),
      scenario('a changed type or size, then corrected', [
        grant(),
        upload(NOTES, held(NOTES)),
        create({ blob: { ...NOTES.blob, mimeType: 'text/html' } }, failed('InvalidRecord')),
        create({ blob: { ...NOTES.blob, size: 1 } }, failed('InvalidRecord')),
        create(NOTES, accepted),
      ]),
      scenario('the type of one upload does not change another', [
        item(ITEM, task('One', NOTES), NOTES),
        grant(),
        upload(NOTES, held({ blob: { ...NOTES.blob, mimeType: 'text/html' } }), {
          type: 'Text/HTML; charset=utf-8',
        }),
        get(ITEM, NOTES, NOTES),
      ]),
      scenario('a grant with only read access', [
        grant(undefined, { access: 'read' }),
        upload(NOTES, failed('ChangeNotAllowed')),
        stored(NOTES, false),
      ]),
      scenario('a grant with only delete', [
        grant(['delete']),
        upload(NOTES, failed('ChangeNotAllowed')),
        stored(NOTES, false),
      ]),
      scenario('no new file in a public record', [
        item(PUBLIC, { $type: ARTICLE, title: 'News' }),
        grant(),
        upload(NOTES, held(NOTES)),
        change(
          'update',
          PUBLIC,
          { $type: ARTICLE, title: 'News', image: NOTES.blob },
          failed('ChangeNotAllowed'),
        ),
        get(PUBLIC, NOTES, 'InvalidRequest'),
      ]),
    ],
  };
}

/** One scenario for each cell of the error table, and for the file mismatch. */
function errors() {
  /**
   * @param {string} method
   * @param {string} error
   * @param {object[]} steps The last one gets the error.
   * @param {object} [limits]
   */
  const cell = (method, error, steps, limits) => ({
    ...scenario(`${method}: ${error}`, steps, limits),
    method,
    error,
  });

  const unavailable = { do: 'account', state: 'unavailable' };
  const seeded = item(ITEM, task('One', NOTES), NOTES);

  return {
    cases: [
      cell('getFile', 'ItemNotFound', [seeded, get(ITEM, NOTES, 'ItemNotFound')]),
      cell('getFile', 'FileNotFound', [seeded, grant(), get(ITEM, PLAN, 'FileNotFound')]),
      cell('getFile', 'AccountUnavailable', [
        seeded,
        grant(),
        unavailable,
        get(ITEM, NOTES, 'AccountUnavailable'),
      ]),
      cell('uploadFile', 'ChangeNotAllowed', [upload(NOTES, failed('ChangeNotAllowed'))]),
      cell('uploadFile', 'FileTooLarge', [grant(), upload(NOTES, failed('FileTooLarge'))], {
        maxSize: 19,
      }),
      cell(
        'uploadFile',
        'UploadLimitReached',
        [grant(), upload(NOTES, held(NOTES)), upload(PLAN, failed('UploadLimitReached'))],
        { heldFiles: 1 },
      ),
      cell('uploadFile', 'InvalidFile', [
        grant(),
        upload(NOTES, failed('InvalidFile'), { body: '' }),
        upload(NOTES, failed('InvalidFile'), { declared: 21 }),
      ]),
      cell('uploadFile', 'AccountUnavailable', [
        grant(),
        { do: 'account', state: 'moving' },
        upload(NOTES, failed('AccountUnavailable')),
      ]),
      cell('requestChange', 'ItemNotFound', [
        seeded,
        change('update', ITEM, task('Two', NOTES), failed('ItemNotFound')),
      ]),
      cell('requestChange', 'FileNotFound', [
        grant(),
        change('create', ITEM, task('One', NOTES), failed('FileNotFound')),
      ]),
      cell('requestChange', 'ChangeNotAllowed', [
        seeded,
        grant(undefined, { access: 'read' }),
        change('update', ITEM, task('Two', NOTES), failed('ChangeNotAllowed')),
      ]),
      cell('requestChange', 'AccountUnavailable', [
        { ...grant(), waiting: true },
        change('create', ITEM, task('One'), failed('AccountUnavailable')),
      ]),
      cell('requestChange', 'InvalidRecord', [
        grant(),
        upload(NOTES, held(NOTES)),
        change(
          'create',
          ITEM,
          task('One', { blob: { ...NOTES.blob, size: 21 } }),
          failed('InvalidRecord'),
        ),
      ]),
    ],
  };
}

/**
 * A key that anyone can derive from its phrase. For tests only: never accept it.
 *
 * @param {typeof P256Keypair | typeof Secp256k1Keypair} Keypair
 * @param {string} name
 */
const testKey = (Keypair, name) =>
  Keypair.import(createHash('sha256').update(`public test key: ${name}`).digest());

/** @param {unknown} value */
const part = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

async function auth() {
  const k256 = await testKey(Secp256k1Keypair, 'file caller');
  const p256 = await testKey(P256Keypair, 'file caller');
  const stranger = await testKey(Secp256k1Keypair, 'file stranger');
  const caller = 'did:plc:app';

  /** @param {{ did(): string }} keypair */
  const document = (keypair) => ({
    id: caller,
    verificationMethod: [
      {
        id: `${caller}#atproto`,
        type: 'Multikey',
        controller: caller,
        publicKeyMultibase: keypair.did().slice('did:key:'.length),
      },
    ],
  });

  const claims = { iss: caller, aud: SERVER, lxm: GET, iat: IAT, exp: IAT + 60, jti: 'token-1' };

  /**
   * @param {object} [changes] Claims that differ.
   * @param {typeof k256 | typeof p256} [keypair]
   * @param {string} [typ]
   */
  const sign = async (changes = {}, keypair = k256, typ = 'JWT') => {
    const head = { typ, alg: keypair.jwtAlg };
    const signed = `${part(head)}.${part({ ...claims, ...changes })}`;
    const signature = await keypair.sign(Buffer.from(signed));
    return `${signed}.${Buffer.from(signature).toString('base64url')}`;
  };

  const accepted = { valid: true, jti: claims.jti, expiresAt: at(60) };

  /**
   * @param {string} name
   * @param {string} method The method that was called.
   * @param {string} token
   * @param {string | object} expected The reason of a refusal, or the result.
   * @param {object} [inputs] Inputs of the check that differ.
   */
  const given = (name, method, token, expected, inputs = {}) => ({
    name,
    method,
    token,
    didDocument: document(k256),
    audience: SERVER,
    caller,
    now: NOW,
    usedIds: /** @type {{ iss: string, jti: string }[]} */ ([]),
    ...inputs,
    expected: typeof expected === 'string' ? { valid: false, reason: expected } : expected,
  });

  const cases = [];
  for (const method of [GET, UPLOAD]) {
    const name = method.split('.').at(-1);
    const valid = await sign({ lxm: method });
    cases.push(
      given(`${name}: valid, ES256K`, method, valid, accepted),
      given(`${name}: valid, ES256`, method, await sign({ lxm: method }, p256), accepted, {
        didDocument: document(p256),
      }),
      given(
        `${name}: another issuer`,
        method,
        await sign({ lxm: method, iss: 'did:plc:stranger' }),
        'issuer',
      ),
      given(
        `${name}: signed with another key`,
        method,
        await sign({ lxm: method }, stranger),
        'signature',
      ),
      given(
        `${name}: wrong aud`,
        method,
        await sign({ lxm: method, aud: 'did:web:other.example#entity_layer' }),
        'audience',
      ),
      given(
        `${name}: token of the other method`,
        method,
        await sign({ lxm: method === GET ? UPLOAD : GET }),
        'method',
      ),
      given(`${name}: expired`, method, valid, 'expired', { now: at(60) }),
      given(`${name}: reused jti`, method, valid, 'replayed', {
        usedIds: [{ iss: caller, jti: claims.jti }],
      }),
      given(`${name}: wrong typ`, method, await sign({ lxm: method }, k256, 'at+jwt'), 'type'),
    );
  }
  return { cases };
}

export async function generate() {
  return {
    'cases.json': file(cases()),
    'auth.json': file(await auth()),
    'state.json': file(state()),
    'errors.json': file(errors()),
  };
}
