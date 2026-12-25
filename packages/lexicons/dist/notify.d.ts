import * as notify from './generated/org/example/layer/notify.defs.js';
import { type ServiceTokenCheck, type ServiceTokenFailure } from './service-token.js';
/** Lengths are in characters, times in seconds. */
export declare const NOTICE_LIMITS: Readonly<{
    noticeIdMax: 128;
    token: 8000;
    /** How long a sender may retry. */
    retry: number;
    /** How long a receiver should remember a `noticeId`. */
    remember: number;
}>;
/**
 * The OAuth scope that a sender's server needs to ask the sender's PDS for the
 * token of `notify`. The audience is any, because recipients are not known in
 * advance.
 */
export declare const NOTICE_SCOPE = "rpc:org.example.layer.notify?aud=*";
/** The input of `notify`. */
export type NoticeRequest = notify.$InputBody;
/**
 * Checks the input of a notice: its four fields in their form and nothing else,
 * so that it carries no content. Refuse a `malformed` one with `InvalidRequest`.
 */
export declare function checkNoticeRequest(input: unknown): 'valid' | 'malformed';
export type NoticeTokenFailure = ServiceTokenFailure;
export type NoticeTokenCheck = {
    valid: true;
    sender: string;
    jti: string;
    expiresAt: Date;
} | Extract<ServiceTokenCheck, {
    valid: false;
}>;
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
export declare function checkNoticeToken(options: {
    token: string;
    didDocument: unknown;
    audience: string;
    uri: string;
    now: Date;
    remember: (iss: string, jti: string, expiresAt: Date) => boolean | Promise<boolean>;
}): Promise<NoticeTokenCheck>;
export type NoticeTarget = {
    result: 'send';
    /** The address of the method, without the `owner` parameter. */
    url: string;
    /** The `aud` of the token. */
    audience: string;
} | {
    result: 'no-layer';
} | {
    result: 'invalid';
};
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
export declare function findNoticeTarget(options: {
    declaration: unknown;
    didDocument?: unknown;
}): NoticeTarget;
