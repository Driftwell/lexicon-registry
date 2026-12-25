import { l } from "@atproto/lex";
import * as RepoStrongRef from "../../../com/atproto/repo/strongRef.defs.js";
declare const $nsid = "org.example.vouch.accept";
type $nsid = typeof $nsid;
export { $nsid };
/** The acceptance of a vouch, in the account of the person vouched for. It names one version of the vouch, by URI and CID, so a vouch that was edited does not count until it is accepted again. A vouch counts only with an acceptance in the account of its 'subject'. An accepted vouch publicly links the two accounts. Deleting this record ends the vouch. */
type Main = {
    $type: "org.example.vouch.accept";
    /**
     * The accepted version of the vouch.person record.
     */
    "vouch": RepoStrongRef.Main;
    "createdAt": l.DatetimeString;
};
export type { Main };
/** The acceptance of a vouch, in the account of the person vouched for. It names one version of the vouch, by URI and CID, so a vouch that was edited does not count until it is accepted again. A vouch counts only with an acceptance in the account of its 'subject'. An accepted vouch publicly links the two accounts. Deleting this record ends the vouch. */
declare const main: l.RecordSchema<"tid", "org.example.vouch.accept", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.vouch.accept";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.vouch.accept", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        createdAt: l.DatetimeString;
        vouch: RepoStrongRef.Main;
        $type: "org.example.vouch.accept";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        createdAt: l.DatetimeString;
        vouch: RepoStrongRef.Main;
        $type: "org.example.vouch.accept";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    createdAt: l.DatetimeString;
    vouch: RepoStrongRef.Main;
    $type: "org.example.vouch.accept";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    createdAt: l.DatetimeString;
    vouch: RepoStrongRef.Main;
    $type: "org.example.vouch.accept";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    createdAt: l.DatetimeString;
    vouch: RepoStrongRef.Main;
    $type: "org.example.vouch.accept";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    createdAt: l.DatetimeString;
    vouch: RepoStrongRef.Main;
    $type: "org.example.vouch.accept";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    createdAt: l.DatetimeString;
    vouch: RepoStrongRef.Main;
    $type: "org.example.vouch.accept";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    createdAt: l.DatetimeString;
    vouch: RepoStrongRef.Main;
    $type: "org.example.vouch.accept";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    createdAt: l.DatetimeString;
    vouch: RepoStrongRef.Main;
    $type: "org.example.vouch.accept";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    createdAt: l.DatetimeString;
    vouch: RepoStrongRef.Main;
    $type: "org.example.vouch.accept";
}>;
