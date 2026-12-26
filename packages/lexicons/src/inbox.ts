// Rules of the owner-only inbox methods and their records. They are in
// docs/inbox.md. The functions take data and make no network calls.
import { isRequestId } from './change-requests.js';
import type { OwnerPermission } from './connect.js';
import { parseEntityUri, type EntityUriParts } from './entity-uri.js';
import * as deletedMarker from './generated/org/example/layer/deletedMarker.defs.js';
import * as deleteReceivedCopy from './generated/org/example/layer/deleteReceivedCopy.defs.js';
import * as getReceivedCopy from './generated/org/example/layer/getReceivedCopy.defs.js';
import * as getSenderRule from './generated/org/example/layer/getSenderRule.defs.js';
import * as getSignedCopy from './generated/org/example/layer/getSignedCopy.defs.js';
import * as listNotices from './generated/org/example/layer/listNotices.defs.js';
import * as listReceivedCopies from './generated/org/example/layer/listReceivedCopies.defs.js';
import * as listSenders from './generated/org/example/layer/listSenders.defs.js';
import * as notice from './generated/org/example/layer/notice.defs.js';
import { $type as RECEIVED_COPY } from './generated/org/example/layer/receivedCopy.defs.js';
import * as setSender from './generated/org/example/layer/setSender.defs.js';
import * as setSenderRule from './generated/org/example/layer/setSenderRule.defs.js';
import { hasOnly } from './has-only.js';
import { grantTerms } from './layer-records.js';

/** The permission that opens each inbox method. No permission includes another. */
export const INBOX_METHODS: Readonly<Record<string, OwnerPermission>> = Object.freeze({
  [listNotices.$lxm]: 'inboxRead',
  [listReceivedCopies.$lxm]: 'inboxRead',
  [getReceivedCopy.$lxm]: 'inboxRead',
  [listSenders.$lxm]: 'inboxRead',
  [getSenderRule.$lxm]: 'inboxRead',
  [setSender.$lxm]: 'inboxManage',
  [setSenderRule.$lxm]: 'inboxManage',
  [deleteReceivedCopy.$lxm]: 'inboxDelete',
});

/**
 * The OAuth scope that a recipient's layer needs to ask the recipient's PDS for
 * the token of `getSignedCopy`, to fetch a copy from a sender's layer. The
 * audience is any, because senders are not known in advance.
 */
export const COPY_SCOPE = `rpc:${getSignedCopy.$lxm}?aud=*`;

/**
 * The record types that the owner approved for an app: the `collections` of its
 * grants that give any access at `now`. An inbox method shows and deletes only
 * these.
 *
 * @param grants The grant records of the calling app only, without those that
 *   wait for the owner's confirmation.
 */
export function inboxTypes(grants: readonly unknown[], owner: string, now: Date): string[] {
  const types = grants.flatMap((record) =>
    grantTerms(record, owner, now).access === 'none'
      ? []
      : ((record as { collections?: string[] }).collections ?? []),
  );
  return [...new Set(types)];
}

const addressOf = (uri: string): EntityUriParts | undefined => {
  try {
    return parseEntityUri(uri);
  } catch {
    return undefined;
  }
};

/** Whether an address is that of a stored received copy of this owner. */
export function isReceivedCopyUri(uri: string, owner: string): boolean {
  const address = addressOf(uri);
  return address?.did === owner && address.type === RECEIVED_COPY;
}

/** Where a notice goes. `drop`: store nothing. */
export type NoticePlacement = 'inbox' | 'requests' | 'drop';

/**
 * Where a new notice goes. A decision overrides the sender rule.
 *
 * @param options.decision The decision about the sender, if there is one.
 * @param options.ruleOn Whether the sender rule is on.
 * @param options.vouched Whether `vouch.getPaths`, with the owner as viewer,
 *   finds a path to the sender.
 */
export function placeNotice(options: {
  decision?: string;
  ruleOn: boolean;
  vouched: boolean;
}): NoticePlacement {
  const { decision, ruleOn, vouched } = options;
  if (decision === undefined) return ruleOn && vouched ? 'inbox' : 'requests';
  if (decision === 'accepted') return 'inbox';
  return decision === 'blocked' ? 'drop' : 'requests';
}

/**
 * Whether the requests list shows a notice: not one of a blocked sender, and
 * not one that a declined sender sent up to the decision.
 *
 * @param receivedAt When the notice arrived.
 * @param decision The decision about its sender, if there is one.
 */
export function isListedRequest(
  receivedAt: string,
  decision?: { decision: string; decidedAt: string },
): boolean {
  if (decision?.decision === 'blocked') return false;
  if (decision?.decision !== 'declined') return true;
  return Date.parse(receivedAt) > Date.parse(decision.decidedAt);
}

// The two records below may keep no content, under any name. The schemas accept
// unknown fields, so each check holds the closed list of the field names.

const NOTICE_FIELDS = ['sender', 'event', 'uri', 'collection', 'noticeId', 'receivedAt', 'folder'];

/**
 * Whether a value is a stored notice (`layer.notice`) that holds nothing else,
 * of an item of its sender.
 */
export function isInboxNotice(value: unknown): value is notice.Main {
  const parsed = notice.main.$safeParse(value);
  if (!parsed.success) return false;
  const { sender, uri, collection, noticeId } = parsed.value;
  const address = addressOf(uri);
  return (
    hasOnly(parsed.value, NOTICE_FIELDS, notice.$type) &&
    address?.did === sender &&
    address.type === collection &&
    isRequestId(noticeId)
  );
}

/** Whether a value is a deleted marker (`layer.deletedMarker`) that holds nothing else. */
export function isDeletedMarker(value: unknown): value is deletedMarker.Main {
  const parsed = deletedMarker.main.$safeParse(value);
  return (
    parsed.success &&
    hasOnly(parsed.value, ['uri', 'cid', 'deletedAt'], deletedMarker.$type) &&
    addressOf(parsed.value.uri) !== undefined
  );
}
