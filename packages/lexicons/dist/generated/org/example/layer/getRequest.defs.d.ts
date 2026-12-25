import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.getRequest";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly requestId: l.StringSchema<{
        readonly minLength: 1;
        readonly maxLength: 128;
    }>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    status: l.StringSchema<{
        maxLength: 64;
        knownValues: ["accepted", "pending", "rejected", "stale"];
    }>;
    uri: l.OptionalSchema<l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>>;
    cid: l.OptionalSchema<l.StringSchema<{
        readonly format: "cid";
    }>>;
    reason: l.OptionalSchema<l.StringSchema<{
        maxLength: 64;
        knownValues: ["ownerRejected", "itemChanged", "itemDeleted", "notAllowed", "invalid"];
    }>>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** What became of a change request that the caller sent. It never returns the content of the request. Needs AT Protocol service authentication: the caller is the issuer of the token. */
declare const main: l.Query<"org.example.layer.getRequest", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly requestId: l.StringSchema<{
        readonly minLength: 1;
        readonly maxLength: 128;
    }>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    status: l.StringSchema<{
        maxLength: 64;
        knownValues: ["accepted", "pending", "rejected", "stale"];
    }>;
    uri: l.OptionalSchema<l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>>;
    cid: l.OptionalSchema<l.StringSchema<{
        readonly format: "cid";
    }>>;
    reason: l.OptionalSchema<l.StringSchema<{
        maxLength: 64;
        knownValues: ["ownerRejected", "itemChanged", "itemDeleted", "notAllowed", "invalid"];
    }>>;
}>>, readonly ["ItemNotFound", "AccountUnavailable"]>;
export { main };
declare const $lxm = "org.example.layer.getRequest";
type $lxm = typeof $lxm;
export { $lxm };
