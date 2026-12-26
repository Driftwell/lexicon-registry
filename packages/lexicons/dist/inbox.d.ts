import type { OwnerPermission } from './connect.js';
import * as deletedMarker from './generated/org/example/layer/deletedMarker.defs.js';
import * as notice from './generated/org/example/layer/notice.defs.js';
/** The permission that opens each inbox method. No permission includes another. */
export declare const INBOX_METHODS: Readonly<Record<string, OwnerPermission>>;
/**
 * The OAuth scope that a recipient's layer needs to ask the recipient's PDS for
 * the token of `getSignedCopy`, to fetch a copy from a sender's layer. The
 * audience is any, because senders are not known in advance.
 */
export declare const COPY_SCOPE = "rpc:org.example.layer.getSignedCopy?aud=*";
/**
 * The record types that the owner approved for an app: the `collections` of its
 * grants that give any access at `now`. An inbox method shows and deletes only
 * these.
 *
 * @param grants The grant records of the calling app only, without those that
 *   wait for the owner's confirmation.
 */
export declare function inboxTypes(grants: readonly unknown[], owner: string, now: Date): string[];
/** Whether an address is that of a stored received copy of this owner. */
export declare function isReceivedCopyUri(uri: string, owner: string): boolean;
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
export declare function placeNotice(options: {
    decision?: string;
    ruleOn: boolean;
    vouched: boolean;
}): NoticePlacement;
/**
 * Whether the requests list shows a notice: not one of a blocked sender, and
 * not one that a declined sender sent up to the decision.
 *
 * @param receivedAt When the notice arrived.
 * @param decision The decision about its sender, if there is one.
 */
export declare function isListedRequest(receivedAt: string, decision?: {
    decision: string;
    decidedAt: string;
}): boolean;
/**
 * Whether a value is a stored notice (`layer.notice`) that holds nothing else,
 * of an item of its sender.
 */
export declare function isInboxNotice(value: unknown): value is notice.Main;
/** Whether a value is a deleted marker (`layer.deletedMarker`) that holds nothing else. */
export declare function isDeletedMarker(value: unknown): value is deletedMarker.Main;
