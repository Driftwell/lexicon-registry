import { isEntityUri, partProblem } from './entity-uri.js';

const AT = 'at://';

/**
 * Whether an address is allowed in an item reference (`layer.defs#itemRef`): an
 * entity address, or `at://` followed by a DID, a type and a key under the same
 * rules. The schema alone accepts other URIs.
 */
export function isItemUri(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (!value.startsWith(AT)) return isEntityUri(value);
  const parts = value.slice(AT.length).split('/');
  return parts.length === 3 && partProblem(parts[0], parts[1], parts[2]) === undefined;
}
