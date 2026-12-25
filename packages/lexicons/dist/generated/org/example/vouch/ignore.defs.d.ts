import { l } from "@atproto/lex";
declare const $nsid = "org.example.vouch.ignore";
type $nsid = typeof $nsid;
export { $nsid };
/** A voucher that the owner ignores: that voucher's vouches stop counting for the owner only, and public counts do not change. This is a private item: its address starts with 'entity://', not 'at://', and it MUST NOT be written to a public repository. Readers treat two entries for one person as one. */
type Main = {
    $type: "org.example.vouch.ignore";
    /**
     * The ignored voucher.
     */
    "subject": l.DidString;
    "createdAt": l.DatetimeString;
};
export type { Main };
/** A voucher that the owner ignores: that voucher's vouches stop counting for the owner only, and public counts do not change. This is a private item: its address starts with 'entity://', not 'at://', and it MUST NOT be written to a public repository. Readers treat two entries for one person as one. */
declare const main: l.RecordSchema<"tid", "org.example.vouch.ignore", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.vouch.ignore";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.vouch.ignore", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        subject: l.DidString;
        createdAt: l.DatetimeString;
        $type: "org.example.vouch.ignore";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        subject: l.DidString;
        createdAt: l.DatetimeString;
        $type: "org.example.vouch.ignore";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    subject: l.DidString;
    createdAt: l.DatetimeString;
    $type: "org.example.vouch.ignore";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    subject: l.DidString;
    createdAt: l.DatetimeString;
    $type: "org.example.vouch.ignore";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    subject: l.DidString;
    createdAt: l.DatetimeString;
    $type: "org.example.vouch.ignore";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    subject: l.DidString;
    createdAt: l.DatetimeString;
    $type: "org.example.vouch.ignore";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    subject: l.DidString;
    createdAt: l.DatetimeString;
    $type: "org.example.vouch.ignore";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    subject: l.DidString;
    createdAt: l.DatetimeString;
    $type: "org.example.vouch.ignore";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    subject: l.DidString;
    createdAt: l.DatetimeString;
    $type: "org.example.vouch.ignore";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    subject: l.DidString;
    createdAt: l.DatetimeString;
    $type: "org.example.vouch.ignore";
}>;
