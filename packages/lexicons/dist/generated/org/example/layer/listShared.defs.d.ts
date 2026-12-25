import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.listShared";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
    readonly limit: l.OptionalSchema<l.WithDefaultSchema<l.IntegerSchema>>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    items: l.ArraySchema<l.TypedUnionSchema<readonly [l.TypedRefSchema<l.TypedObjectValidator<SharedItem, SharedItem>>, l.TypedRefSchema<l.TypedObjectValidator<DeletedItem, DeletedItem>>, l.TypedRefSchema<l.TypedObjectValidator<UnsharedItem, UnsharedItem>>], false>>;
    cursor: l.StringSchema<{
        readonly maxLength: 1024;
    }>;
    more: l.BooleanSchema;
    reset: l.OptionalSchema<l.BooleanSchema>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Lists the items that the caller can read. Without a cursor: all items shared now. With one: only what changed since, each item once with its latest state. An item is reported only to a caller that could read it, and nothing that happens to it after the access ended is reported. Needs AT Protocol service authentication: the caller is the issuer of the token. */
declare const main: l.Query<"org.example.layer.listShared", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
    readonly limit: l.OptionalSchema<l.WithDefaultSchema<l.IntegerSchema>>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    items: l.ArraySchema<l.TypedUnionSchema<readonly [l.TypedRefSchema<l.TypedObjectValidator<SharedItem, SharedItem>>, l.TypedRefSchema<l.TypedObjectValidator<DeletedItem, DeletedItem>>, l.TypedRefSchema<l.TypedObjectValidator<UnsharedItem, UnsharedItem>>], false>>;
    cursor: l.StringSchema<{
        readonly maxLength: 1024;
    }>;
    more: l.BooleanSchema;
    reset: l.OptionalSchema<l.BooleanSchema>;
}>>, readonly ["AccountUnavailable"]>;
export { main };
declare const $lxm = "org.example.layer.listShared";
type $lxm = typeof $lxm;
export { $lxm };
/** An item that the caller can read, in its current version. */
type SharedItem = {
    $type?: "org.example.layer.listShared#sharedItem";
    /**
     * Address of the item.
     */
    "uri": l.UriString;
    /**
     * Type of the item.
     */
    "collection": l.NsidString;
    /**
     * CID of the current version.
     */
    "cid": l.CidString;
};
export type { SharedItem };
/** An item that the caller can read, in its current version. */
declare const sharedItem: l.TypedObjectSchema<"org.example.layer.listShared#sharedItem", l.Validator<SharedItem, SharedItem>>;
export { sharedItem };
/** An item that was deleted while the caller could read it. The address only. */
type DeletedItem = {
    $type?: "org.example.layer.listShared#deletedItem";
    /**
     * Address of the item.
     */
    "uri": l.UriString;
};
export type { DeletedItem };
/** An item that was deleted while the caller could read it. The address only. */
declare const deletedItem: l.TypedObjectSchema<"org.example.layer.listShared#deletedItem", l.Validator<DeletedItem, DeletedItem>>;
export { deletedItem };
/** An item that is no longer shared with the caller. The address only. */
type UnsharedItem = {
    $type?: "org.example.layer.listShared#unsharedItem";
    /**
     * Address of the item.
     */
    "uri": l.UriString;
};
export type { UnsharedItem };
/** An item that is no longer shared with the caller. The address only. */
declare const unsharedItem: l.TypedObjectSchema<"org.example.layer.listShared#unsharedItem", l.Validator<UnsharedItem, UnsharedItem>>;
export { unsharedItem };
