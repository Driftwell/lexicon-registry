import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.setSender";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $input: l.Payload<"application/json", l.ObjectSchema<{
    did: l.StringSchema<{
        readonly format: "did";
    }>;
    decision: l.StringSchema<{
        maxLength: 64;
        knownValues: ["accepted", "declined", "blocked"];
    }>;
}>>;
export type $Input<B = l.BinaryData> = l.InferPayload<typeof $input, B>;
export type $InputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $input, B>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    did: l.StringSchema<{
        readonly format: "did";
    }>;
    decision: l.StringSchema<{
        maxLength: 64;
        knownValues: ["accepted", "declined", "blocked"];
    }>;
    decidedAt: l.StringSchema<{
        readonly format: "datetime";
    }>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Accepts, declines or blocks one sender, replacing the earlier decision. On 'accepted' the layer moves the sender's requests to the inbox and fetches the waiting copies. A declined or blocked sender's waiting requests are hidden, and nothing more is stored from a blocked one. No stored copy is deleted. The sender is never told. Owner-only: the caller is an app that the owner approved on /connect for inboxManage, with AT Protocol service authentication. */
declare const main: l.Procedure<"org.example.layer.setSender", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    did: l.StringSchema<{
        readonly format: "did";
    }>;
    decision: l.StringSchema<{
        maxLength: 64;
        knownValues: ["accepted", "declined", "blocked"];
    }>;
}>>, l.Payload<"application/json", l.ObjectSchema<{
    did: l.StringSchema<{
        readonly format: "did";
    }>;
    decision: l.StringSchema<{
        maxLength: 64;
        knownValues: ["accepted", "declined", "blocked"];
    }>;
    decidedAt: l.StringSchema<{
        readonly format: "datetime";
    }>;
}>>, readonly ["Forbidden", "AccountUnavailable"]>;
export { main };
declare const $lxm = "org.example.layer.setSender";
type $lxm = typeof $lxm;
export { $lxm };
