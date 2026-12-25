import * as change from './generated/org/example/layer/change.defs.js';
import * as declaration from './generated/org/example/layer/declaration.defs.js';
import * as publication from './generated/org/example/layer/publication.defs.js';
import * as suggestion from './generated/org/example/layer/suggestion.defs.js';
/** What a declaration says about the layer of an account. */
export type DeclarationReading = {
    result: 'layer';
    service: string;
    did: string;
    serviceId: string;
} | {
    result: 'no-layer';
} | {
    result: 'invalid';
};
/**
 * Reads a declaration. Pass `undefined` only if the PDS answered that there is
 * no record: a failed fetch is not that. For `no-layer` and `invalid`, contact
 * no server, also not one that you remember.
 */
export declare function readDeclaration(record: unknown): DeclarationReading;
/**
 * The declared key that was valid at a time, from `validFrom` up to but not
 * including `validUntil`. It does not matter whether the declaration has a
 * `service`. Validate the declaration first.
 */
export declare function findDeclaredKey(record: declaration.Main, key: string, at: Date): declaration.Key | undefined;
/**
 * The record types of the layer itself. No grant, connect request or change
 * request may name one: a service that could write grants could give itself
 * access to everything.
 */
export declare const PROTECTED_TYPES: readonly string[];
/** Whether a type is one of `PROTECTED_TYPES`, in any case of its letters. */
export declare function isProtectedType(type: string): boolean;
/** Whether a grant follows the rules, or the first reason why it does not. */
export type GrantCheck = 'valid' | 'malformed' | 'target' | 'create-without-collections' | 'layer-type' | 'other-owner';
/** Checks a grant that `owner` holds. Expiry is not checked: see `grantTerms`. */
export declare function checkGrant(record: unknown, owner: string): GrantCheck;
export type GrantOperation = 'create' | 'update' | 'delete' | 'share';
export type CopyMode = 'live' | 'cached' | 'delivered';
/** What a grant really allows at one time. */
export interface GrantTerms {
    access: 'none' | 'read' | 'suggest' | 'write';
    operations: GrantOperation[];
    copy: CopyMode;
    /** The only fields that can change, as JSON Pointers. Missing means all. */
    fields?: string[];
}
/**
 * The access of a grant that `owner` holds, at `now`. A grant that `checkGrant`
 * refuses, that has expired or whose `access` is unknown gives none. Use this,
 * not the fields of the record.
 */
export declare function grantTerms(record: unknown, owner: string, now: Date): GrantTerms;
/**
 * Whether a value is a history record (`layer.change`) that holds no content
 * and has the fields of its operation.
 */
export declare function isHistoryRecord(value: unknown): value is change.Main;
/**
 * Whether a value is a suggestion (`layer.suggestion`) in one of its two forms,
 * with the fields of its operation. A decided one holds no content.
 */
export declare function isSuggestion(value: unknown): value is suggestion.Main;
/**
 * Whether a value is a link from a private draft to its published record
 * (`layer.publication`) that holds nothing else.
 */
export declare function isPublication(value: unknown): value is publication.Main;
