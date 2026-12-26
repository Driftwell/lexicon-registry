import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.listReceivedCopies";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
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
    copies: l.ArraySchema<l.RefSchema<l.Validator<Copy, Copy>>>;
    cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Lists the stored signed copies, newest first, without content, only of the record types that the owner approved for the app. Owner-only: the caller is an app that the owner approved on /connect for inboxRead, with AT Protocol service authentication. */
declare const main: l.Query<"org.example.layer.listReceivedCopies", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly collection: l.OptionalSchema<l.StringSchema<{
        readonly format: "nsid";
    }>>;
    readonly limit: l.OptionalSchema<l.WithDefaultSchema<l.IntegerSchema>>;
    readonly cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    copies: l.ArraySchema<l.RefSchema<l.Validator<Copy, Copy>>>;
    cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>>, readonly ["Forbidden", "AccountUnavailable"]>;
export { main };
declare const $lxm = "org.example.layer.listReceivedCopies";
type $lxm = typeof $lxm;
export { $lxm };
/** One stored copy. It holds no content. */
type Copy = {
    $type?: "org.example.layer.listReceivedCopies#copy";
    /**
     * The address of the stored copy, for getReceivedCopy and deleteReceivedCopy.
     */
    "uri": l.UriString;
    /**
     * Who sent the item.
     */
    "sender": l.DidString;
    /**
     * The 'entity://' address of the sender's item.
     */
    "itemUri": l.UriString;
    /**
     * Type of the item.
     */
    "collection": l.NsidString;
    /**
     * CID of the received version.
     */
    "cid": l.CidString;
    /**
     * When the copy was received.
     */
    "receivedAt": l.DatetimeString;
};
export type { Copy };
/** One stored copy. It holds no content. */
declare const copy: l.TypedObjectSchema<"org.example.layer.listReceivedCopies#copy", l.Validator<Copy, Copy>>;
export { copy };
