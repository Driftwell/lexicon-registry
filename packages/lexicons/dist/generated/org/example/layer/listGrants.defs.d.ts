import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.listGrants";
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
    grants: l.ArraySchema<l.RefSchema<l.Validator<Grant, Grant>>>;
    permissions: l.ArraySchema<l.StringSchema<{
        maxLength: 64;
        knownValues: ["inboxRead", "inboxManage", "inboxDelete"];
    }>>;
    cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Lists the caller's own active grants and owner-only permissions, never those of others. Expired grants, grants and permissions removed by disconnecting, and imported ones that wait for the owner do not appear. Needs AT Protocol service authentication: the caller is the issuer of the token. */
declare const main: l.Query<"org.example.layer.listGrants", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
    readonly limit: l.OptionalSchema<l.WithDefaultSchema<l.IntegerSchema>>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    grants: l.ArraySchema<l.RefSchema<l.Validator<Grant, Grant>>>;
    permissions: l.ArraySchema<l.StringSchema<{
        maxLength: 64;
        knownValues: ["inboxRead", "inboxManage", "inboxDelete"];
    }>>;
    cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>>, readonly ["AccountUnavailable"]>;
export { main };
declare const $lxm = "org.example.layer.listGrants";
type $lxm = typeof $lxm;
export { $lxm };
/** What one grant of the caller really allows, with defaults applied. It has 'items' or 'collections'. */
type Grant = {
    $type?: "org.example.layer.listGrants#grant";
    /**
     * Address of the grant.
     */
    "uri": l.UriString;
    /**
     * The items covered.
     */
    "items"?: (l.UriString)[];
    /**
     * Types of which every current and future private item is covered.
     */
    "collections"?: (l.NsidString)[];
    "access": "read" | "suggest" | "write" | l.UnknownString;
    /**
     * Empty for read access.
     */
    "operations": ("create" | "update" | "delete" | "share" | l.UnknownString)[];
    "copy": "live" | "cached" | "delivered" | l.UnknownString;
    /**
     * JSON Pointers of the only fields that can change. If missing, all can.
     */
    "fields"?: (string)[];
    "expiresAt"?: l.DatetimeString;
};
export type { Grant };
/** What one grant of the caller really allows, with defaults applied. It has 'items' or 'collections'. */
declare const grant: l.TypedObjectSchema<"org.example.layer.listGrants#grant", l.Validator<Grant, Grant>>;
export { grant };
