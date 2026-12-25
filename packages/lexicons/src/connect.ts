// The signed request with which a service asks the owner of a layer server for
// access, the checks of the layer and the response. The rules are in
// docs/connect.md. The functions take data and make no network calls.
import { parseMultikey, verifySignature } from '@atproto/crypto';
import { fromBase64, toBase64 } from '@atproto/lex';
import { isValidNsid } from '@atproto/syntax';
import { isOwner } from './entity-uri.js';
import { isHttpsUrl } from './https.js';
import {
  isProtectedType,
  readDeclaration,
  type CopyMode,
  type GrantOperation,
} from './layer-records.js';
import { isFields, type Fields } from './markpub.js';

/** The `typ` of a connect request, so that it is never taken for an API token. */
export const CONNECT_REQUEST_TYP = 'connect-request+jwt';

/** The query parameter of the page that holds the request. */
export const CONNECT_REQUEST_PARAMETER = 'request';

/** The permissions that only the owner can give, besides access to types. */
export const OWNER_PERMISSIONS = Object.freeze([
  'inboxRead',
  'inboxManage',
  'inboxDelete',
] as const);

export type OwnerPermission = (typeof OWNER_PERMISSIONS)[number];

/** Lengths are in characters (Unicode code points), times in seconds. */
export const CONNECT_LIMITS = Object.freeze({
  token: 8000,
  types: 20,
  reason: 300,
  state: 512,
  jti: 128,
  lifetime: 600,
  defaultLifetime: 300,
  clockSkew: 60,
});

/** One entry of `types`. */
export interface ConnectTypeRequest {
  type: string;
  access: 'read' | 'suggest' | 'write';
  /** Missing for `read`. `delete` and `share` are each alone in an entry. */
  operations?: GrantOperation[];
  copy: CopyMode;
  /** Untrusted text of the service. */
  reason: string;
}

/** One entry of `methods`. */
export interface ConnectMethodRequest<Name extends string = OwnerPermission> {
  name: Name;
  /** Untrusted text of the service. */
  reason: string;
}

/** Signs with the service's key. An `@atproto/crypto` keypair is one. */
export interface ConnectSigner {
  /** `ES256K` or `ES256`. */
  readonly jwtAlg: string;
  /** ECDSA over the SHA-256 of the bytes, compact, with a low S. */
  sign(bytes: Uint8Array): Promise<Uint8Array>;
}

export type ConnectPage =
  | {
      result: 'page';
      /** The address of the page, without the request. */
      url: string;
      /** The `aud` of the request. */
      audience: string;
      /** The DID of the layer server, the `iss` of its response. */
      did: string;
    }
  | { result: 'no-layer' }
  | { result: 'invalid' };

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

/** The entries of one list of a DID document, such as `service`. */
function entries(didDocument: unknown, list: string): Fields[] {
  const value = isFields(didDocument) ? didDocument[list] : undefined;
  return Array.isArray(value) ? value.filter(isFields) : [];
}

/** The entry with an ID, written with or without the DID before the `#`. */
function entry(didDocument: unknown, list: string, did: string, id: string): Fields | undefined {
  return entries(didDocument, list).find(
    (found) => found['id'] === `#${id}` || found['id'] === `${did}#${id}`,
  );
}

/**
 * Where to send the person. Read their declaration, then resolve the DID that
 * `readDeclaration` names, and pass both. Pass the declaration as for
 * `readDeclaration`: `undefined` only if the PDS answered that there is none.
 * Without a page, make no request and use no address that you remember.
 */
