import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.uploadFile";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $input: l.Payload<"*/*", undefined>;
export type $Input<B = l.BinaryData> = l.InferPayload<typeof $input, B>;
export type $InputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $input, B>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    blob: l.BlobSchema<{}>;
    expiresAt: l.StringSchema<{
        readonly format: "datetime";
    }>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Uploads a file for a later requestChange. The body is the raw bytes, with Content-Type. It needs an active grant of this owner with 'write' or 'suggest' access and 'create' or 'update' in its operations. The file is held, not saved: it is kept for this caller and owner only, nobody can read it, and it is deleted at 'expiresAt' unless a change request has used it. Uploading the same bytes again extends the time. The answer never says that the owner already has the file. Needs AT Protocol service authentication: the caller is the issuer of the token. */
declare const main: l.Procedure<"org.example.layer.uploadFile", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
}>, l.Payload<"*/*", undefined>, l.Payload<"application/json", l.ObjectSchema<{
    blob: l.BlobSchema<{}>;
    expiresAt: l.StringSchema<{
        readonly format: "datetime";
    }>;
}>>, readonly ["ChangeNotAllowed", "FileTooLarge", "UploadLimitReached", "InvalidFile", "AccountUnavailable"]>;
export { main };
declare const $lxm = "org.example.layer.uploadFile";
type $lxm = typeof $lxm;
export { $lxm };
