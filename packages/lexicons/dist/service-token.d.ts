export type ServiceTokenFailure = 'too-long' | 'malformed' | 'type' | 'algorithm' | 'issuer' | 'signature' | 'audience' | 'method' | 'expired' | 'replayed';
export type ServiceTokenCheck = {
    valid: true;
    jti: string;
    expiresAt: Date;
} | {
    valid: false;
    reason: ServiceTokenFailure;
};
/**
 * Checks a token that the account `issuer` must have signed. The first failure
 * wins.
 *
 * @throws {TypeError} When `now` is not a time.
 */
export declare function checkServiceToken(options: {
    token: string;
    /** The document of `issuer`, resolved by the server. */
    didDocument: unknown;
    audience: string;
    /** Who must have issued the token; `undefined` refuses every token. */
    issuer: string | undefined;
    method: string;
    maxLength: number;
    now: Date;
    remember: (iss: string, jti: string, expiresAt: Date) => boolean | Promise<boolean>;
}): Promise<ServiceTokenCheck>;
