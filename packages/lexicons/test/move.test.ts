import { describe, expect, it } from 'vitest';
import { $lxm } from '../src/generated/org/example/layer/confirmMove.defs.js';
import {
  acceptsChangesDuringMove,
  answerMove,
  cancelMove,
  checkMoveRequest,
  checkMoveToken,
  createMoveId,
  findMoveSource,
  isMoveId,
  MOVE_SCOPE,
  readMoveAnswer,
  renewDeclaration,
  takeOverDeclaration,
  type StoredMove,
} from '../src/move.js';
import {
  at,
  CID,
  declaration,
  keys,
  NEW,
  NOW,
  OLD,
  oldDocument,
  openMove,
  OTHER,
  OTHER_CID,
  OWNER,
  ownerDocument,
  request,
  token,
  usedIds,
} from './move-helpers.js';

const current = { record: declaration(), cid: CID };

const answer = (changes: Partial<Parameters<typeof answerMove>[0]> = {}) =>
  answerMove({
    request,
    moves: [openMove],
    declaration: current,
    service: OLD,
    now: NOW,
    ...changes,
  });

const held: StoredMove = {
  ...openMove,
  hold: { newService: NEW, heldUntil: at(300).toISOString() },
};

describe('the request', () => {
  it('has a new move ID of 22 characters each time', () => {
    const id = createMoveId();
    expect(id).toHaveLength(22);
    expect(isMoveId(id)).toBe(true);
    expect(createMoveId()).not.toBe(id);
    expect(checkMoveRequest({ ...request, moveId: id })).toBe('valid');
  });

  it.each([
    ['a short move ID', { moveId: 'a'.repeat(21) }],
    ['a long move ID', { moveId: 'a'.repeat(129) }],
    ['a move ID of other characters', { moveId: `${'a'.repeat(22)}+` }],
    ['no service ID', { newService: 'did:web:new.example' }],
    ['no CID', { manifestCid: 'x' }],
    ['a missing field', { manifestCid: undefined }],
  ])('is refused with %s', (_, changes) => {
    expect(checkMoveRequest({ ...request, ...changes })).toBe('malformed');
  });

  it('has a scope for any audience', () => {
    expect(MOVE_SCOPE).toBe(`rpc:${$lxm}?aud=*`);
  });
});

describe('reading an answer', () => {
  const positive = { open: true, heldUntil: at(300).toISOString(), declarationCid: CID };

  it('reads a complete positive answer and ignores unknown fields', () => {
    expect(readMoveAnswer({ ...positive, more: 1 })).toEqual(positive);
  });

  it.each([
    ['open: false', { open: false }],
    ['a negative answer with other fields', { ...positive, open: false }],
    ['no declarationCid', { ...positive, declarationCid: undefined }],
    ['no heldUntil', { ...positive, heldUntil: undefined }],
    ['a bad heldUntil', { ...positive, heldUntil: 'soon' }],
    ['a bad declarationCid', { ...positive, declarationCid: 'x' }],
    ['open as a string', { ...positive, open: 'true' }],
    ['AccountUnavailable', { error: 'AccountUnavailable' }],
    ['a rate limit', { error: 'RateLimitExceeded' }],
    ['an authentication error', { error: 'AuthenticationRequired' }],
    ['a server error', { error: 'InternalServerError' }],
    ['no response', undefined],
    ['text', 'true'],
  ])('reads %s as negative', (_, body) => {
    expect(readMoveAnswer(body)).toEqual({ open: false });
  });
});

describe('the answer of the old server', () => {
  const no = { answer: { open: false } };

  it('confirms an open move and holds it for 5 minutes', () => {
    const heldUntil = at(300).toISOString();
    expect(answer()).toEqual({
      answer: { open: true, heldUntil, declarationCid: CID },
      hold: { newService: NEW, heldUntil },
    });
  });

  it.each<[string, Partial<Parameters<typeof answerMove>[0]>]>([
    ['an unknown move', { moves: [] }],
    ['a cancelled move', { moves: [{ ...openMove, state: 'cancelled' }] }],
    ['a move being cancelled', { moves: [{ ...held, state: 'cancelling' }] }],
    ['another export', { request: { ...request, manifestCid: OTHER_CID } }],
    ['changed data', { moves: [{ ...openMove, changed: true }] }],
    ['another move that is confirmed', { moves: [openMove, { ...held, moveId: 'other' }] }],
    ['no declaration', { declaration: undefined }],
    ['an invalid declaration', { declaration: { record: {}, cid: CID } }],
    ['no service', { declaration: { record: declaration({ service: undefined }), cid: CID } }],
    ['another server', { declaration: { record: declaration({ service: OTHER }), cid: CID } }],
  ])('is exactly open: false for %s', (_, changes) => {
    expect(answer(changes)).toEqual(no);
  });

  it('gives a fresh hold to a repeated call', () => {
    expect(answer({ moves: [held], now: at(120) }).hold?.heldUntil).toBe(at(420).toISOString());
  });

  it('holds the move for one new server until the hold ends', () => {
    const other = { ...request, newService: OTHER };
    expect(answer({ moves: [held], request: other, now: at(299) })).toEqual(no);
    expect(answer({ moves: [held], request: other, now: at(300) }).answer.open).toBe(true);
  });

  it('accepts no changes from a positive answer until the move is cancelled', () => {
    expect(acceptsChangesDuringMove([openMove])).toBe(true);
    expect(acceptsChangesDuringMove([held])).toBe(false);
    expect(acceptsChangesDuringMove([{ ...held, state: 'cancelling' }])).toBe(false);
    expect(acceptsChangesDuringMove([{ ...held, state: 'cancelled' }])).toBe(true);
  });

  it('cancels only after the hold, with a write once it has confirmed', () => {
    expect(cancelMove(openMove, NOW)).toBe('cancel');
    expect(cancelMove(held, at(299))).toBe('refused');
    expect(cancelMove(held, at(300))).toBe('write');
    expect(cancelMove({ ...held, state: 'cancelling' }, at(900))).toBe('write');
  });
});

