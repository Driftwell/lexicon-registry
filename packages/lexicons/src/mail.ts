// Rules of the mail records that a schema cannot hold. They are in
// docs/mail-records.md. The functions take data and make no network calls.
import { isRequestId } from './change-requests.js';
import { isEntityUri } from './entity-uri.js';
import * as defs from './generated/org/example/layer/defs.defs.js';
import * as sent from './generated/org/example/mail/sent.defs.js';
import * as state from './generated/org/example/mail/state.defs.js';
import * as message from './generated/org/example/message.defs.js';
import { parseText } from './parse-text.js';

/** `recipients` counts To, Cc and Bcc together. */
export const MAIL_LIMITS = Object.freeze({
  recipients: 50,
  subjectGraphemes: 300,
  subjectBytes: 3000,
  textBytes: 100_000,
});

export type MessageCheck = 'valid' | 'malformed' | 'too-many-recipients' | 'unknown-field';

const length = (value: unknown): number => (Array.isArray(value) ? value.length : 0);

/** Whether an object has only these fields, and no other `$type` than its own. */
const hasOnly = (value: object, names: readonly string[], type: string): boolean =>
  Object.entries(value).every(
    ([name, field]) =>
      field === undefined || (name === '$type' ? field === type : names.includes(name)),
  );

const isClosedRef = (ref: object): boolean => hasOnly(ref, ['uri', 'cid'], defs.itemRef.$type);

/**
 * Checks a message that is about to be written. It refuses every field that the
 * type does not list, such as `bcc`. A reader ignores unknown fields instead.
 * The total with Bcc is checked on the send record: see `checkSendRecord`.
 */
export function checkMessage(record: unknown): MessageCheck {
  const { to, cc } = (record ?? {}) as { to?: unknown; cc?: unknown };
  if (length(to) + length(cc) > MAIL_LIMITS.recipients) return 'too-many-recipients';
  const parsed = parseText<message.Main>(message.main, record);
  if (!parsed) return 'malformed';
  const { reply } = parsed;
  if (reply && !(isEntityUri(reply.root.uri) && isEntityUri(reply.parent.uri))) {
    return 'malformed';
  }
  const closed =
    hasOnly(
      record as object,
      ['to', 'cc', 'subject', 'text', 'reply', 'createdAt'],
      message.$type,
    ) &&
    (!reply ||
      (hasOnly(reply, ['root', 'parent'], `${message.$type}#reply`) &&
        isClosedRef(reply.root) &&
        isClosedRef(reply.parent)));
  return closed ? 'valid' : 'unknown-field';
}

export type SendRecordCheck = 'valid' | 'malformed' | 'too-many-recipients';

const ROLES = ['to', 'cc', 'bcc'];
const STATES = ['sending', 'waiting', 'sent', 'refused', 'failed'];

/** Checks a send record (`mail.sent`), also the total number of recipients. */
export function checkSendRecord(record: unknown): SendRecordCheck {
  const { recipients } = (record ?? {}) as { recipients?: unknown };
  if (length(recipients) > MAIL_LIMITS.recipients) return 'too-many-recipients';
  const parsed = parseText<sent.Main>(sent.main, record);
  if (!parsed) return 'malformed';
  const { requestId, messageUri, recipients: list } = parsed;
  const ok =
    isRequestId(requestId) &&
    (messageUri === undefined || isEntityUri(messageUri)) &&
    list.every(
      (entry) =>
        isRequestId(entry.requestId) && ROLES.includes(entry.role) && STATES.includes(entry.state),
    );
  return ok ? 'valid' : 'malformed';
}

/** Checks a message state (`mail.state`). */
export function checkMessageState(record: unknown): 'valid' | 'malformed' {
  const parsed = parseText<state.Main>(state.main, record);
  return parsed && isEntityUri(parsed.message.uri) ? 'valid' : 'malformed';
}

/**
 * The state that counts for each message, by its address: the one with the
 * newest `updatedAt`, and of equal times the later in the list. Records that
 * `checkMessageState` refuses are left out.
 */
export function latestStates(records: readonly unknown[]): Map<string, state.Main> {
  const latest = new Map<string, state.Main>();
  for (const record of records) {
    if (checkMessageState(record) !== 'valid') continue;
    const next = record as state.Main;
    const present = latest.get(next.message.uri);
    if (!present || Date.parse(next.updatedAt) >= Date.parse(present.updatedAt)) {
      latest.set(next.message.uri, next);
    }
  }
  return latest;
}
