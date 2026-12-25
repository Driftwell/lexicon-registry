import type * as defs from './generated/org/example/registry/defs.defs.js';
/**
 * Whether the status of an editor result of a registry agrees with its content,
 * which the schema cannot say. An `active` result has the `active` part and no
 * `reason`. Any other result has neither that part nor a field of it, so that it
 * carries no record text. Other unknown fields are allowed.
 *
 * Check the result with the validator too: this function does not.
 */
export declare function isEditorResultConsistent(result: defs.EditorResult): boolean;
