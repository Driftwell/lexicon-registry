import type * as accept from './generated/org/example/vouch/accept.defs.js';
import type * as person from './generated/org/example/vouch/person.defs.js';
/** Whether a vouch counts, or the first reason why it does not. */
export type VouchCheck = 'valid' | 'malformed' | 'self-vouch' | 'too-long' | 'not-yet-valid' | 'expired' | 'not-accepted';
/** A vouch as it was read: its address, the CID of this version, and the record. */
export interface VouchToCheck {
    uri: string;
    cid: string;
    record: person.Main;
}
/** An acceptance as it was read. */
export interface AcceptanceToCheck {
    uri: string;
    record: accept.Main;
}
/**
 * The latest `expiresAt` that a vouch of this `createdAt` may have, in UTC.
 *
 * @throws {TypeError} If `createdAt` is not a datetime.
 */
export declare function vouchExpiryLimit(createdAt: string): string;
/**
 * Whether a vouch is valid at `now`. It needs an acceptance, in the account of
 * its subject, of this very version: give every acceptance that may be one.
 *
 * Check the records with the validator and compute the CID (`recordCid`) too:
 * this function does neither.
 */
export declare function checkVouch(vouch: VouchToCheck, acceptances: readonly AcceptanceToCheck[], now: Date): VouchCheck;
