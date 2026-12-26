import { l } from "@atproto/lex";
import * as LayerDefs from "./defs.defs.js";
declare const $nsid = "org.example.layer.requestChange";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $input: l.Payload<"application/json", l.ObjectSchema<{
    requestId: l.StringSchema<{
        readonly minLength: 1;
        readonly maxLength: 128;
    }>;
    operation: l.StringSchema<{
        maxLength: 64;
        knownValues: ["create", "update", "delete", "share"];
    }>;
    item: l.OptionalSchema<l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>>;
    baseCid: l.OptionalSchema<l.StringSchema<{
        readonly format: "cid";
    }>>;
    patch: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1048576;
    }>>;
    collection: l.OptionalSchema<l.StringSchema<{
        readonly format: "nsid";
    }>>;
    record: l.OptionalSchema<l.LexMapSchema>;
    grant: l.OptionalSchema<l.RefSchema<l.Validator<LayerDefs.ProposedGrant, LayerDefs.ProposedGrant>>>;
    message: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 3000;
        readonly maxGraphemes: 300;
    }>>;
    resultCid: l.OptionalSchema<l.StringSchema<{
        readonly format: "cid";
    }>>;
    sig: l.OptionalSchema<l.RefSchema<l.Validator<LayerDefs.Signature, LayerDefs.Signature>>>;
}>>;
export type $Input<B = l.BinaryData> = l.InferPayload<typeof $input, B>;
export type $InputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $input, B>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    status: l.StringSchema<{
        maxLength: 64;
        knownValues: ["accepted", "pending"];
    }>;
    uri: l.OptionalSchema<l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>>;
    cid: l.OptionalSchema<l.StringSchema<{
        readonly format: "cid";
    }>>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Asks the owner's layer to create, change, delete or share an item. A delete is final: there is no trash and no undo. 'update' takes item, baseCid and patch; 'delete' item and baseCid; 'create' collection and record; 'share' item and grant. All take requestId and may take message and sig; create and update may take resultCid, and SHOULD. Any other field is refused with InvalidRequest, which the schema cannot say: use checkChangeRequest of the types package. A request refused at once does not use up its requestId. A StaleBase error also carries 'currentCid', the CID of the current version, beside 'error' and 'message'; a caller that does not get it reads the item with getItem. A file that the change adds to a private item must be one that the caller uploaded with uploadFile and still holds, or one that the caller can read in an item of the same owner, with the same type and size. A change may not add a file to a public record. Needs AT Protocol service authentication: the caller is the issuer of the token. */
declare const main: l.Procedure<"org.example.layer.requestChange", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    requestId: l.StringSchema<{
        readonly minLength: 1;
        readonly maxLength: 128;
    }>;
    operation: l.StringSchema<{
        maxLength: 64;
        knownValues: ["create", "update", "delete", "share"];
    }>;
    item: l.OptionalSchema<l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>>;
    baseCid: l.OptionalSchema<l.StringSchema<{
        readonly format: "cid";
    }>>;
    patch: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1048576;
    }>>;
    collection: l.OptionalSchema<l.StringSchema<{
        readonly format: "nsid";
    }>>;
    record: l.OptionalSchema<l.LexMapSchema>;
    grant: l.OptionalSchema<l.RefSchema<l.Validator<LayerDefs.ProposedGrant, LayerDefs.ProposedGrant>>>;
    message: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 3000;
        readonly maxGraphemes: 300;
    }>>;
    resultCid: l.OptionalSchema<l.StringSchema<{
        readonly format: "cid";
    }>>;
    sig: l.OptionalSchema<l.RefSchema<l.Validator<LayerDefs.Signature, LayerDefs.Signature>>>;
}>>, l.Payload<"application/json", l.ObjectSchema<{
    status: l.StringSchema<{
        maxLength: 64;
        knownValues: ["accepted", "pending"];
    }>;
    uri: l.OptionalSchema<l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>>;
    cid: l.OptionalSchema<l.StringSchema<{
        readonly format: "cid";
    }>>;
}>>, readonly ["ItemNotFound", "ChangeNotAllowed", "StaleBase", "InvalidRecord", "FileNotFound", "AccountUnavailable", "RequestIdReused"]>;
export { main };
declare const $lxm = "org.example.layer.requestChange";
type $lxm = typeof $lxm;
export { $lxm };
