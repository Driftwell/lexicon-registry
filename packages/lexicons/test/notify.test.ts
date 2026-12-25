import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  checkNoticeRequest,
  checkNoticeToken,
  findNoticeTarget,
  NOTICE_SCOPE,
} from '../src/notify.js';

const vectors = JSON.parse(
  readFileSync(join(import.meta.dirname, '../vectors/notify/cases.json'), 'utf8'),
) as {
  requests: { name: string; input: unknown; check: string }[];
  tokens: {
    name: string;
    token: string;
    didDocument: unknown;
    audience: string;
    sender: string;
    now: string;
    usedIds: { iss: string; jti: string }[];
    expected: { valid: boolean; expiresAt?: string };
  }[];
};

describe('notice requests', () => {
  it.each(vectors.requests)('$name', ({ input, check }) => {
    expect(checkNoticeRequest(input)).toBe(check);
  });

  it('refuses what is no object', () => {
    for (const input of [undefined, null, 'shared', []]) {
      expect(checkNoticeRequest(input)).toBe('malformed');
    }
  });
});

describe('notice tokens', () => {
  it.each(vectors.tokens)('$name', async (given) => {
    const check = await checkNoticeToken({
      token: given.token,
      didDocument: given.didDocument,
      audience: given.audience,
      uri: `entity://${given.sender}/net.sample.message/3lab7x`,
      now: new Date(given.now),
      remember: (iss, jti) => !given.usedIds.some((used) => used.iss === iss && used.jti === jti),
    });
    const { expiresAt } = given.expected;
    expect(check).toEqual(
      expiresAt === undefined
        ? given.expected
        : { ...given.expected, expiresAt: new Date(expiresAt) },
    );
  });

  it('refuses too long and unreadable tokens, another type and another algorithm', async () => {
    const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const check = (token: string) =>
      checkNoticeToken({
        token,
        didDocument: {},
        audience: 'did:web:layer.example#entity_layer',
        uri: 'entity://did:plc:ana/net.sample.message/3lab7x',
        now: new Date(),
        remember: () => true,
      });
    for (const [token, reason] of [
      ['a'.repeat(8001), 'too-long'],
      ['a.b', 'malformed'],
      [`${part({ typ: 'at+jwt', alg: 'ES256' })}.${part({})}.AAAA`, 'type'],
      [`${part({ alg: 'HS256' })}.${part({})}.AAAA`, 'algorithm'],
    ] as const) {
      expect(await check(token)).toEqual({ valid: false, reason });
    }
  });
});

describe('where a notice goes', () => {
  const service = 'did:web:layer.example#entity_layer';
  const declaration = {
    $type: 'org.example.layer.declaration',
    service,
    keys: [{ key: 'did:key:zKey', validFrom: '2026-01-01T00:00:00Z' }],
    createdAt: '2026-01-01T00:00:00Z',
  };
  const didDocument = {
    id: 'did:web:layer.example',
    service: [{ id: '#entity_layer', serviceEndpoint: 'https://layer.example' }],
  };

  it('goes to the layer service of the declaration', () => {
    expect(findNoticeTarget({ declaration, didDocument })).toEqual({
      result: 'send',
      url: 'https://layer.example/xrpc/org.example.layer.notify',
      audience: service,
    });
    expect(NOTICE_SCOPE).toBe('rpc:org.example.layer.notify?aud=*');
  });

  it('goes nowhere without a layer or with an invalid declaration', () => {
    const left = { ...declaration, service: undefined };
    expect(findNoticeTarget({ declaration: undefined })).toEqual({ result: 'no-layer' });
    expect(findNoticeTarget({ declaration: left })).toEqual({ result: 'no-layer' });
    for (const invalid of [{ ...declaration, service: 'layer.example' }, {}]) {
      expect(findNoticeTarget({ declaration: invalid, didDocument })).toEqual({
        result: 'invalid',
      });
    }
    expect(findNoticeTarget({ declaration, didDocument: {} })).toEqual({ result: 'invalid' });
  });
});
