import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.senderRule";
type $nsid = typeof $nsid;
export { $nsid };
/** Private item of a layer: the rule that lets in people vouched for by a trusted contact. Without this record the rule is off. */
type Main = {
    $type: "org.example.layer.senderRule";
    /**
     * Whether vouched senders go to the inbox.
     */
    "enabled": boolean;
    /**
     * When the rule was last set.
     */
    "updatedAt": l.DatetimeString;
};
export type { Main };
/** Private item of a layer: the rule that lets in people vouched for by a trusted contact. Without this record the rule is off. */
declare const main: l.RecordSchema<"literal:self", "org.example.layer.senderRule", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.layer.senderRule";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.layer.senderRule", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        updatedAt: l.DatetimeString;
        enabled: boolean;
        $type: "org.example.layer.senderRule";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        updatedAt: l.DatetimeString;
        enabled: boolean;
        $type: "org.example.layer.senderRule";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    updatedAt: l.DatetimeString;
    enabled: boolean;
    $type: "org.example.layer.senderRule";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    updatedAt: l.DatetimeString;
    enabled: boolean;
    $type: "org.example.layer.senderRule";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    updatedAt: l.DatetimeString;
    enabled: boolean;
    $type: "org.example.layer.senderRule";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    updatedAt: l.DatetimeString;
    enabled: boolean;
    $type: "org.example.layer.senderRule";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    updatedAt: l.DatetimeString;
    enabled: boolean;
    $type: "org.example.layer.senderRule";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    updatedAt: l.DatetimeString;
    enabled: boolean;
    $type: "org.example.layer.senderRule";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    updatedAt: l.DatetimeString;
    enabled: boolean;
    $type: "org.example.layer.senderRule";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    updatedAt: l.DatetimeString;
    enabled: boolean;
    $type: "org.example.layer.senderRule";
}>;
