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
/** Whether a service record follows the rules, or the first reason why it does not. */
export type ServiceRecordCheck = 'valid' | 'malformed' | 'app-account' | 'app-type' | 'url' | 'service';
/**
 * Checks a service record (`registry.service`) that the account `account`, a
 * DID, holds. It fetches nothing: check the app record with its validator, and
 * one proof of the website, before showing the listing. The proofs are in
 * docs/service-listing.md.
 */
export declare function checkServiceRecord(record: unknown, account: string): ServiceRecordCheck;
/**
 * Whether a service result of a registry agrees with itself, which the schema
 * cannot say. An `active` result has the `active` part and no `reason`, and in
 * that part: the service record passes `checkServiceRecord` for the account in
 * `uri`, `app` is a valid record of the type that the service record names,
 * without `accountIndicators`, and `host` is that of the record's `url`. Any
 * other result has neither the part nor a field of it.
 *
 * Check the result with the validator too: this function does not. Pass the
 * records as the client parses them, with blobs and links not left as JSON.
 * The function cannot tell whether the proof passed.
 */
export declare function isServiceResultConsistent(result: defs.ServiceResult): boolean;
