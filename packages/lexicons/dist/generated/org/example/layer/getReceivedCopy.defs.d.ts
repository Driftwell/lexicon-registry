import { l } from "@atproto/lex";
import * as LayerDefs from "./defs.defs.js";
declare const $nsid = "org.example.layer.getReceivedCopy";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly uri: l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    uri: l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>;
    bundle: l.RefSchema<l.Validator<LayerDefs.CopyBundle, LayerDefs.CopyBundle>>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Gets one stored copy with its whole bundle, which can be checked offline. Owner-only: the caller is an app that the owner approved on /connect for inboxRead, with AT Protocol service authentication. */
declare const main: l.Query<"org.example.layer.getReceivedCopy", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly uri: l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    uri: l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>;
    bundle: l.RefSchema<l.Validator<LayerDefs.CopyBundle, LayerDefs.CopyBundle>>;
}>>, readonly ["CopyNotFound", "Forbidden", "AccountUnavailable"]>;
export { main };
declare const $lxm = "org.example.layer.getReceivedCopy";
type $lxm = typeof $lxm;
export { $lxm };
