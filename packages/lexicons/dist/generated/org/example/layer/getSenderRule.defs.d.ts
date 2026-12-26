import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.getSenderRule";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    enabled: l.BooleanSchema;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Gets whether people vouched for by a trusted contact are let into the inbox. False until the owner or an app turns it on. Owner-only: the caller is an app that the owner approved on /connect for inboxRead, with AT Protocol service authentication. */
declare const main: l.Query<"org.example.layer.getSenderRule", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    enabled: l.BooleanSchema;
}>>, readonly ["Forbidden", "AccountUnavailable"]>;
export { main };
declare const $lxm = "org.example.layer.getSenderRule";
type $lxm = typeof $lxm;
export { $lxm };
