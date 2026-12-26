import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.notice";
type $nsid = typeof $nsid;
export { $nsid };
/** Private item of a layer: a notice that another account sent to the owner, and where the layer put it. It MUST NOT hold content. The schema accepts unknown fields, so a reader MUST use the rule function isInboxNotice of the types package. */
type Main = {
    $type: "org.example.layer.notice";
    /**
     * Who sent the notice.
     */
    "sender": l.DidString;
    /**
     * What happened to the item.
     */
    "event": "shared" | "updated" | "deleted" | "unshared" | l.UnknownString;
    /**
     * The 'entity://' address of the item. Its owner is the sender.
     */
    "uri": l.UriString;
    /**
     * Type of the item, the same as in uri.
     */
    "collection": l.NsidString;
    /**
     * The sender's ID of the notice.
     */
    "noticeId": string;
    /**
     * When the notice arrived.
     */
    "receivedAt": l.DatetimeString;
    /**
     * Where the layer put it.
     */
    "folder": "inbox" | "requests" | l.UnknownString;
};
export type { Main };
/** Private item of a layer: a notice that another account sent to the owner, and where the layer put it. It MUST NOT hold content. The schema accepts unknown fields, so a reader MUST use the rule function isInboxNotice of the types package. */
declare const main: l.RecordSchema<"tid", "org.example.layer.notice", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.layer.notice";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.layer.notice", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        event: "shared" | "updated" | "deleted" | "unshared" | l.UnknownString;
        uri: l.UriString;
        collection: l.NsidString;
        receivedAt: l.DatetimeString;
        sender: l.DidString;
        noticeId: string;
        folder: "inbox" | "requests" | l.UnknownString;
        $type: "org.example.layer.notice";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        event: "shared" | "updated" | "deleted" | "unshared" | l.UnknownString;
        uri: l.UriString;
        collection: l.NsidString;
        receivedAt: l.DatetimeString;
        sender: l.DidString;
        noticeId: string;
        folder: "inbox" | "requests" | l.UnknownString;
        $type: "org.example.layer.notice";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    event: "shared" | "updated" | "deleted" | "unshared" | l.UnknownString;
    uri: l.UriString;
    collection: l.NsidString;
    receivedAt: l.DatetimeString;
    sender: l.DidString;
    noticeId: string;
    folder: "inbox" | "requests" | l.UnknownString;
    $type: "org.example.layer.notice";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    event: "shared" | "updated" | "deleted" | "unshared" | l.UnknownString;
    uri: l.UriString;
    collection: l.NsidString;
    receivedAt: l.DatetimeString;
    sender: l.DidString;
    noticeId: string;
    folder: "inbox" | "requests" | l.UnknownString;
    $type: "org.example.layer.notice";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    event: "shared" | "updated" | "deleted" | "unshared" | l.UnknownString;
    uri: l.UriString;
    collection: l.NsidString;
    receivedAt: l.DatetimeString;
    sender: l.DidString;
    noticeId: string;
    folder: "inbox" | "requests" | l.UnknownString;
    $type: "org.example.layer.notice";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    event: "shared" | "updated" | "deleted" | "unshared" | l.UnknownString;
    uri: l.UriString;
    collection: l.NsidString;
    receivedAt: l.DatetimeString;
    sender: l.DidString;
    noticeId: string;
    folder: "inbox" | "requests" | l.UnknownString;
    $type: "org.example.layer.notice";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    event: "shared" | "updated" | "deleted" | "unshared" | l.UnknownString;
    uri: l.UriString;
    collection: l.NsidString;
    receivedAt: l.DatetimeString;
    sender: l.DidString;
    noticeId: string;
    folder: "inbox" | "requests" | l.UnknownString;
    $type: "org.example.layer.notice";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    event: "shared" | "updated" | "deleted" | "unshared" | l.UnknownString;
    uri: l.UriString;
    collection: l.NsidString;
    receivedAt: l.DatetimeString;
    sender: l.DidString;
    noticeId: string;
    folder: "inbox" | "requests" | l.UnknownString;
    $type: "org.example.layer.notice";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    event: "shared" | "updated" | "deleted" | "unshared" | l.UnknownString;
    uri: l.UriString;
    collection: l.NsidString;
    receivedAt: l.DatetimeString;
    sender: l.DidString;
    noticeId: string;
    folder: "inbox" | "requests" | l.UnknownString;
    $type: "org.example.layer.notice";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    event: "shared" | "updated" | "deleted" | "unshared" | l.UnknownString;
    uri: l.UriString;
    collection: l.NsidString;
    receivedAt: l.DatetimeString;
    sender: l.DidString;
    noticeId: string;
    folder: "inbox" | "requests" | l.UnknownString;
    $type: "org.example.layer.notice";
}>;
