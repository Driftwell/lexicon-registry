import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.deletedMarker";
type $nsid = typeof $nsid;
export { $nsid };
/** Private item of a layer: what is left of a deleted received copy, so that the same version is not fetched again. It MUST NOT hold a subject, a text or other content. The schema accepts unknown fields, so a reader MUST use the rule function isDeletedMarker of the types package. */
type Main = {
    $type: "org.example.layer.deletedMarker";
    /**
     * The 'entity://' address of the sender's item.
     */
    "uri": l.UriString;
    /**
     * CID of the deleted version.
     */
    "cid": l.CidString;
    /**
     * When the copy was deleted.
     */
    "deletedAt": l.DatetimeString;
};
export type { Main };
/** Private item of a layer: what is left of a deleted received copy, so that the same version is not fetched again. It MUST NOT hold a subject, a text or other content. The schema accepts unknown fields, so a reader MUST use the rule function isDeletedMarker of the types package. */
declare const main: l.RecordSchema<"tid", "org.example.layer.deletedMarker", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.layer.deletedMarker";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.layer.deletedMarker", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        cid: l.CidString;
        uri: l.UriString;
        deletedAt: l.DatetimeString;
        $type: "org.example.layer.deletedMarker";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        cid: l.CidString;
        uri: l.UriString;
        deletedAt: l.DatetimeString;
        $type: "org.example.layer.deletedMarker";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    cid: l.CidString;
    uri: l.UriString;
    deletedAt: l.DatetimeString;
    $type: "org.example.layer.deletedMarker";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    cid: l.CidString;
    uri: l.UriString;
    deletedAt: l.DatetimeString;
    $type: "org.example.layer.deletedMarker";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    cid: l.CidString;
    uri: l.UriString;
    deletedAt: l.DatetimeString;
    $type: "org.example.layer.deletedMarker";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    cid: l.CidString;
    uri: l.UriString;
    deletedAt: l.DatetimeString;
    $type: "org.example.layer.deletedMarker";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    cid: l.CidString;
    uri: l.UriString;
    deletedAt: l.DatetimeString;
    $type: "org.example.layer.deletedMarker";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    cid: l.CidString;
    uri: l.UriString;
    deletedAt: l.DatetimeString;
    $type: "org.example.layer.deletedMarker";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    cid: l.CidString;
    uri: l.UriString;
    deletedAt: l.DatetimeString;
    $type: "org.example.layer.deletedMarker";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    cid: l.CidString;
    uri: l.UriString;
    deletedAt: l.DatetimeString;
    $type: "org.example.layer.deletedMarker";
}>;
