import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.getItem";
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
    cid: l.StringSchema<{
        readonly format: "cid";
    }>;
    record: l.LexMapSchema;
    copy: l.StringSchema<{
        maxLength: 64;
        knownValues: ["live", "cached", "delivered"];
    }>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Reads an item that is granted to the caller, or a public record that a grant of the caller lists. It returns only the current version: old versions are not kept. Needs AT Protocol service authentication: the caller is the issuer of the token. */
declare const main: l.Query<"org.example.layer.getItem", l.ParamsSchema<{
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
    cid: l.StringSchema<{
        readonly format: "cid";
    }>;
    record: l.LexMapSchema;
    copy: l.StringSchema<{
        maxLength: 64;
        knownValues: ["live", "cached", "delivered"];
    }>;
}>>, readonly ["ItemNotFound", "AccountUnavailable"]>;
export { main };
declare const $lxm = "org.example.layer.getItem";
type $lxm = typeof $lxm;
export { $lxm };
