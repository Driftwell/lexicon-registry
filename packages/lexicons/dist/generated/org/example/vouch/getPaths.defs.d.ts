import { l } from "@atproto/lex";
import * as RepoStrongRef from "../../../com/atproto/repo/strongRef.defs.js";
declare const $nsid = "org.example.vouch.getPaths";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly viewer: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly account: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly limit: l.OptionalSchema<l.WithDefaultSchema<l.IntegerSchema>>;
    readonly cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    paths: l.ArraySchema<l.RefSchema<l.Validator<Path, Path>>>;
    cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Gets the valid, accepted vouches that connect a viewer to an account: the viewer vouched for it (one step), or someone the viewer vouched for did (two steps). Needs service authentication: the token's issuer MUST equal 'viewer'. Every other caller, with or without a token, gets the same 'Forbidden' error, checked before anything else about the data. Paths through a voucher that the viewer ignores are omitted without a sign; the viewer's own vouch for that account stays. No paths is a normal empty result. Returns the records, so that the caller can check them. It gives no score and does not verify that anyone is human. */
declare const main: l.Query<"org.example.vouch.getPaths", l.ParamsSchema<{
    readonly viewer: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly account: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly limit: l.OptionalSchema<l.WithDefaultSchema<l.IntegerSchema>>;
    readonly cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    paths: l.ArraySchema<l.RefSchema<l.Validator<Path, Path>>>;
    cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>>, readonly ["Forbidden", "TemporarilyUnavailable"]>;
export { main };
declare const $lxm = "org.example.vouch.getPaths";
type $lxm = typeof $lxm;
export { $lxm };
/** A chain of vouches from the viewer to the account. */
type Path = {
    $type?: "org.example.vouch.getPaths#path";
    /**
     * In order: the first vouch is by the viewer, the last one is for the account.
     */
    "steps": (Step)[];
};
export type { Path };
/** A chain of vouches from the viewer to the account. */
declare const path: l.TypedObjectSchema<"org.example.vouch.getPaths#path", l.Validator<Path, Path>>;
export { path };
/** One vouch and its acceptance. The voucher is the account in 'vouch.uri'. */
type Step = {
    $type?: "org.example.vouch.getPaths#step";
    /**
     * The vouch.person record.
     */
    "vouch": RepoStrongRef.Main;
    /**
     * The vouch.accept record.
     */
    "acceptance": RepoStrongRef.Main;
};
export type { Step };
/** One vouch and its acceptance. The voucher is the account in 'vouch.uri'. */
declare const step: l.TypedObjectSchema<"org.example.vouch.getPaths#step", l.Validator<Step, Step>>;
export { step };
