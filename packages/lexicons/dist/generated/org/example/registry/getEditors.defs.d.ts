import { l } from "@atproto/lex";
import * as RegistryDefs from "./defs.defs.js";
declare const $nsid = "org.example.registry.getEditors";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly uris: l.ArraySchema<l.StringSchema<{
        readonly format: "at-uri";
    }>>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    editors: l.ArraySchema<l.RefSchema<l.Validator<RegistryDefs.EditorResult, RegistryDefs.EditorResult>>>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Gets editors by the addresses of their records. Public: needs no authentication. It returns one result for each address, in the same order, including those that the registry has not found. 'active' means valid and not hidden. It does not mean reviewed, and apps SHOULD say so. The caller MUST check the bundle hash itself, and SHOULD read the record from the publisher's PDS before the first use. An editor has one record, and a new version replaces it at the same address. The PDS may then delete the old bundle, so an app keeps its own copy of the bundle that the owner approved. To notice an update, compare bundle CIDs, not version texts. */
declare const main: l.Query<"org.example.registry.getEditors", l.ParamsSchema<{
    readonly uris: l.ArraySchema<l.StringSchema<{
        readonly format: "at-uri";
    }>>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    editors: l.ArraySchema<l.RefSchema<l.Validator<RegistryDefs.EditorResult, RegistryDefs.EditorResult>>>;
}>>, undefined>;
export { main };
declare const $lxm = "org.example.registry.getEditors";
type $lxm = typeof $lxm;
export { $lxm };
