import { l } from "@atproto/lex";
import * as LayerDefs from "./defs.defs.js";
declare const $nsid = "org.example.layer.getSignedCopy";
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
export declare const $output: l.Payload<"application/json", l.RefSchema<l.Validator<LayerDefs.SignedCopy, LayerDefs.SignedCopy>>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Gives the caller a signed copy of the current version of an item, with the caller as the only recipient. Needs a grant with the copy mode 'delivered'. Needs AT Protocol service authentication: the caller is the issuer of the token. */
declare const main: l.Query<"org.example.layer.getSignedCopy", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly uri: l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>;
}>, l.Payload<"application/json", l.RefSchema<l.Validator<LayerDefs.SignedCopy, LayerDefs.SignedCopy>>>, readonly ["ItemNotFound", "AccountUnavailable", "CopyNotAllowed"]>;
export { main };
declare const $lxm = "org.example.layer.getSignedCopy";
type $lxm = typeof $lxm;
export { $lxm };
