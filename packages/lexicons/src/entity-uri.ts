// The address of a private item: entity://<owner DID>/<type>/<key>.
// The rules are in docs/entity-uri.md. One address has one spelling: anything
// else is refused, never repaired. The `URL` class is not used, because the
// colons of a DID look like a port to it.
import { isValidDid, isValidNsid, isValidRecordKey } from '@atproto/syntax';

export interface EntityUriParts {
  /** The owner of the item. */
  did: string;
  /** The type of the item, an NSID. */
  type: string;
  /** The record key. */
  key: string;
}

export class InvalidEntityUriError extends Error {
  override name = 'InvalidEntityUriError';
}

const PREFIX = 'entity://';

const DID_PLC = /^did:plc:[a-z2-7]+$/;
// The last label of a host name starts with a letter, so an IP address is no host name.
const LABEL = '[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?';
const LAST_LABEL = '[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?';
const DID_WEB = new RegExp(`^did:web:((?:${LABEL}\\.)*${LAST_LABEL})(?:%3A([1-9][0-9]{0,4}))?$`);

/** Whether a DID is one of an owner, in normal form. The package does not export it. */
export function isOwner(did: string): boolean {
  // The AT Protocol syntax first, which also limits the length.
  if (!isValidDid(did)) return false;
  if (DID_PLC.test(did)) return true;
  const web = DID_WEB.exec(did);
  if (!web) return false;
  const [, host = '', port] = web;
  // 443 is the port without one, so writing it would be a second spelling.
  return host.length <= 253 && (port === undefined || (Number(port) <= 65535 && port !== '443'));
}

function isType(type: string): boolean {
  if (!isValidNsid(type)) return false;
  const domain = type.slice(0, type.lastIndexOf('.'));
  return domain === domain.toLowerCase();
}

/**
 * Why the three parts are not those of an item, or nothing if they are. Shared
 * with `isItemUri`; the package does not export it.
 */
export function partProblem(did: unknown, type: unknown, key: unknown): string | undefined {
  if (typeof did !== 'string' || !isOwner(did)) return 'the owner is not a DID in normal form';
  if (typeof type !== 'string' || !isType(type)) return 'the type is not an NSID in normal form';
  if (typeof key !== 'string' || !isValidRecordKey(key)) return 'the key is not a record key';
  return undefined;
}

/**
 * The parts of an entity address.
 *
 * @throws {InvalidEntityUriError} If the text is not an address in normal form.
 */
export function parseEntityUri(uri: string): EntityUriParts {
  if (typeof uri !== 'string' || !uri.startsWith(PREFIX)) {
    throw new InvalidEntityUriError(`an entity address starts with ${PREFIX}`);
  }
  const parts = uri.slice(PREFIX.length).split('/');
  if (parts.length !== 3) {
    throw new InvalidEntityUriError('an entity address has a DID, a type and a key');
  }
  const [did = '', type = '', key = ''] = parts;
  const problem = partProblem(did, type, key);
  if (problem !== undefined) throw new InvalidEntityUriError(problem);
  return { did, type, key };
}

/** Whether a value is an entity address in normal form. */
export function isEntityUri(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    parseEntityUri(value);
    return true;
  } catch (error) {
    if (error instanceof InvalidEntityUriError) return false;
    throw error;
  }
}

/**
 * The entity address of an item.
 *
 * @throws {InvalidEntityUriError} If a part is not in normal form.
 */
export function formatEntityUri({ did, type, key }: EntityUriParts): string {
  const problem = partProblem(did, type, key);
  if (problem !== undefined) throw new InvalidEntityUriError(problem);
  return `${PREFIX}${did}/${type}/${key}`;
}
