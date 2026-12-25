import { l } from "@atproto/lex";
import * as RepoStrongRef from "../../../com/atproto/repo/strongRef.defs.js";
declare const $nsid = "org.example.layer.publication";
type $nsid = typeof $nsid;
export { $nsid };
/** Private item of a layer that links a private draft to the record that was published from it. It holds no content of either. The schema accepts unknown fields, so a reader MUST use the rule function isPublication of the types package. */
type Main = {
    $type: "org.example.layer.publication";
    /**
     * 'entity://' address of the private draft.
     */
    "draft": l.UriString;
    /**
     * The published record.
     */
    "record": RepoStrongRef.Main;
    "createdAt": l.DatetimeString;
};
export type { Main };
/** Private item of a layer that links a private draft to the record that was published from it. It holds no content of either. The schema accepts unknown fields, so a reader MUST use the rule function isPublication of the types package. */
declare const main: l.RecordSchema<"tid", "org.example.layer.publication", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.layer.publication";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.layer.publication", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        record: RepoStrongRef.Main;
        createdAt: l.DatetimeString;
        draft: l.UriString;
        $type: "org.example.layer.publication";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        record: RepoStrongRef.Main;
        createdAt: l.DatetimeString;
        draft: l.UriString;
        $type: "org.example.layer.publication";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    record: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    draft: l.UriString;
    $type: "org.example.layer.publication";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    record: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    draft: l.UriString;
    $type: "org.example.layer.publication";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    record: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    draft: l.UriString;
    $type: "org.example.layer.publication";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    record: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    draft: l.UriString;
    $type: "org.example.layer.publication";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    record: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    draft: l.UriString;
    $type: "org.example.layer.publication";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    record: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    draft: l.UriString;
    $type: "org.example.layer.publication";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    record: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    draft: l.UriString;
    $type: "org.example.layer.publication";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    record: RepoStrongRef.Main;
    createdAt: l.DatetimeString;
    draft: l.UriString;
    $type: "org.example.layer.publication";
}>;
