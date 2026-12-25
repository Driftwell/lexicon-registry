import { type CopyMode, type GrantOperation } from './layer-records.js';
/** The `typ` of a connect request, so that it is never taken for an API token. */
export declare const CONNECT_REQUEST_TYP = "connect-request+jwt";
/** The query parameter of the page that holds the request. */
export declare const CONNECT_REQUEST_PARAMETER = "request";
/** The permissions that only the owner can give, besides access to types. */
export declare const OWNER_PERMISSIONS: readonly ["inboxRead", "inboxManage", "inboxDelete"];
export type OwnerPermission = (typeof OWNER_PERMISSIONS)[number];
/** Lengths are in characters (Unicode code points), times in seconds. */
export declare const CONNECT_LIMITS: Readonly<{
    token: 8000;
    types: 20;
    reason: 300;
    state: 512;
    jti: 128;
    lifetime: 600;
    defaultLifetime: 300;
    clockSkew: 60;
}>;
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
export type ConnectPage = {
    result: 'page';
    /** The address of the page, without the request. */
    url: string;
    /** The `aud` of the request. */
    audience: string;
    /** The DID of the layer server, the `iss` of its response. */
    did: string;
} | {
    result: 'no-layer';
} | {
    result: 'invalid';
};
/**
 * Where to send the person. Read their declaration, then resolve the DID that
 * `readDeclaration` names, and pass both. Pass the declaration as for
 * `readDeclaration`: `undefined` only if the PDS answered that there is none.
 * Without a page, make no request and use no address that you remember.
 */
export declare function findConnectPage(options: {
    declaration: unknown;
    didDocument?: unknown;
}): ConnectPage;
/** The address of the page with a request, to send the person to. */
export declare function connectUrl(page: {
    url: string;
}, token: string): string;
type ContentProblem = 'claims' | 'unknown-field' | 'layer-type';
interface Content {
    types: ConnectTypeRequest[];
    methods: ConnectMethodRequest[];
    unknownMethods: ConnectMethodRequest<string>[];
}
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
export declare function createConnectRequest(options: {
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
}, signer: ConnectSigner): Promise<string>;
/**
 * The DID that a request says it is from, so that the layer can resolve it and
 * pass the document to `checkConnectRequest`. **Nothing is checked**: trust
 * nothing of the request before that function accepts it.
 */
export declare function readConnectIssuer(token: string): string | undefined;
export type ConnectFailure = 'too-long' | 'malformed' | 'type' | 'algorithm' | 'issuer' | 'signature' | 'audience' | 'return-address' | ContentProblem | 'lifetime' | 'not-yet-valid' | 'expired' | 'other-person' | 'replayed';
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
export type ConnectCheck = {
    valid: true;
    request: ConnectRequest;
} | {
    valid: false;
    reason: ConnectFailure;
    /**
     * Set only when the signature, audience and return address passed: after
     * showing the error, the layer may offer to return `refused` there.
     * Without it, never redirect.
     */
    returnTo?: {
        returnUri: string;
        state: string;
    };
};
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
export declare function checkConnectRequest(options: {
    token: string;
    didDocument: unknown;
    audience: string;
    owner: string;
    now: Date;
    remember: (iss: string, jti: string, expiresAt: Date) => boolean | Promise<boolean>;
}): Promise<ConnectCheck>;
/** What the layer answers. `approved` means all or part. */
export type ConnectResult = 'approved' | 'refused';
/**
 * The address to return the person to. It carries no grant, token or item.
 *
 * @param options.returnUri From a checked request, or from `returnTo`.
 * @param options.layer The DID of the layer server, without the service ID.
 * @throws {TypeError} When a value is not allowed.
 */
export declare function buildConnectResponse(options: {
    returnUri: string;
    state: string;
    layer: string;
    result: ConnectResult;
}): string;
/**
 * Reads the return visit of a person. Anyone can make this address, so `result`
 * is only a hint: call `listGrants` to see what the service received.
 *
 * @param url The full address that was visited.
 * @param expected.state The `state` of the request of this person's session.
 * @param expected.layer The `did` of `findConnectPage`.
 * @returns `undefined` if this is not the response to that request.
 */
export declare function readConnectResponse(url: string | URL, expected: {
    state: string;
    layer: string;
}): ConnectResult | undefined;
export {};
