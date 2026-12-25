import { l } from "@atproto/lex";
import * as RegistryDefs from "./defs.defs.js";
declare const $nsid = "org.example.registry.searchServices";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly q: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 256;
    }>>;
    readonly kind: l.OptionalSchema<l.StringSchema<{
        maxLength: 64;
        knownValues: ["blog", "vouch", "mail", "layer"];
    }>>;
    readonly limit: l.OptionalSchema<l.WithDefaultSchema<l.IntegerSchema>>;
    readonly cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    services: l.ArraySchema<l.RefSchema<l.Validator<RegistryDefs.ServiceResult, RegistryDefs.ServiceResult>>>;
    cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Finds service listings in a registry. Public: needs no authentication. Every result has the status 'active'. The listings that the registry saw first most recently come first, with or without filters. A listing is not a review: 'active' means valid, proven and not hidden, and apps SHOULD say so. */
declare const main: l.Query<"org.example.registry.searchServices", l.ParamsSchema<{
    readonly q: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 256;
    }>>;
    readonly kind: l.OptionalSchema<l.StringSchema<{
        maxLength: 64;
        knownValues: ["blog", "vouch", "mail", "layer"];
    }>>;
    readonly limit: l.OptionalSchema<l.WithDefaultSchema<l.IntegerSchema>>;
    readonly cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    services: l.ArraySchema<l.RefSchema<l.Validator<RegistryDefs.ServiceResult, RegistryDefs.ServiceResult>>>;
    cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>>, undefined>;
export { main };
declare const $lxm = "org.example.registry.searchServices";
type $lxm = typeof $lxm;
export { $lxm };
