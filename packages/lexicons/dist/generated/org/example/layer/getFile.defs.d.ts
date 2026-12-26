import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.getFile";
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
    readonly cid: l.StringSchema<{
        readonly format: "cid";
    }>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $output: l.Payload<"*/*", undefined>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Reads a file that the current version of a private item uses. Whoever can read the item now can read its files; the fields of a grant play no part, and the copy mode of the item covers them. Returns the raw bytes. The answer carries the stored content type, Content-Length, 'X-Content-Type-Options: nosniff', 'Content-Disposition: attachment', "Content-Security-Policy: default-src 'none'; sandbox" and 'Cache-Control: no-store'. The caller SHOULD check that the bytes match 'cid'. Files of public records stay on the PDS. Needs AT Protocol service authentication: the caller is the issuer of the token. */
declare const main: l.Query<"org.example.layer.getFile", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly uri: l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>;
    readonly cid: l.StringSchema<{
        readonly format: "cid";
    }>;
}>, l.Payload<"*/*", undefined>, readonly ["ItemNotFound", "FileNotFound", "AccountUnavailable"]>;
export { main };
declare const $lxm = "org.example.layer.getFile";
type $lxm = typeof $lxm;
export { $lxm };
