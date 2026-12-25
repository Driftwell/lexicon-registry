import { l } from "@atproto/lex";
import * as RegistryDefs from "./defs.defs.js";
declare const $nsid = "org.example.registry.getServices";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly uris: l.ArraySchema<l.StringSchema<{
        readonly format: "at-uri";
    }>>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    services: l.ArraySchema<l.RefSchema<l.Validator<RegistryDefs.ServiceResult, RegistryDefs.ServiceResult>>>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Gets service listings by the addresses of their records. Public: needs no authentication. It returns one result for each address, in the same order, including those that the registry has not found. A listing is not a review: 'active' means valid, proven and not hidden, and apps SHOULD say so. */
declare const main: l.Query<"org.example.registry.getServices", l.ParamsSchema<{
    readonly uris: l.ArraySchema<l.StringSchema<{
        readonly format: "at-uri";
    }>>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    services: l.ArraySchema<l.RefSchema<l.Validator<RegistryDefs.ServiceResult, RegistryDefs.ServiceResult>>>;
}>>, undefined>;
export { main };
declare const $lxm = "org.example.registry.getServices";
type $lxm = typeof $lxm;
export { $lxm };
