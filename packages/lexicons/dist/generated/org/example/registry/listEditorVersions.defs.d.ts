import { l } from "@atproto/lex";
declare const $nsid = "org.example.registry.listEditorVersions";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly uri: l.StringSchema<{
        readonly format: "at-uri";
    }>;
    readonly limit: l.OptionalSchema<l.WithDefaultSchema<l.IntegerSchema>>;
    readonly cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    uri: l.StringSchema<{
        readonly format: "at-uri";
    }>;
    versions: l.ArraySchema<l.RefSchema<l.Validator<Version, Version>>>;
    cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Lists the versions of one editor that this registry has seen, newest first. Public: needs no authentication. The history starts when this registry first saw the editor, so earlier versions are missing. Only an active editor has a history here. 'active' means valid and not hidden. It does not mean reviewed, and apps SHOULD say so. The caller MUST check the bundle hash itself, and SHOULD read the record from the publisher's PDS before the first use. An editor has one record, and a new version replaces it at the same address. The PDS may then delete the old bundle, so an app keeps its own copy of the bundle that the owner approved. To notice an update, compare bundle CIDs, not version texts. */
declare const main: l.Query<"org.example.registry.listEditorVersions", l.ParamsSchema<{
    readonly uri: l.StringSchema<{
        readonly format: "at-uri";
    }>;
    readonly limit: l.OptionalSchema<l.WithDefaultSchema<l.IntegerSchema>>;
    readonly cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    uri: l.StringSchema<{
        readonly format: "at-uri";
    }>;
    versions: l.ArraySchema<l.RefSchema<l.Validator<Version, Version>>>;
    cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>>, readonly ["EditorNotAvailable"]>;
export { main };
declare const $lxm = "org.example.registry.listEditorVersions";
type $lxm = typeof $lxm;
export { $lxm };
/** One version that the registry has seen. The two marks compare it with the version seen before it, and are false for the first one seen. */
type Version = {
    $type?: "org.example.registry.listEditorVersions#version";
    /**
     * CID of the record.
     */
    "cid": l.CidString;
    "version": string;
    "bundleCid": l.CidString;
    /**
     * In bytes.
     */
    "bundleSize": number;
    "collections": (l.NsidString)[];
    /**
     * When this registry saw the version.
     */
    "seenAt": l.DatetimeString;
    /**
     * The bundle CID changed but the version text did not.
     */
    "bundleChangedWithoutVersion": boolean;
    /**
     * The collections changed.
     */
    "collectionsChanged": boolean;
};
export type { Version };
/** One version that the registry has seen. The two marks compare it with the version seen before it, and are false for the first one seen. */
declare const version: l.TypedObjectSchema<"org.example.registry.listEditorVersions#version", l.Validator<Version, Version>>;
export { version };
