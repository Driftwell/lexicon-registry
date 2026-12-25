import type * as defs from './generated/org/example/registry/defs.defs.js';

// The type makes the compiler refuse a list that misses a field of the active part.
const ACTIVE_FIELDS: Record<Exclude<keyof defs.ActiveEditor, '$type'>, true> = {
  cid: true,
  publisher: true,
  handle: true,
  name: true,
  version: true,
  collections: true,
  bodyFormats: true,
  description: true,
  homepage: true,
  bundle: true,
  bundleCheck: true,
  firstSeenAt: true,
  updatedAt: true,
};

/**
 * Whether the status of an editor result of a registry agrees with its content,
 * which the schema cannot say. An `active` result has the `active` part and no
 * `reason`. Any other result has neither that part nor a field of it, so that it
 * carries no record text. Other unknown fields are allowed.
 *
 * Check the result with the validator too: this function does not.
 */
export function isEditorResultConsistent(result: defs.EditorResult): boolean {
  if (result.status === 'active') {
    return result.active !== undefined && result.reason === undefined;
  }
  const fields: Partial<Record<string, unknown>> = result;
  return ['active', ...Object.keys(ACTIVE_FIELDS)].every((name) => fields[name] === undefined);
}
