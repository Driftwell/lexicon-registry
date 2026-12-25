// Which vouches count. The rules are in docs/vouches.md. The functions take
// data and make no network calls; they validate no record and compute no CID.
import { isDatetimeString } from '@atproto/syntax';
import { partProblem } from './entity-uri.js';
import type * as accept from './generated/org/example/vouch/accept.defs.js';
import { $type as ACCEPT } from './generated/org/example/vouch/accept.defs.js';
import type * as person from './generated/org/example/vouch/person.defs.js';
import { $type as PERSON } from './generated/org/example/vouch/person.defs.js';

/** How far ahead `createdAt` may be, for clocks that differ. */
const CLOCK_DIFFERENCE_MS = 5 * 60 * 1000;

/** Whether a vouch counts, or the first reason why it does not. */
export type VouchCheck =
  'valid' | 'malformed' | 'self-vouch' | 'too-long' | 'not-yet-valid' | 'expired' | 'not-accepted';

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

/** The account of an `at://` record address of one type that names it by DID. */
function accountOf(uri: string, type: string): string | undefined {
  if (typeof uri !== 'string' || !uri.startsWith('at://')) return undefined;
  const parts = uri.slice('at://'.length).split('/');
  const [did, collection, key] = parts;
  if (parts.length !== 3 || collection !== type) return undefined;
  return partProblem(did, collection, key) === undefined ? did : undefined;
}

/** Milliseconds of a datetime of the AT Protocol, or nothing if it is not one. */
function timeOf(value: unknown): number | undefined {
  if (!isDatetimeString(value)) return undefined;
  const time = Date.parse(value);
  return Number.isNaN(time) ? undefined : time;
}

/** The same date and time in UTC a year later; 29 February becomes 28 February. */
function oneYearAfter(time: number): number {
  const date = new Date(time);
  const month = date.getUTCMonth();
  date.setUTCFullYear(date.getUTCFullYear() + 1);
  // 29 February rolled over to March: day 0 is the last day of the month before.
  if (date.getUTCMonth() !== month) date.setUTCDate(0);
  return date.getTime();
}

/**
 * The latest `expiresAt` that a vouch of this `createdAt` may have, in UTC.
 *
 * @throws {TypeError} If `createdAt` is not a datetime.
 */
export function vouchExpiryLimit(createdAt: string): string {
  const time = timeOf(createdAt);
  if (time === undefined) throw new TypeError('createdAt is not a datetime');
  return new Date(oneYearAfter(time)).toISOString();
}

/**
 * Whether a vouch is valid at `now`. It needs an acceptance, in the account of
 * its subject, of this very version: give every acceptance that may be one.
 *
 * Check the records with the validator and compute the CID (`recordCid`) too:
 * this function does neither.
 */
export function checkVouch(
  vouch: VouchToCheck,
  acceptances: readonly AcceptanceToCheck[],
  now: Date,
): VouchCheck {
  const voucher = accountOf(vouch.uri, PERSON);
  const { subject, createdAt, expiresAt } = vouch.record;
  const created = timeOf(createdAt);
  const expires = timeOf(expiresAt);
  const time = now.getTime();
  if (
    voucher === undefined ||
    typeof subject !== 'string' ||
    created === undefined ||
    expires === undefined ||
    Number.isNaN(time)
  ) {
    return 'malformed';
  }
  if (subject === voucher) return 'self-vouch';
  if (expires > oneYearAfter(created)) return 'too-long';
  if (created > time + CLOCK_DIFFERENCE_MS) return 'not-yet-valid';
  if (time >= expires) return 'expired';
  const accepted = acceptances.some(
    ({ uri, record }) =>
      accountOf(uri, ACCEPT) === subject &&
      record.vouch?.uri === vouch.uri &&
      record.vouch.cid === vouch.cid,
  );
  return accepted ? 'valid' : 'not-accepted';
}