describe.each(Object.entries(keys))('the token, %s', (_, create) => {
  const check = async (
    claims: Record<string, unknown> = {},
    options: {
      header?: Record<string, unknown>;
      remember?: (iss: string, jti: string) => boolean;
      now?: Date;
    } = {},
  ) => {
    const keypair = await create();
    return checkMoveToken({
      token: await token(keypair, claims, options.header),
      didDocument: ownerDocument(keypair),
      audience: OLD,
      owner: OWNER,
      now: options.now ?? NOW,
      remember: options.remember ?? usedIds(),
    });
  };

  it('is accepted when the owner signed it for this server and method', async () => {
    expect(await check()).toEqual({ valid: true, jti: 'id-1', expiresAt: at(60) });
  });

  it.each([
    ['issuer', 'the new server as issuer', { iss: 'did:web:new.example' }],
    ['issuer', 'another owner', { iss: 'did:plc:ben' }],
    ['audience', 'another audience', { aud: OTHER }],
    ['audience', 'an audience without service ID', { aud: 'did:web:old.example' }],
    ['method', 'another method', { lxm: 'com.atproto.repo.createRecord' }],
    ['method', 'no method', { lxm: undefined }],
    ['malformed', 'no expiry', { exp: undefined }],
    ['malformed', 'no ID', { jti: undefined }],
  ])('is refused as %s with %s', async (reason, _name, claims) => {
    expect(await check(claims)).toEqual({ valid: false, reason });
  });

  it('is refused with another type', async () => {
    expect(await check({}, { header: { typ: 'connect-request+jwt' } })).toEqual({
      valid: false,
      reason: 'type',
    });
  });

  it('is refused when another key signed it', async () => {
    const [owner, other] = [await create(), await create()];
    const result = await checkMoveToken({
      token: await token(other),
      didDocument: ownerDocument(owner),
      audience: OLD,
      owner: OWNER,
      now: NOW,
      remember: usedIds(),
    });
    expect(result).toEqual({ valid: false, reason: 'signature' });
  });

  it('is refused when it has expired', async () => {
    expect(await check({}, { now: at(60) })).toEqual({ valid: false, reason: 'expired' });
  });

  it('is refused when its ID was used', async () => {
    expect(await check({}, { remember: () => false })).toEqual({
      valid: false,
      reason: 'replayed',
    });
  });

  it('does not use up the ID of a refused token', async () => {
    const remember = usedIds();
    await check({ aud: OTHER }, { remember });
    expect((await check({}, { remember })).valid).toBe(true);
    expect((await check({}, { remember })).valid).toBe(false);
  });
});

describe('finding the old server', () => {
  const find = (record: unknown, didDocument: unknown = oldDocument()) =>
    findMoveSource({ declaration: record, didDocument, ownService: NEW });

  it('asks the server that the declaration names', () => {
    expect(find(declaration())).toEqual({
      result: 'ask',
      url: `https://old.example/xrpc/${$lxm}`,
      audience: OLD,
    });
  });

  it('is a recovery without a declaration or a service', () => {
    expect(find(undefined)).toEqual({ result: 'recovery' });
    expect(find(declaration({ service: undefined }))).toEqual({ result: 'recovery' });
  });

  it('tells a declaration that names the caller', () => {
    expect(find(declaration({ service: NEW }))).toEqual({ result: 'here' });
  });

  it.each([
    ['an invalid service', declaration({ service: 'x' }), oldDocument()],
    ['an http: endpoint', declaration(), oldDocument('http://old.example')],
    ['no DID document', declaration(), {}],
  ])('is invalid with %s', (_, record, didDocument) => {
    expect(find(record, didDocument)).toEqual({ result: 'invalid' });
  });
});

describe('writing the declaration', () => {
  const options = { service: NEW, key: 'did:key:zNew', now: NOW };

  it('adds the service and key and ends the old keys, which stay listed', () => {
    const before = declaration({ service: undefined });
    expect(takeOverDeclaration(before, options)).toMatchObject({
      service: NEW,
      createdAt: before.createdAt,
      updatedAt: NOW.toISOString(),
      keys: [
        { ...before.keys[0], validUntil: NOW.toISOString() },
        { key: 'did:key:zNew', validFrom: NOW.toISOString() },
      ],
    });
  });

  it('makes a declaration when there is none', () => {
    expect(takeOverDeclaration(undefined, options).keys).toHaveLength(1);
  });

  it('refuses an invalid value', () => {
    expect(() => takeOverDeclaration({}, options)).toThrow(TypeError);
    expect(() => takeOverDeclaration(undefined, { ...options, service: 'x' })).toThrow(TypeError);
    expect(() => takeOverDeclaration(undefined, { ...options, key: 'x' })).toThrow(TypeError);
    expect(() => renewDeclaration({}, NOW)).toThrow(TypeError);
  });

  it('always writes a later updatedAt, also with a clock that is behind', () => {
    const before = declaration({ updatedAt: at(3600).toISOString() });
    const later = new Date(at(3600).getTime() + 1).toISOString();
    expect(renewDeclaration(before, NOW)).toEqual({ ...before, updatedAt: later });
    expect(takeOverDeclaration(before, options).updatedAt).toBe(later);
    expect(renewDeclaration(declaration(), NOW).updatedAt).toBe(NOW.toISOString());
  });
});
