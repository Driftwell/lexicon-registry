import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.editor";
type $nsid = typeof $nsid;
export { $nsid };
/** Lists an editor, a small web app that creates or changes records of certain types. There is one record per editor: a new version replaces the record at the same address. The PDS may then delete the old bundle, so an app must keep its own copy of a bundle that the owner approved, and must ask the owner before using a new one. */
type Main = {
    $type: "org.example.layer.editor";
    "name": string;
    "version": string;
    /**
     * The record types that the editor creates or changes.
     */
    "collections": (l.NsidString)[];
    /**
     * The web app as a ZIP file. At most 5 MB is recommended.
     */
    "bundle": l.BlobRef;
    /**
     * The body formats that the editor supports, such as at.markpub.markdown. Two editors are interchangeable only if they support the same body format.
     */
    "bodyFormats"?: (l.NsidString)[];
    "description"?: string;
    /**
     * A web page about the editor. An 'https:' URL only.
     */
    "homepage"?: l.UriString;
    "createdAt": l.DatetimeString;
};
export type { Main };
/** Lists an editor, a small web app that creates or changes records of certain types. There is one record per editor: a new version replaces the record at the same address. The PDS may then delete the old bundle, so an app must keep its own copy of a bundle that the owner approved, and must ask the owner before using a new one. */
declare const main: l.RecordSchema<"tid", "org.example.layer.editor", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.layer.editor";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.layer.editor", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        name: string;
        description?: string | undefined;
        version: string;
        createdAt: l.DatetimeString;
        collections: (l.NsidString)[];
        bundle: l.BlobRef;
        bodyFormats?: (l.NsidString)[] | undefined;
        homepage?: l.UriString | undefined;
        $type: "org.example.layer.editor";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        name: string;
        description?: string | undefined;
        version: string;
        createdAt: l.DatetimeString;
        collections: (l.NsidString)[];
        bundle: l.BlobRef;
        bodyFormats?: (l.NsidString)[] | undefined;
        homepage?: l.UriString | undefined;
        $type: "org.example.layer.editor";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    name: string;
    description?: string | undefined;
    version: string;
    createdAt: l.DatetimeString;
    collections: (l.NsidString)[];
    bundle: l.BlobRef;
    bodyFormats?: (l.NsidString)[] | undefined;
    homepage?: l.UriString | undefined;
    $type: "org.example.layer.editor";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    name: string;
    description?: string | undefined;
    version: string;
    createdAt: l.DatetimeString;
    collections: (l.NsidString)[];
    bundle: l.BlobRef;
    bodyFormats?: (l.NsidString)[] | undefined;
    homepage?: l.UriString | undefined;
    $type: "org.example.layer.editor";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    name: string;
    description?: string | undefined;
    version: string;
    createdAt: l.DatetimeString;
    collections: (l.NsidString)[];
    bundle: l.BlobRef;
    bodyFormats?: (l.NsidString)[] | undefined;
    homepage?: l.UriString | undefined;
    $type: "org.example.layer.editor";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    name: string;
    description?: string | undefined;
    version: string;
    createdAt: l.DatetimeString;
    collections: (l.NsidString)[];
    bundle: l.BlobRef;
    bodyFormats?: (l.NsidString)[] | undefined;
    homepage?: l.UriString | undefined;
    $type: "org.example.layer.editor";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    name: string;
    description?: string | undefined;
    version: string;
    createdAt: l.DatetimeString;
    collections: (l.NsidString)[];
    bundle: l.BlobRef;
    bodyFormats?: (l.NsidString)[] | undefined;
    homepage?: l.UriString | undefined;
    $type: "org.example.layer.editor";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    name: string;
    description?: string | undefined;
    version: string;
    createdAt: l.DatetimeString;
    collections: (l.NsidString)[];
    bundle: l.BlobRef;
    bodyFormats?: (l.NsidString)[] | undefined;
    homepage?: l.UriString | undefined;
    $type: "org.example.layer.editor";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    name: string;
    description?: string | undefined;
    version: string;
    createdAt: l.DatetimeString;
    collections: (l.NsidString)[];
    bundle: l.BlobRef;
    bodyFormats?: (l.NsidString)[] | undefined;
    homepage?: l.UriString | undefined;
    $type: "org.example.layer.editor";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    name: string;
    description?: string | undefined;
    version: string;
    createdAt: l.DatetimeString;
    collections: (l.NsidString)[];
    bundle: l.BlobRef;
    bodyFormats?: (l.NsidString)[] | undefined;
    homepage?: l.UriString | undefined;
    $type: "org.example.layer.editor";
}>;
