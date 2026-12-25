import { l } from "@atproto/lex";
declare const $nsid = "org.example.vouch.person";
type $nsid = typeof $nsid;
export { $nsid };
/** One account's public statement that another account belongs to a real person they know. It is in the account of the voucher. A vouch lasts at most one year: 'expiresAt' is at latest the same date and time, in UTC, in the year after 'createdAt', and 29 February becomes 28 February. The schema cannot say this. Readers MUST ignore a vouch that lasts longer, has expired (at 'expiresAt' or later), has a 'createdAt' more than 5 minutes in the future, is about its own author, or has no vouch.accept record in the account of 'subject' that names the URI and CID of this version. It does not prove that the person has only one account. */
type Main = {
    $type: "org.example.vouch.person";
    /**
     * The account that is vouched for.
     */
    "subject": l.DidString;
    /**
     * How the voucher knows that the person is real.
     */
    "basis": "in-person" | "video-call" | "known-personally" | l.UnknownString;
    "createdAt": l.DatetimeString;
    /**
     * At most one year after 'createdAt'. A renewal is a new vouch with a new acceptance.
     */
    "expiresAt": l.DatetimeString;
};
export type { Main };
/** One account's public statement that another account belongs to a real person they know. It is in the account of the voucher. A vouch lasts at most one year: 'expiresAt' is at latest the same date and time, in UTC, in the year after 'createdAt', and 29 February becomes 28 February. The schema cannot say this. Readers MUST ignore a vouch that lasts longer, has expired (at 'expiresAt' or later), has a 'createdAt' more than 5 minutes in the future, is about its own author, or has no vouch.accept record in the account of 'subject' that names the URI and CID of this version. It does not prove that the person has only one account. */
declare const main: l.RecordSchema<"tid", "org.example.vouch.person", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.vouch.person";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.vouch.person", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        subject: l.DidString;
        createdAt: l.DatetimeString;
        basis: "in-person" | "video-call" | "known-personally" | l.UnknownString;
        expiresAt: l.DatetimeString;
        $type: "org.example.vouch.person";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        subject: l.DidString;
        createdAt: l.DatetimeString;
        basis: "in-person" | "video-call" | "known-personally" | l.UnknownString;
        expiresAt: l.DatetimeString;
        $type: "org.example.vouch.person";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    subject: l.DidString;
    createdAt: l.DatetimeString;
    basis: "in-person" | "video-call" | "known-personally" | l.UnknownString;
    expiresAt: l.DatetimeString;
    $type: "org.example.vouch.person";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    subject: l.DidString;
    createdAt: l.DatetimeString;
    basis: "in-person" | "video-call" | "known-personally" | l.UnknownString;
    expiresAt: l.DatetimeString;
    $type: "org.example.vouch.person";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    subject: l.DidString;
    createdAt: l.DatetimeString;
    basis: "in-person" | "video-call" | "known-personally" | l.UnknownString;
    expiresAt: l.DatetimeString;
    $type: "org.example.vouch.person";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    subject: l.DidString;
    createdAt: l.DatetimeString;
    basis: "in-person" | "video-call" | "known-personally" | l.UnknownString;
    expiresAt: l.DatetimeString;
    $type: "org.example.vouch.person";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    subject: l.DidString;
    createdAt: l.DatetimeString;
    basis: "in-person" | "video-call" | "known-personally" | l.UnknownString;
    expiresAt: l.DatetimeString;
    $type: "org.example.vouch.person";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    subject: l.DidString;
    createdAt: l.DatetimeString;
    basis: "in-person" | "video-call" | "known-personally" | l.UnknownString;
    expiresAt: l.DatetimeString;
    $type: "org.example.vouch.person";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    subject: l.DidString;
    createdAt: l.DatetimeString;
    basis: "in-person" | "video-call" | "known-personally" | l.UnknownString;
    expiresAt: l.DatetimeString;
    $type: "org.example.vouch.person";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    subject: l.DidString;
    createdAt: l.DatetimeString;
    basis: "in-person" | "video-call" | "known-personally" | l.UnknownString;
    expiresAt: l.DatetimeString;
    $type: "org.example.vouch.person";
}>;
