// DNS, identity and XRPC requests of the publishing scripts. `resolveTxt` and
// `fetch` are parameters, so that tests can replace them.
import { resolveTxt as systemResolveTxt } from 'node:dns/promises';
import { NSID } from '@atproto/syntax';
import { readJson } from './lexicons.mjs';

export const DEFAULT_PLC_URL = 'https://plc.directory';
export const SCHEMA_COLLECTION = 'com.atproto.lexicon.schema';

/** @typedef {(name: string) => Promise<string[]>} ResolveTxt */

/**
 * The TXT values of a DNS name; none if the name has no TXT record.
 *
 * @type {ResolveTxt}
 */
export async function resolveTxt(name) {
  try {
    return (await systemResolveTxt(name)).map((chunks) => chunks.join(''));
  } catch (error) {
    const { code } = /** @type {NodeJS.ErrnoException} */ (error);
    if (code === 'ENOTFOUND' || code === 'ENODATA') return [];
    throw new Error(`DNS lookup of ${name} failed: ${code}`, { cause: error });
  }
}

/**
 * Fake DNS answers from a JSON file of `{ name: [value] }`, for tests.
 *
 * @param {string} path
 * @returns {ResolveTxt}
 */
export function fileResolveTxt(path) {
  return async (name) => readJson(path)[name] ?? [];
}

/**
 * Whether a URL points to the local machine.
 *
 * @param {string} url
 */
export function isLoopbackUrl(url) {
  if (!URL.canParse(url)) return false;
  const { protocol, hostname } = new URL(url);
  return (
    (protocol === 'http:' || protocol === 'https:') &&
    (hostname === 'localhost' || hostname === '[::1]' || /^127(\.\d{1,3}){3}$/.test(hostname))
  );
}

/** A request that the server answered with an error. */
export class XrpcError extends Error {
  /**
   * @param {string} message
   * @param {number} status
   * @param {string} code Error name that the server gave.
   */
  constructor(message, status, code) {
    super(message);
    this.name = 'XrpcError';
    this.status = status;
    this.code = code;
  }
}

/**
 * One XRPC request: a procedure if it has a `body` or `bytes`, else a query.
 * Errors never hold the password or token of the request.
 *
 * @param {string} base URL of the server.
 * @param {string} method
 * @param {object} [options]
 * @param {Record<string, string>} [options.params]
 * @param {Record<string, unknown>} [options.body]
 * @param {Uint8Array<ArrayBuffer>} [options.bytes]
 * @param {string} [options.contentType] Of `bytes`.
 * @param {string} [options.token]
 * @param {boolean} [options.raw] Return the bytes of the answer.
 * @param {typeof globalThis.fetch} [options.fetch]
 * @returns {Promise<any>}
 */
