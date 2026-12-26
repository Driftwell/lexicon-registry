import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.setSenderRule";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $input: l.Payload<"application/json", l.ObjectSchema<{
    enabled: l.BooleanSchema;
}>>;
export type $Input<B = l.BinaryData> = l.InferPayload<typeof $input, B>;
export type $InputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $input, B>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    enabled: l.BooleanSchema;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Turns on or off the rule that lets in people vouched for by a trusted contact. It is off by default. Notices that already arrived stay where they are. Owner-only: the caller is an app that the owner approved on /connect for inboxManage, with AT Protocol service authentication. */
declare const main: l.Procedure<"org.example.layer.setSenderRule", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    enabled: l.BooleanSchema;
}>>, l.Payload<"application/json", l.ObjectSchema<{
    enabled: l.BooleanSchema;
}>>, readonly ["Forbidden", "AccountUnavailable"]>;
export { main };
declare const $lxm = "org.example.layer.setSenderRule";
type $lxm = typeof $lxm;
export { $lxm };
