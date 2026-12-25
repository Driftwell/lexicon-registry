import { l } from "@atproto/lex";
import * as RegistryDefs from "./defs.defs.js";
declare const $nsid = "org.example.registry.searchEditors";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly collection: l.OptionalSchema<l.StringSchema<{
        readonly format: "nsid";
    }>>;
    readonly bodyFormat: l.OptionalSchema<l.StringSchema<{
        readonly format: "nsid";
    }>>;
    readonly q: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 256;
    }>>;
    readonly limit: l.OptionalSchema<l.WithDefaultSchema<l.IntegerSchema>>;
    readonly cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    editors: l.ArraySchema<l.RefSchema<l.Validator<RegistryDefs.EditorResult, RegistryDefs.EditorResult>>>;
    cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Finds editors in a registry. Public: needs no authentication. Every result has the status 'active'. The editors that the registry saw first most recently are listed first, with or without filters, so with no filter it lists the newest. 'active' means valid and not hidden. It does not mean reviewed, and apps SHOULD say so. The caller MUST check the bundle hash itself, and SHOULD read the record from the publisher's PDS before the first use. An editor has one record, and a new version replaces it at the same address. The PDS may then delete the old bundle, so an app keeps its own copy of the bundle that the owner approved. To notice an update, compare bundle CIDs, not version texts. */
declare const main: l.Query<"org.example.registry.searchEditors", l.ParamsSchema<{
    readonly collection: l.OptionalSchema<l.StringSchema<{
        readonly format: "nsid";
    }>>;
    readonly bodyFormat: l.OptionalSchema<l.StringSchema<{
        readonly format: "nsid";
    }>>;
    readonly q: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 256;
    }>>;
    readonly limit: l.OptionalSchema<l.WithDefaultSchema<l.IntegerSchema>>;
    readonly cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    editors: l.ArraySchema<l.RefSchema<l.Validator<RegistryDefs.EditorResult, RegistryDefs.EditorResult>>>;
    cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>>, undefined>;
export { main };
declare const $lxm = "org.example.registry.searchEditors";
type $lxm = typeof $lxm;
export { $lxm };