export async function xrpc(base, method, options = {}) {
  const { params, body, bytes, contentType, token, raw, fetch = globalThis.fetch } = options;
  const url = new URL(`/xrpc/${method}`, base);
  for (const [key, value] of Object.entries(params ?? {})) url.searchParams.set(key, value);
  const secrets = [token, String(body?.['password'] ?? '')].filter((value) => value !== undefined);
  /** @param {string} text */
  const redact = (text) =>
    secrets.reduce((out, secret) => (secret === '' ? out : out.replaceAll(secret, '***')), text);

  /** @type {Record<string, string>} */
  const headers = {};
  if (token !== undefined) headers['authorization'] = `Bearer ${token}`;
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (bytes !== undefined) headers['content-type'] = contentType ?? 'application/octet-stream';

  let response;
  try {
    response = await fetch(url, {
      method: body === undefined && bytes === undefined ? 'GET' : 'POST',
      headers,
      body: body === undefined ? bytes : JSON.stringify(body),
      // A redirect could take the password or token to another server.
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    const cause = /** @type {any} */ (error).cause?.code;
    const detail = `${/** @type {Error} */ (error).message}${cause ? ` (${cause})` : ''}`;
    throw new Error(redact(`${method} at ${url.origin}: ${detail}`), { cause: error });
  }
  if (!response.ok) {
    const answer = /** @type {any} */ (await response.json().catch(() => ({})));
    const code = String(answer?.error ?? '');
    throw new XrpcError(
      redact(
        `${method} at ${url.origin}: HTTP ${response.status} ${code} ${answer?.message ?? ''}`,
      ),
      response.status,
      code,
    );
  }
  if (raw) return new Uint8Array(await response.arrayBuffer());
  const text = await response.text();
  return text === '' ? {} : JSON.parse(text);
}

/**
 * The record at an address, or undefined if there is none.
 *
 * @param {string} pds
 * @param {{ repo: string, collection: string, rkey: string }} params
 * @param {typeof globalThis.fetch} [fetch]
 * @returns {Promise<{ uri: string, cid: string, value: any } | undefined>}
 */
export async function getRecord(pds, params, fetch) {
  try {
    return await xrpc(pds, 'com.atproto.repo.getRecord', { params, fetch });
  } catch (error) {
    if (error instanceof XrpcError && error.code === 'RecordNotFound') return undefined;
    throw error;
  }
}

/**
 * The DID document of an account.
 *
 * @param {string} did
 * @param {object} options
 * @param {string} options.plcUrl Identity directory of `did:plc`.
 * @param {boolean} [options.localOnly] Refuse a DID that needs another server.
 * @param {typeof globalThis.fetch} [options.fetch]
 * @returns {Promise<any>}
 */
export async function resolveDidDocument(did, { plcUrl, localOnly, fetch = globalThis.fetch }) {
  let url;
  if (/^did:plc:[a-z2-7]+$/.test(did)) {
    url = new URL(`/${did}`, plcUrl);
  } else if (/^did:web:[A-Za-z0-9.-]+$/.test(did) && !localOnly) {
    url = new URL(`https://${did.slice('did:web:'.length)}/.well-known/did.json`);
  } else {
    throw new Error(`cannot resolve the DID ${did}`);
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`cannot resolve the DID ${did}: HTTP ${response.status}`);
  const document = /** @type {any} */ (await response.json());
  if (document?.id !== did) throw new Error(`the DID document of ${did} names another DID`);
  return document;
}

/**
 * The server that holds the repository of a DID document.
 *
 * @param {any} document
 * @returns {string}
 */
export function pdsOf(document) {
  const service = document.service?.find(
    (/** @type {any} */ entry) =>
      (entry.id === '#atproto_pds' || entry.id === `${document.id}#atproto_pds`) &&
      entry.type === 'AtprotoPersonalDataServer',
  );
  const url = service?.serviceEndpoint;
  if (typeof url !== 'string' || !URL.canParse(url)) {
    throw new Error(`the DID document of ${document.id} names no PDS`);
  }
  return url;
}

/**
 * The handle that a DID document claims. Only `resolveAccount` of that handle
 * shows that the handle agrees.
 *
 * @param {any} document
 * @returns {string | undefined}
 */
export function handleOf(document) {
  const alias = document.alsoKnownAs?.find((/** @type {unknown} */ name) =>
    String(name).startsWith('at://'),
  );
  return alias === undefined ? undefined : String(alias).slice('at://'.length);
}

/**
 * The DID of a handle, from its DNS record or else from its web server.
 *
 * @param {string} handle
 * @param {object} options
 * @param {ResolveTxt} options.resolveTxt
 * @param {boolean} [options.localOnly] Ask DNS only, never the web server.
 * @param {typeof globalThis.fetch} [options.fetch]
 */
export async function resolveHandle(handle, { resolveTxt, localOnly, fetch = globalThis.fetch }) {
  if (
    !/^([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(
      handle,
    )
  ) {
    throw new Error(`${handle} is not a handle or a DID`);
  }
  const values = (await resolveTxt(`_atproto.${handle}`)).filter((v) => v.startsWith('did='));
  if (values.length > 1) throw new Error(`_atproto.${handle} has more than one did= value`);
  if (values[0] !== undefined) return values[0].slice('did='.length);
  if (!localOnly) {
    const response = await fetch(`https://${handle}/.well-known/atproto-did`, {
      signal: AbortSignal.timeout(30_000),
    }).catch(() => undefined);
    const did = response?.ok ? (await response.text()).trim() : '';
    if (did.startsWith('did:')) return did;
  }
  throw new Error(`the handle ${handle} does not resolve`);
}

/**
 * The DID, handle and PDS of an account given by handle or DID. A handle must
 * agree with the DID document it leads to.
 *
 * @param {string} account
 * @param {object} options
 * @param {ResolveTxt} options.resolveTxt
 * @param {string} options.plcUrl
 * @param {boolean} [options.localOnly]
 * @param {typeof globalThis.fetch} [options.fetch]
 * @returns {Promise<{ did: string, handle: string | undefined, pds: string }>}
 */
export async function resolveAccount(account, options) {
  const byDid = account.startsWith('did:');
  const did = byDid ? account : await resolveHandle(account, options);
  const document = await resolveDidDocument(did, options);
  if (!byDid) {
    const claimed = document.alsoKnownAs?.map((/** @type {unknown} */ n) =>
      String(n).toLowerCase(),
    );
    if (!claimed?.includes(`at://${account.toLowerCase()}`)) {
      throw new Error(`the handle ${account} does not agree with the DID document of ${did}`);
    }
  }
  return { did, handle: byDid ? handleOf(document) : account, pds: pdsOf(document) };
}

/**
 * The DNS name that says which account publishes a type.
 *
 * @param {string} nsid
 */
export const lexiconDnsName = (nsid) => `_lexicon.${NSID.parse(nsid).authority}`;

/**
 * The account that DNS names for a type.
 *
 * @param {string} nsid
 * @param {ResolveTxt} resolveTxt
 * @returns {Promise<string>}
 * @throws {Error} Unless the name holds exactly one `did=` value.
 */
export async function lexiconDid(nsid, resolveTxt) {
  const name = lexiconDnsName(nsid);
  const values = (await resolveTxt(name)).filter((value) => value.startsWith('did='));
  if (values[0] === undefined) throw new Error(`the DNS name ${name} has no did= TXT value`);
  if (values.length > 1) throw new Error(`the DNS name ${name} has more than one did= value`);
  return values[0].slice('did='.length);
}
