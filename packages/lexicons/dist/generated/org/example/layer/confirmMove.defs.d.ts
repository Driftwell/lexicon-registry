import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.confirmMove";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $input: l.Payload<"application/json", l.ObjectSchema<{
    moveId: l.StringSchema<{
        readonly minLength: 22;
        readonly maxLength: 128;
    }>;
    manifestCid: l.StringSchema<{
        readonly format: "cid";
    }>;
    newService: l.StringSchema<{
        readonly maxLength: 2048;
    }>;
}>>;
export type $Input<B = l.BinaryData> = l.InferPayload<typeof $input, B>;
export type $InputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $input, B>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    open: l.BooleanSchema;
    heldUntil: l.OptionalSchema<l.StringSchema<{
        readonly format: "datetime";
    }>>;
    declarationCid: l.OptionalSchema<l.StringSchema<{
        readonly format: "cid";
    }>>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Called by the new layer server of a planned move on the old one: is the move still open and the imported export current? A positive answer holds the move for 5 minutes, until heldUntil, and the old server accepts no changes until the move is cancelled. Only 'open: true' allows a planned move: every error, timeout, unknown answer and 'open: false' leaves access rights off. Needs AT Protocol service authentication with a token signed by the owner's account: the issuer is the owner, not the calling server, and the audience is the old server's DID and service ID. Find the old server only through the owner's current declaration, over HTTPS, never through an address in the export, and refuse private network addresses. Never log moveId. */
declare const main: l.Procedure<"org.example.layer.confirmMove", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    moveId: l.StringSchema<{
        readonly minLength: 22;
        readonly maxLength: 128;
    }>;
    manifestCid: l.StringSchema<{
        readonly format: "cid";
    }>;
    newService: l.StringSchema<{
        readonly maxLength: 2048;
    }>;
}>>, l.Payload<"application/json", l.ObjectSchema<{
    open: l.BooleanSchema;
    heldUntil: l.OptionalSchema<l.StringSchema<{
        readonly format: "datetime";
    }>>;
    declarationCid: l.OptionalSchema<l.StringSchema<{
        readonly format: "cid";
    }>>;
}>>, readonly ["AccountUnavailable"]>;
export { main };
declare const $lxm = "org.example.layer.confirmMove";
type $lxm = typeof $lxm;
export { $lxm };
