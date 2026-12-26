// Notices between layer servers (`layer.notify`). The rules are in
// docs/signed-copies.md. The functions take data and make no network calls.
import { isRequestId } from './change-requests.js';
import { layerEndpoint } from './did-document.js';
import { parseEntityUri } from './entity-uri.js';
import * as notify from './generated/org/example/layer/notify.defs.js';
import { readDeclaration } from './layer-records.js';
import { parseText } from './parse-text.js';
import {
  checkServiceToken,
  type ServiceTokenCheck,
  type ServiceTokenFailure,
} from './service-token.js';

/** Lengths are in characters, times in seconds. */
export const NOTICE_LIMITS = Object.freeze({
  noticeIdMax: 128,
  token: 8000,
  /** How long a sender may retry. */
  retry: 3 * 24 * 60 * 60,
  /** How long a receiver should remember a `noticeId`. */
  remember: 7 * 24 * 60 * 60,
});

/**
 * The OAuth scope that a sender's server needs to ask the sender's PDS for the
 * token of `notify`. The audience is any, because recipients are not known in
 * advance.
 */
export const NOTICE_SCOPE = `rpc:${notify.$lxm}?aud=*`;

/** The input of `notify`. */
export type NoticeRequest = notify.$InputBody;

const FIELDS = ['event', 'uri', 'collection', 'noticeId'];

/**
 * Checks the input of a notice: its four fields in their form and nothing else,
 * so that it carries no content. Refuse a `malformed` one with `InvalidRequest`.
 */
export function checkNoticeRequest(input: unknown): 'valid' | 'malformed' {
  const parsed = parseText<NoticeRequest>(notify.$input.schema, input);
  if (!parsed || !Object.keys(input as object).every((name) => FIELDS.includes(name))) {
    return 'malformed';
  }
  const { uri, collection, noticeId } = parsed;
  try {
    return parseEntityUri(uri).type === collection && isRequestId(noticeId) ? 'valid' : 'malformed';
  } catch {
    return 'malformed';
  }
}

export type NoticeTokenFailure = ServiceTokenFailure;

export type NoticeTokenCheck =
  | { valid: true; sender: string; jti: string; expiresAt: Date }
  | Extract<ServiceTokenCheck, { valid: false }>;

/**
 * Checks the service token of a notice, before any account data is read. It
 * must be signed by the account of the owner in `uri`, who is the sender. The
 * first failure wins. A repeated `noticeId` is not a matter of the token.
 *
 * @param options.token The bearer token.
 * @param options.didDocument The document of the sender, resolved by the server.
 * @param options.audience The receiver's own DID, `#` and service ID.
 * @param options.uri The `uri` of the input, which passed `checkNoticeRequest`.
 * @param options.remember As for `checkMoveToken`.
 * @throws {TypeError} When `now` is not a time.
 */
export async function checkNoticeToken(options: {
  token: string;
  didDocument: unknown;
  audience: string;
  uri: string;
  now: Date;
  remember: (iss: string, jti: string, expiresAt: Date) => boolean | Promise<boolean>;
}): Promise<NoticeTokenCheck> {
  const { uri, ...rest } = options;
  let sender: string | undefined;
  try {
    sender = parseEntityUri(uri).did;
  } catch {
    sender = undefined;
  }
  const check = await checkServiceToken({
    ...rest,
    issuer: sender,
    method: notify.$lxm,
    maxLength: NOTICE_LIMITS.token,
  });
  // A valid token has the sender as its issuer.
  return check.valid ? { ...check, sender: sender as string } : check;
}

export type NoticeTarget =
  | {
      result: 'send';
      /** The address of the method, without the `owner` parameter. */
      url: string;
      /** The `aud` of the token. */
      audience: string;
    }
  | { result: 'no-layer' }
  | { result: 'invalid' };

/**
 * Where a notice goes. Read the recipient's declaration again before every try.
 *
 * - `send`: call `url`. Refuse private network addresses and follow no redirect.
 * - `no-layer`: send nothing and stop retrying; the owner can send a link.
 * - `invalid`: contact no server.
 *
 * @param options.declaration As for `readDeclaration`: `undefined` only if the
 *   PDS answered that there is none.
 * @param options.didDocument The document of the DID that the declaration names.
 */
export function findNoticeTarget(options: {
  declaration: unknown;
  didDocument?: unknown;
}): NoticeTarget {
  const reading = readDeclaration(options.declaration);
  if (reading.result !== 'layer') return reading;
  const endpoint = layerEndpoint(options.didDocument, reading.did, reading.serviceId);
  if (endpoint === undefined) return { result: 'invalid' };
  return { result: 'send', url: `${endpoint}/xrpc/${notify.$lxm}`, audience: reading.service };
}
