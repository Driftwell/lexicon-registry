import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.notify";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $input: l.Payload<"application/json", l.ObjectSchema<{
    event: l.StringSchema<{
        maxLength: 64;
        knownValues: ["shared", "updated", "deleted", "unshared"];
    }>;
    uri: l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>;
    collection: l.StringSchema<{
        readonly format: "nsid";
    }>;
    noticeId: l.StringSchema<{
        readonly minLength: 1;
        readonly maxLength: 128;
    }>;
}>>;
export type $Input<B = l.BinaryData> = l.InferPayload<typeof $input, B>;
export type $InputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $input, B>;
export declare const $output: l.Payload<undefined, undefined>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Delivers a notice that an item was shared, updated, deleted or unshared. It MUST NOT carry content. The sender's layer server calls with a service token of the sender's account: the issuer is the owner in uri, the audience is the recipient's layer service. A repeat of a noticeId succeeds and does nothing. Read the recipient's declaration before each try. */
declare const main: l.Procedure<"org.example.layer.notify", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    event: l.StringSchema<{
        maxLength: 64;
        knownValues: ["shared", "updated", "deleted", "unshared"];
    }>;
    uri: l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>;
    collection: l.StringSchema<{
        readonly format: "nsid";
    }>;
    noticeId: l.StringSchema<{
        readonly minLength: 1;
        readonly maxLength: 128;
    }>;
}>>, l.Payload<undefined, undefined>, readonly ["AccountUnavailable"]>;
export { main };
declare const $lxm = "org.example.layer.notify";
type $lxm = typeof $lxm;
export { $lxm };
