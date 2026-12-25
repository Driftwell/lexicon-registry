// Reading a DID document. Internal: not exported by the package.
import { isHttpsUrl } from './https.js';
import { isFields, type Fields } from './markpub.js';

/** The entries of one list of a DID document, such as `service`. */
export function entries(didDocument: unknown, list: string): Fields[] {
  const value = isFields(didDocument) ? didDocument[list] : undefined;
  return Array.isArray(value) ? value.filter(isFields) : [];
}

/** The entry with an ID, written with or without the DID before the `#`. */
export function entry(
  didDocument: unknown,
  list: string,
  did: string,
  id: string,
): Fields | undefined {
  return entries(didDocument, list).find(
    (found) => found['id'] === `#${id}` || found['id'] === `${did}#${id}`,
  );
}

/**
 * The endpoint of a layer server in its DID document, without a slash at the
 * end, or `undefined` if it is not a plain `https:` address.
 */
export function layerEndpoint(
  didDocument: unknown,
  did: string,
  serviceId: string,
): string | undefined {
  if (!isFields(didDocument) || didDocument['id'] !== did) return undefined;
  const endpoint = entry(didDocument, 'service', did, serviceId)?.['serviceEndpoint'];
  if (typeof endpoint !== 'string' || !isHttpsUrl(endpoint) || /[?#\\]/.test(endpoint)) {
    return undefined;
  }
  const url = new URL(endpoint);
  if (url.username !== '' || url.password !== '') return undefined;
  return `${url.origin}${url.pathname.replace(/\/$/, '')}`;
}