export function findConnectPage(options: {
  declaration: unknown;
  didDocument?: unknown;
}): ConnectPage {
  const reading = readDeclaration(options.declaration);
  if (reading.result !== 'layer') return reading;
  const { service, did, serviceId } = reading;
  const { didDocument } = options;
  if (!isFields(didDocument) || didDocument['id'] !== did) return { result: 'invalid' };
  const endpoint = entry(didDocument, 'service', did, serviceId)?.['serviceEndpoint'];
  if (typeof endpoint !== 'string' || !isHttpsUrl(endpoint) || /[?#\\]/.test(endpoint)) {
    return { result: 'invalid' };
  }
  const url = new URL(endpoint);
  if (url.username !== '' || url.password !== '') return { result: 'invalid' };
  const path = url.pathname.replace(/\/$/, '');
  return { result: 'page', url: `${url.origin}${path}/connect`, audience: service, did };
}

/** The address of the page with a request, to send the person to. */
export function connectUrl(page: { url: string }, token: string): string {
  return `${page.url}?${new URLSearchParams({ [CONNECT_REQUEST_PARAMETER]: token })}`;
}

/** Whether a value is a text of 1 to `maximum` characters. */
function isText(value: unknown, maximum: number): value is string {
  return typeof value === 'string' && value !== '' && [...value].length <= maximum;
}

const RESPONSE_NAMES = ['state', 'iss', 'result'];

/**
 * A return address as it may be written: an `https:` URL in full, without user,
 * password, fragment or a parameter of the response.
 */
function returnAddress(value: unknown): URL | undefined {
  if (typeof value !== 'string' || !isHttpsUrl(value)) return undefined;
  // The URL parser drops control characters and reads "\" as "/".
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\#]/.test(value)) return undefined;
  // Also an empty user, which the parser does not report.
  if (value.slice('https://'.length).split(/[/?]/)[0]?.includes('@')) return undefined;
  const url = new URL(value);
  return RESPONSE_NAMES.some((name) => url.searchParams.has(name)) ? undefined : url;
}

const DEFAULT_PORTS: Record<string, string> = {
  'http:': '80',
  'https:': '443',
  'ws:': '80',
  'wss:': '443',
};

const hostAndPort = (url: URL): string =>
  `${url.hostname} ${url.port || (DEFAULT_PORTS[url.protocol] ?? '')}`;

/** Whether the host and port are those of an endpoint of the service. */
function belongsTo(url: URL, didDocument: unknown): boolean {
  return entries(didDocument, 'service').some((service) => {
    const endpoint = service['serviceEndpoint'];
    return (
      typeof endpoint === 'string' &&
      URL.canParse(endpoint) &&
      hostAndPort(new URL(endpoint)) === hostAndPort(url)
    );
  });
}

type ContentProblem = 'claims' | 'unknown-field' | 'layer-type';

interface Content {
  types: ConnectTypeRequest[];
  methods: ConnectMethodRequest[];
  unknownMethods: ConnectMethodRequest<string>[];
}

const TYPE_FIELDS = ['type', 'access', 'operations', 'copy', 'reason'];
const METHOD_FIELDS = ['name', 'reason'];
const OPERATIONS: readonly unknown[] = ['create', 'update', 'delete', 'share'];
const COPY_MODES: readonly unknown[] = ['live', 'cached', 'delivered'];

const isPermission = (name: string): name is OwnerPermission =>
  (OWNER_PERMISSIONS as readonly string[]).includes(name);

/** Whether the operations of an entry fit its access. */
function operationsFit(access: unknown, operations: unknown): boolean {
  if (access === 'read') return operations === undefined;
  if (access !== 'suggest' && access !== 'write') return false;
  if (!Array.isArray(operations) || operations.length === 0) return false;
  if (!operations.every((operation) => OPERATIONS.includes(operation))) return false;
  if (new Set(operations).size !== operations.length) return false;
  // `delete` and `share` are asked for on their own, each with its reason.
  if (operations.length > 1 && operations.some((o) => o === 'delete' || o === 'share')) {
    return false;
  }
  return !(operations[0] === 'share' && access !== 'write');
}

const isTypeEntry = (value: Fields): boolean =>
  typeof value['type'] === 'string' &&
  isValidNsid(value['type']) &&
  operationsFit(value['access'], value['operations']) &&
  COPY_MODES.includes(value['copy']) &&
  isText(value['reason'], CONNECT_LIMITS.reason);

const isMethodEntry = (value: Fields): boolean =>
  typeof value['name'] === 'string' &&
  value['name'] !== '' &&
  isText(value['reason'], CONNECT_LIMITS.reason);

const hasUnknownField = (value: Fields, names: readonly string[]): boolean =>
  Object.keys(value).some((name) => !names.includes(name));

const isRepeated = (keys: string[]): boolean => new Set(keys).size !== keys.length;

/** Which of the separate requests for a type an entry is. */
function kind({ operations }: ConnectTypeRequest): string {
  const first = operations?.[0];
  return first === 'delete' || first === 'share' ? first : 'ordinary';
}

/**
 * The claims about what is asked for and by whom, apart from the address and
 * the times. `claims` comes before `unknown-field`, then `layer-type`.
 */
function readContent(claims: Fields): Content | ContentProblem {
  const { sub, jti, state, types, methods } = claims;
  if (
    typeof sub !== 'string' ||
    !isOwner(sub) ||
    !isText(jti, CONNECT_LIMITS.jti) ||
    !isText(state, CONNECT_LIMITS.state) ||
    !Array.isArray(types) ||
    !Array.isArray(methods) ||
    types.length > CONNECT_LIMITS.types ||
    types.length + methods.length === 0 ||
    !types.every((value) => isFields(value) && isTypeEntry(value)) ||
    !methods.every((value) => isFields(value) && isMethodEntry(value))
  ) {
    return 'claims';
  }
  const asked = types as unknown as ConnectTypeRequest[];
  const permissions = methods as unknown as ConnectMethodRequest<string>[];
  if (
    isRepeated(asked.map((value) => `${value.type} ${kind(value)}`)) ||
    isRepeated(permissions.map(({ name }) => name))
  ) {
    return 'claims';
  }
  if (
    types.some((value) => hasUnknownField(value as Fields, TYPE_FIELDS)) ||
    methods.some((value) => hasUnknownField(value as Fields, METHOD_FIELDS))
  ) {
    return 'unknown-field';
  }
  if (asked.some(({ type }) => isProtectedType(type))) return 'layer-type';
  return {
    types: asked,
    methods: permissions.filter((value): value is ConnectMethodRequest => isPermission(value.name)),
    unknownMethods: permissions.filter(({ name }) => !isPermission(name)),
  };
}

const isAlgorithm = (value: unknown): value is 'ES256K' | 'ES256' =>
  value === 'ES256K' || value === 'ES256';

const isAudience = (value: string): boolean => {
  const [did = '', id = '', ...rest] = value.split('#');
  return rest.length === 0 && isOwner(did) && /^[A-Za-z0-9._-]+$/.test(id);
};

const encodeJson = (value: unknown): string =>
  toBase64(encoder.encode(JSON.stringify(value)), 'base64url');

/**
 * Makes the request of a service, signed with the key that its DID document
 * names `#atproto`.
 *
 * @param options.issuer The DID of the service.
 * @param options.audience The `audience` of `findConnectPage`.
 * @param options.subject The DID of the person, who is signed in to the service.
 * @param options.state A value that the service checks on return. Keep it with
 *   the session of the person.
 * @param options.lifetime Seconds, at most 600. 300 if missing.
 * @returns The compact JWT, for `connectUrl`.
 * @throws {TypeError} When a value breaks a rule or a limit.
 */
export async function createConnectRequest(
  options: {
    issuer: string;
    audience: string;
    subject: string;
    returnUri: string;
    state: string;
    types?: readonly ConnectTypeRequest[];
    methods?: readonly ConnectMethodRequest[];
    now?: Date;
    lifetime?: number;
    jti?: string;
  },
  signer: ConnectSigner,
): Promise<string> {
  const { issuer, audience, subject, returnUri, state, types = [], methods = [] } = options;
  const { now = new Date(), lifetime = CONNECT_LIMITS.defaultLifetime } = options;
  const { jti = crypto.randomUUID() } = options;
  const alg = signer.jwtAlg;
  const iat = Math.floor(now.getTime() / 1000);

  if (!isAlgorithm(alg)) throw new TypeError(`not an algorithm of a connect request: ${alg}`);
  if (!isOwner(issuer)) throw new TypeError(`not the DID of a service: ${issuer}`);
  if (!isAudience(audience)) throw new TypeError(`not the audience of a layer: ${audience}`);
  if (!returnAddress(returnUri)) throw new TypeError(`not a return address: ${returnUri}`);
  if (!Number.isSafeInteger(iat)) throw new TypeError('not a time');
  if (!Number.isInteger(lifetime) || lifetime < 1 || lifetime > CONNECT_LIMITS.lifetime) {
    throw new TypeError(`not a lifetime of 1 to ${CONNECT_LIMITS.lifetime} seconds: ${lifetime}`);
  }

  const claims = {
    iss: issuer,
    aud: audience,
    sub: subject,
    iat,
    exp: iat + lifetime,
    jti,
    returnUri,
    state,
    types,
    methods,
  };
  // Checked as the layer will read them.
  const content = readContent(JSON.parse(JSON.stringify(claims)) as Fields);
  if (typeof content === 'string') throw new TypeError(`not a connect request: ${content}`);
  const [unknown] = content.unknownMethods;
  if (unknown) throw new TypeError(`not an owner-only permission: ${unknown.name}`);

  const signed = `${encodeJson({ typ: CONNECT_REQUEST_TYP, alg })}.${encodeJson(claims)}`;
  const signature = await signer.sign(encoder.encode(signed));
  const token = `${signed}.${toBase64(signature, 'base64url')}`;
  if (token.length > CONNECT_LIMITS.token) {
    throw new TypeError(`the request has more than ${CONNECT_LIMITS.token} characters`);
  }
  return token;
}

/** The bytes of a part, only if it is the one way of writing them. */
function decodePart(part: string): Uint8Array | undefined {
  try {
    const bytes = fromBase64(part, 'base64url');
    return toBase64(bytes, 'base64url') === part ? bytes : undefined;
  } catch {
    return undefined;
  }
}

function decodeObject(part: string): Fields | undefined {
  const bytes = decodePart(part);
  if (!bytes) return undefined;
  try {
    const value: unknown = JSON.parse(decoder.decode(bytes));
    return isFields(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

/** The parts of a token within the limit, not checked. */
function decodeToken(token: string) {
  const parts = token.split('.');
  if (parts.length !== 3) return undefined;
  const [first = '', second = '', third = ''] = parts;
  const header = decodeObject(first);
  const claims = decodeObject(second);
  const signature = decodePart(third);
  if (!header || !claims || !signature) return undefined;
  return { header, claims, signature, signed: encoder.encode(`${first}.${second}`) };
}

/**
 * The DID that a request says it is from, so that the layer can resolve it and
 * pass the document to `checkConnectRequest`. **Nothing is checked**: trust
 * nothing of the request before that function accepts it.
 */
export function readConnectIssuer(token: string): string | undefined {
  if (typeof token !== 'string' || token.length > CONNECT_LIMITS.token) return undefined;
  const iss = decodeToken(token)?.claims['iss'];
  return typeof iss === 'string' && isOwner(iss) ? iss : undefined;
}

export type ConnectFailure =
  | 'too-long'
  | 'malformed'
  | 'type'
  | 'algorithm'
  | 'issuer'
  | 'signature'
  | 'audience'
  | 'return-address'
  | ContentProblem
  | 'lifetime'
  | 'not-yet-valid'
  | 'expired'
  | 'other-person'
  | 'replayed';

/** A request that passed every check. */
export interface ConnectRequest extends Content {
  /** The DID of the service. */
  iss: string;
  /** The DID of the person. */
  sub: string;
  jti: string;
  expiresAt: Date;
  returnUri: string;
  state: string;
}

export type ConnectCheck =
  | { valid: true; request: ConnectRequest }
  | {
      valid: false;
      reason: ConnectFailure;
      /**
       * Set only when the signature, audience and return address passed: after
       * showing the error, the layer may offer to return `refused` there.
       * Without it, never redirect.
       */
      returnTo?: { returnUri: string; state: string };
    };

/** The `#atproto` key of a DID document, as a did:key. */
function signingKey(didDocument: unknown, did: string): string | undefined {
  if (!isFields(didDocument) || didDocument['id'] !== did) return undefined;
  const method = entry(didDocument, 'verificationMethod', did, 'atproto');
  const multibase = method?.['publicKeyMultibase'];
  if (method?.['type'] !== 'Multikey' || typeof multibase !== 'string') return undefined;
  try {
    parseMultikey(multibase);
  } catch {
    return undefined;
  }
  return `did:key:${multibase}`;
}

async function verifies(
  key: string,
  alg: string,
  bytes: Uint8Array,
  signature: Uint8Array,
): Promise<boolean> {
  try {
    // Refuses a key of another curve, a high S and the DER form.
    return await verifySignature(key, bytes, signature, { jwtAlg: alg });
  } catch {
    return false;
  }
}

/**
 * Checks a request for the signed-in owner of a layer. The first failure wins.
 * Check a request once, when the page is opened, and keep the result: a second
 * check of an accepted request answers `replayed`.
 *
 * @param options.token The parameter `request`.
 * @param options.didDocument The document of `readConnectIssuer`, resolved now.
 * @param options.audience The layer's own DID, `#` and service ID.
 * @param options.owner The DID of the owner who is signed in.
 * @param options.remember Stores the pair of issuer and ID until `expiresAt`
 *   and answers `true` only if it was not stored yet, in one step. Called only
 *   for a request that passed every other check.
 * @throws {TypeError} When `now` is not a time.
 */
export async function checkConnectRequest(options: {
  token: string;
  didDocument: unknown;
  audience: string;
  owner: string;
  now: Date;
  remember: (iss: string, jti: string, expiresAt: Date) => boolean | Promise<boolean>;
}): Promise<ConnectCheck> {
  const { token, didDocument, audience, owner, remember } = options;
  const now = options.now.getTime() / 1000;
  if (Number.isNaN(now)) throw new TypeError('not a time');
  const fail = (reason: ConnectFailure): ConnectCheck => ({ valid: false, reason });

  if (typeof token !== 'string') return fail('malformed');
  if (token.length > CONNECT_LIMITS.token) return fail('too-long');
  const decoded = decodeToken(token);
  if (!decoded) return fail('malformed');
  const { header, claims, signature, signed } = decoded;
  if (Object.keys(header).some((name) => name !== 'typ' && name !== 'alg')) {
    return fail('malformed');
  }
  if (header['typ'] !== CONNECT_REQUEST_TYP) return fail('type');
  const alg = header['alg'];
  if (!isAlgorithm(alg)) return fail('algorithm');
  const { iss, aud, returnUri, state, iat, exp } = claims;
  if (typeof iss !== 'string' || !isOwner(iss)) return fail('issuer');
  const key = signingKey(didDocument, iss);
  if (key === undefined) return fail('issuer');
  if (!(await verifies(key, alg, signed, signature))) return fail('signature');
  if (aud !== audience) return fail('audience');
  const address = returnAddress(returnUri);
  if (typeof returnUri !== 'string' || !address || !belongsTo(address, didDocument)) {
    return fail('return-address');
  }

  // The return address is proven from here on.
  const refuse = (reason: ConnectFailure): ConnectCheck => ({
    valid: false,
    reason,
    ...(isText(state, CONNECT_LIMITS.state) ? { returnTo: { returnUri, state } } : {}),
  });
  if (!Number.isSafeInteger(iat) || !Number.isSafeInteger(exp)) return refuse('claims');
  const content = readContent(claims);
  if (typeof content === 'string') return refuse(content);
  const issuedAt = iat as number;
  const expiry = exp as number;
  if (expiry - issuedAt < 1 || expiry - issuedAt > CONNECT_LIMITS.lifetime) {
    return refuse('lifetime');
  }
  if (issuedAt > now + CONNECT_LIMITS.clockSkew) return refuse('not-yet-valid');
  if (now >= expiry) return refuse('expired');
  if (claims['sub'] !== owner) return refuse('other-person');

  const jti = claims['jti'] as string;
  const expiresAt = new Date(expiry * 1000);
  if ((await remember(iss, jti, expiresAt)) !== true) return refuse('replayed');
  return {
    valid: true,
    request: {
      iss,
      sub: owner,
      jti,
      expiresAt,
      returnUri,
      state: state as string,
      ...content,
    },
  };
}

/** What the layer answers. `approved` means all or part. */
export type ConnectResult = 'approved' | 'refused';

/**
 * The address to return the person to. It carries no grant, token or item.
 *
 * @param options.returnUri From a checked request, or from `returnTo`.
 * @param options.layer The DID of the layer server, without the service ID.
 * @throws {TypeError} When a value is not allowed.
 */
export function buildConnectResponse(options: {
  returnUri: string;
  state: string;
  layer: string;
  result: ConnectResult;
}): string {
  const { returnUri, state, layer, result } = options;
  if (!returnAddress(returnUri)) throw new TypeError(`not a return address: ${returnUri}`);
  if (!isText(state, CONNECT_LIMITS.state)) throw new TypeError('not a state');
  if (!isOwner(layer)) throw new TypeError(`not the DID of a layer: ${layer}`);
  if (result !== 'approved' && result !== 'refused') throw new TypeError('not a result');
  // Added as text, so that the query of the service stays as it wrote it.
  const separator = !returnUri.includes('?') ? '?' : /[?&]$/.test(returnUri) ? '' : '&';
  return `${returnUri}${separator}${new URLSearchParams({ state, iss: layer, result })}`;
}

/**
 * Reads the return visit of a person. Anyone can make this address, so `result`
 * is only a hint: call `listGrants` to see what the service received.
 *
 * @param url The full address that was visited.
 * @param expected.state The `state` of the request of this person's session.
 * @param expected.layer The `did` of `findConnectPage`.
 * @returns `undefined` if this is not the response to that request.
 */
export function readConnectResponse(
  url: string | URL,
  expected: { state: string; layer: string },
): ConnectResult | undefined {
  if (!URL.canParse(url)) return undefined;
  const query = new URL(url).searchParams;
  const only = (name: string) => {
    const values = query.getAll(name);
    return values.length === 1 ? values[0] : undefined;
  };
  const result = only('result');
  if (only('state') !== expected.state || only('iss') !== expected.layer) return undefined;
  return result === 'approved' || result === 'refused' ? result : undefined;
}
