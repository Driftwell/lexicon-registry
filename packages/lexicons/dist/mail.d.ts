import * as state from './generated/org/example/mail/state.defs.js';
/** `recipients` counts To, Cc and Bcc together. */
export declare const MAIL_LIMITS: Readonly<{
    recipients: 50;
    subjectGraphemes: 300;
    subjectBytes: 3000;
    textBytes: 100000;
}>;
export type MessageCheck = 'valid' | 'malformed' | 'too-many-recipients' | 'unknown-field';
/**
 * Checks a message that is about to be written. It refuses every field that the
 * type does not list, such as `bcc`. A reader ignores unknown fields instead.
 * The total with Bcc is checked on the send record: see `checkSendRecord`.
 */
export declare function checkMessage(record: unknown): MessageCheck;
export type SendRecordCheck = 'valid' | 'malformed' | 'too-many-recipients';
/** Checks a send record (`mail.sent`), also the total number of recipients. */
export declare function checkSendRecord(record: unknown): SendRecordCheck;
/** Checks a message state (`mail.state`). */
export declare function checkMessageState(record: unknown): 'valid' | 'malformed';
/**
 * The state that counts for each message, by its address: the one with the
 * newest `updatedAt`, and of equal times the later in the list. Records that
 * `checkMessageState` refuses are left out.
 */
export declare function latestStates(records: readonly unknown[]): Map<string, state.Main>;
