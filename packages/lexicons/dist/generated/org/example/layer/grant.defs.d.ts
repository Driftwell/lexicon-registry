import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.grant";
type $nsid = typeof $nsid;
export { $nsid };
/** Private item of a layer that gives one person or service access to items. Exactly one of 'items' and 'collections' is set, and 'create' needs 'collections'. No grant may name a type of the layer itself. The schema cannot say this: use the rule functions checkGrant and grantTerms of the types package. An unknown value never widens access. Whether an imported grant waits for the owner's confirmation is kept by the layer beside the record, not in it. */
type Main = {
    $type: "org.example.layer.grant";
    /**
     * The one account or service that gets the access.
     */
    "audience": l.DidString;
    /**
     * The items covered. Set this or 'collections'.
     */
    "items"?: (l.UriString)[];
    /**
     * Types of which every current and future private item is covered. Set this or 'items'.
     */
    "collections"?: (l.NsidString)[];
    /**
     * Each level includes the ones before it. With suggest, changes wait for the owner. An unknown value gives no access.
     */
    "access": "read" | "suggest" | "write" | l.UnknownString;
    /**
     * What a suggest or write grant allows. If missing, only 'update'. Unknown values are ignored.
     */
    "operations"?: ("create" | "update" | "delete" | "share" | l.UnknownString)[];
    /**
     * JSON Pointers of the fields that can change. If missing, all can. It does not limit reading. '/a' covers '/a/b', and a move or copy in a patch counts for both paths.
     */
    "fields"?: (string)[];
    /**
     * What the reader may keep. If missing, 'cached'; an unknown value counts as 'live'.
     */
    "copy"?: "live" | "cached" | "delivered" | l.UnknownString;
    "createdAt": l.DatetimeString;
    /**
     * From this time on the grant gives no access.
     */
    "expiresAt"?: l.DatetimeString;
};
export type { Main };
/** Private item of a layer that gives one person or service access to items. Exactly one of 'items' and 'collections' is set, and 'create' needs 'collections'. No grant may name a type of the layer itself. The schema cannot say this: use the rule functions checkGrant and grantTerms of the types package. An unknown value never widens access. Whether an imported grant waits for the owner's confirmation is kept by the layer beside the record, not in it. */
declare const main: l.RecordSchema<"tid", "org.example.layer.grant", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.layer.grant";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.layer.grant", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        copy?: ("live" | "cached" | "delivered" | l.UnknownString) | undefined;
        items?: (l.UriString)[] | undefined;
        audience: l.DidString;
        access: "read" | "suggest" | "write" | l.UnknownString;
        expiresAt?: l.DatetimeString | undefined;
        createdAt: l.DatetimeString;
        collections?: (l.NsidString)[] | undefined;
        operations?: ("create" | "update" | "delete" | "share" | l.UnknownString)[] | undefined;
        fields?: (string)[] | undefined;
        $type: "org.example.layer.grant";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        copy?: ("live" | "cached" | "delivered" | l.UnknownString) | undefined;
        items?: (l.UriString)[] | undefined;
        audience: l.DidString;
        access: "read" | "suggest" | "write" | l.UnknownString;
        expiresAt?: l.DatetimeString | undefined;
        createdAt: l.DatetimeString;
        collections?: (l.NsidString)[] | undefined;
        operations?: ("create" | "update" | "delete" | "share" | l.UnknownString)[] | undefined;
        fields?: (string)[] | undefined;
        $type: "org.example.layer.grant";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    copy?: ("live" | "cached" | "delivered" | l.UnknownString) | undefined;
    items?: (l.UriString)[] | undefined;
    audience: l.DidString;
    access: "read" | "suggest" | "write" | l.UnknownString;
    expiresAt?: l.DatetimeString | undefined;
    createdAt: l.DatetimeString;
    collections?: (l.NsidString)[] | undefined;
    operations?: ("create" | "update" | "delete" | "share" | l.UnknownString)[] | undefined;
    fields?: (string)[] | undefined;
    $type: "org.example.layer.grant";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    copy?: ("live" | "cached" | "delivered" | l.UnknownString) | undefined;
    items?: (l.UriString)[] | undefined;
    audience: l.DidString;
    access: "read" | "suggest" | "write" | l.UnknownString;
    expiresAt?: l.DatetimeString | undefined;
    createdAt: l.DatetimeString;
    collections?: (l.NsidString)[] | undefined;
    operations?: ("create" | "update" | "delete" | "share" | l.UnknownString)[] | undefined;
    fields?: (string)[] | undefined;
    $type: "org.example.layer.grant";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    copy?: ("live" | "cached" | "delivered" | l.UnknownString) | undefined;
    items?: (l.UriString)[] | undefined;
    audience: l.DidString;
    access: "read" | "suggest" | "write" | l.UnknownString;
    expiresAt?: l.DatetimeString | undefined;
    createdAt: l.DatetimeString;
    collections?: (l.NsidString)[] | undefined;
    operations?: ("create" | "update" | "delete" | "share" | l.UnknownString)[] | undefined;
    fields?: (string)[] | undefined;
    $type: "org.example.layer.grant";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    copy?: ("live" | "cached" | "delivered" | l.UnknownString) | undefined;
    items?: (l.UriString)[] | undefined;
    audience: l.DidString;
    access: "read" | "suggest" | "write" | l.UnknownString;
    expiresAt?: l.DatetimeString | undefined;
    createdAt: l.DatetimeString;
    collections?: (l.NsidString)[] | undefined;
    operations?: ("create" | "update" | "delete" | "share" | l.UnknownString)[] | undefined;
    fields?: (string)[] | undefined;
    $type: "org.example.layer.grant";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    copy?: ("live" | "cached" | "delivered" | l.UnknownString) | undefined;
    items?: (l.UriString)[] | undefined;
    audience: l.DidString;
    access: "read" | "suggest" | "write" | l.UnknownString;
    expiresAt?: l.DatetimeString | undefined;
    createdAt: l.DatetimeString;
    collections?: (l.NsidString)[] | undefined;
    operations?: ("create" | "update" | "delete" | "share" | l.UnknownString)[] | undefined;
    fields?: (string)[] | undefined;
    $type: "org.example.layer.grant";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    copy?: ("live" | "cached" | "delivered" | l.UnknownString) | undefined;
    items?: (l.UriString)[] | undefined;
    audience: l.DidString;
    access: "read" | "suggest" | "write" | l.UnknownString;
    expiresAt?: l.DatetimeString | undefined;
    createdAt: l.DatetimeString;
    collections?: (l.NsidString)[] | undefined;
    operations?: ("create" | "update" | "delete" | "share" | l.UnknownString)[] | undefined;
    fields?: (string)[] | undefined;
    $type: "org.example.layer.grant";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    copy?: ("live" | "cached" | "delivered" | l.UnknownString) | undefined;
    items?: (l.UriString)[] | undefined;
    audience: l.DidString;
    access: "read" | "suggest" | "write" | l.UnknownString;
    expiresAt?: l.DatetimeString | undefined;
    createdAt: l.DatetimeString;
    collections?: (l.NsidString)[] | undefined;
    operations?: ("create" | "update" | "delete" | "share" | l.UnknownString)[] | undefined;
    fields?: (string)[] | undefined;
    $type: "org.example.layer.grant";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    copy?: ("live" | "cached" | "delivered" | l.UnknownString) | undefined;
    items?: (l.UriString)[] | undefined;
    audience: l.DidString;
    access: "read" | "suggest" | "write" | l.UnknownString;
    expiresAt?: l.DatetimeString | undefined;
    createdAt: l.DatetimeString;
    collections?: (l.NsidString)[] | undefined;
    operations?: ("create" | "update" | "delete" | "share" | l.UnknownString)[] | undefined;
    fields?: (string)[] | undefined;
    $type: "org.example.layer.grant";
}>;
