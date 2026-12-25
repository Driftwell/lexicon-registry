// The check of an AT Protocol service token that an account signed, for the
// methods that a layer server receives from such an account. Internal: not
// exported by the package.
import { decodeToken, isAlgorithm, signingKey, verifies } from './jwt.js';

export type ServiceTokenFailure =
  | 'too-long'
  | 'malformed'
  | 'type'
  | 'algorithm'
  | 'issuer'
  | 'signature'
  | 'audience'
  | 'method'
  | 'expired'
  | 'replayed';

export type ServiceTokenCheck =
  { valid: true; jti: string; expiresAt: Date } | { valid: false; reason: ServiceTokenFailure };

/**
 * Checks a token that the account `issuer` must have signed. The first failure
 * wins.
 *
 * @throws {TypeError} When `now` is not a time.
 */
export async function checkServiceToken(options: {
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
}): Promise<ServiceTokenCheck> {
  const { token, didDocument, audience, issuer, method, maxLength, remember } = options;
  const now = options.now.getTime() / 1000;
  if (Number.isNaN(now)) throw new TypeError('not a time');
  const fail = (reason: ServiceTokenFailure): ServiceTokenCheck => ({ valid: false, reason });

  if (typeof token !== 'string') return fail('malformed');
  if (token.length > maxLength) return fail('too-long');
  const decoded = decodeToken(token);
  if (!decoded) return fail('malformed');
  const { header, claims, signature, signed } = decoded;
  if (header['typ'] !== undefined && header['typ'] !== 'JWT') return fail('type');
  const alg = header['alg'];
  if (!isAlgorithm(alg)) return fail('algorithm');
  const { iss, aud, lxm, exp, jti } = claims;
  if (typeof iss !== 'string' || iss !== issuer) return fail('issuer');
  const key = signingKey(didDocument, iss);
  if (key === undefined) return fail('issuer');
  if (!(await verifies(key, alg, signed, signature))) return fail('signature');
  if (aud !== audience) return fail('audience');
  if (lxm !== method) return fail('method');
  if (typeof exp !== 'number' || typeof jti !== 'string' || jti === '') return fail('malformed');
  const expiresAt = new Date(exp * 1000);
  if (Number.isNaN(expiresAt.getTime())) return fail('malformed');
  if (now >= exp) return fail('expired');
  if ((await remember(iss, jti, expiresAt)) !== true) return fail('replayed');
  return { valid: true, jti, expiresAt };
}
