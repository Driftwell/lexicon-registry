import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.listNotices";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly folder: l.OptionalSchema<l.WithDefaultSchema<l.StringSchema<{
        maxLength: 64;
        knownValues: ["inbox", "requests"];
    }>>>;
    readonly collection: l.OptionalSchema<l.StringSchema<{
        readonly format: "nsid";
    }>>;
    readonly limit: l.OptionalSchema<l.WithDefaultSchema<l.IntegerSchema>>;
    readonly cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    notices: l.ArraySchema<l.RefSchema<l.Validator<Notice, Notice>>>;
    cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Lists the notices of the inbox or of the requests list, newest first, without content, only of the record types that the owner approved for the app. A known sender is someone the owner accepted, or someone the owner sent or shared something with. All others go to requests, unless the sender rule lets them in. The layer decides, not the app. Owner-only: the caller is an app that the owner approved on /connect for inboxRead, with AT Protocol service authentication. */
declare const main: l.Query<"org.example.layer.listNotices", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly folder: l.OptionalSchema<l.WithDefaultSchema<l.StringSchema<{
        maxLength: 64;
        knownValues: ["inbox", "requests"];
    }>>>;
    readonly collection: l.OptionalSchema<l.StringSchema<{
        readonly format: "nsid";
    }>>;
    readonly limit: l.OptionalSchema<l.WithDefaultSchema<l.IntegerSchema>>;
    readonly cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    notices: l.ArraySchema<l.RefSchema<l.Validator<Notice, Notice>>>;
    cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>>, readonly ["Forbidden", "AccountUnavailable"]>;
export { main };
declare const $lxm = "org.example.layer.listNotices";
type $lxm = typeof $lxm;
export { $lxm };
/** One notice. It holds no content. */
type Notice = {
    $type?: "org.example.layer.listNotices#notice";
    /**
     * Who sent the notice.
     */
    "sender": l.DidString;
    /**
     * What happened to the item.
     */
    "event": "shared" | "updated" | "deleted" | "unshared" | l.UnknownString;
    /**
     * The 'entity://' address of the item.
     */
    "uri": l.UriString;
    /**
     * Type of the item.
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
     * The list that holds it.
     */
    "folder": "inbox" | "requests" | l.UnknownString;
};
export type { Notice };
/** One notice. It holds no content. */
declare const notice: l.TypedObjectSchema<"org.example.layer.listNotices#notice", l.Validator<Notice, Notice>>;
export { notice };
