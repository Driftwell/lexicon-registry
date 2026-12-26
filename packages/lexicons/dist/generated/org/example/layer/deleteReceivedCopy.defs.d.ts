import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.deleteReceivedCopy";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $input: l.Payload<"application/json", l.ObjectSchema<{
    uri: l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>;
}>>;
export type $Input<B = l.BinaryData> = l.InferPayload<typeof $input, B>;
export type $InputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $input, B>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    uri: l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Deletes one stored received copy for good. It is final: there is no trash and no undo. The sender's original and other people's copies are not affected. The layer keeps only a marker with the item's address, CID and time, so that the same version is not fetched again. Each stored version has its own address. Deleting an address with no copy, also again, succeeds and changes nothing. A copy of a record type that the owner did not approve for the app is refused with Forbidden. Owner-only: the caller is an app that the owner approved on /connect for inboxDelete, with AT Protocol service authentication. */
declare const main: l.Procedure<"org.example.layer.deleteReceivedCopy", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    uri: l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>;
}>>, l.Payload<"application/json", l.ObjectSchema<{
    uri: l.StringSchema<{
        readonly format: "uri";
        readonly maxLength: 3072;
    }>;
}>>, readonly ["Forbidden", "AccountUnavailable"]>;
export { main };
declare const $lxm = "org.example.layer.deleteReceivedCopy";
type $lxm = typeof $lxm;
export { $lxm };
