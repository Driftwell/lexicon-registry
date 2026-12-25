import { l } from "@atproto/lex";
import * as RepoStrongRef from "../../../com/atproto/repo/strongRef.defs.js";
declare const $nsid = "org.example.content.origin";
type $nsid = typeof $nsid;
export { $nsid };
/** How one exact version of a public record was made. It is the author's claim, not proof. Apps MUST NOT show untagged content as human-made. Apps MUST treat an unknown value of 'origin' as not stated. */
type Main = {
    $type: "org.example.content.origin";
    /**
     * The exact version of the record that is tagged.
     */
    "subject": RepoStrongRef.Main;
    /**
     * 'human': no generative AI produced the content. 'ai-assisted': a person wrote it with help from generative AI. 'ai-generated': generative AI produced most of it.
     */
    "origin": "human" | "ai-assisted" | "ai-generated" | l.UnknownString;
    /**
     * For an automated account: the person or organization responsible for it.
     */
    "responsible"?: l.DidString;
    "createdAt": l.DatetimeString;
};
export type { Main };
/** How one exact version of a public record was made. It is the author's claim, not proof. Apps MUST NOT show untagged content as human-made. Apps MUST treat an unknown value of 'origin' as not stated. */
declare const main: l.RecordSchema<"tid", "org.example.content.origin", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.content.origin";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.content.origin", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        origin: "human" | "ai-assisted" | "ai-generated" | l.UnknownString;
        subject: RepoStrongRef.Main;
        responsible?: l.DidString | undefined;
        createdAt: l.DatetimeString;
        $type: "org.example.content.origin";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        origin: "human" | "ai-assisted" | "ai-generated" | l.UnknownString;
        subject: RepoStrongRef.Main;
        responsible?: l.DidString | undefined;
        createdAt: l.DatetimeString;
        $type: "org.example.content.origin";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    origin: "human" | "ai-assisted" | "ai-generated" | l.UnknownString;
    subject: RepoStrongRef.Main;
    responsible?: l.DidString | undefined;
    createdAt: l.DatetimeString;
    $type: "org.example.content.origin";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    origin: "human" | "ai-assisted" | "ai-generated" | l.UnknownString;
    subject: RepoStrongRef.Main;
    responsible?: l.DidString | undefined;
    createdAt: l.DatetimeString;
    $type: "org.example.content.origin";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    origin: "human" | "ai-assisted" | "ai-generated" | l.UnknownString;
    subject: RepoStrongRef.Main;
    responsible?: l.DidString | undefined;
    createdAt: l.DatetimeString;
    $type: "org.example.content.origin";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    origin: "human" | "ai-assisted" | "ai-generated" | l.UnknownString;
    subject: RepoStrongRef.Main;
    responsible?: l.DidString | undefined;
    createdAt: l.DatetimeString;
    $type: "org.example.content.origin";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    origin: "human" | "ai-assisted" | "ai-generated" | l.UnknownString;
    subject: RepoStrongRef.Main;
    responsible?: l.DidString | undefined;
    createdAt: l.DatetimeString;
    $type: "org.example.content.origin";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    origin: "human" | "ai-assisted" | "ai-generated" | l.UnknownString;
    subject: RepoStrongRef.Main;
    responsible?: l.DidString | undefined;
    createdAt: l.DatetimeString;
    $type: "org.example.content.origin";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    origin: "human" | "ai-assisted" | "ai-generated" | l.UnknownString;
    subject: RepoStrongRef.Main;
    responsible?: l.DidString | undefined;
    createdAt: l.DatetimeString;
    $type: "org.example.content.origin";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    origin: "human" | "ai-assisted" | "ai-generated" | l.UnknownString;
    subject: RepoStrongRef.Main;
    responsible?: l.DidString | undefined;
    createdAt: l.DatetimeString;
    $type: "org.example.content.origin";
}>;
