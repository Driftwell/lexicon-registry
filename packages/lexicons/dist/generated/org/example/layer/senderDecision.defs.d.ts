import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.senderDecision";
type $nsid = typeof $nsid;
export { $nsid };
/** Private item of a layer: the owner's decision about one sender. There is at most one record for each DID. The layer also writes 'accepted' when the owner first sends or shares an item with an account that has no decision. */
type Main = {
    $type: "org.example.layer.senderDecision";
    /**
     * The sender.
     */
    "did": l.DidString;
    /**
     * The decision.
     */
    "decision": "accepted" | "declined" | "blocked" | l.UnknownString;
    /**
     * When it was decided.
     */
    "decidedAt": l.DatetimeString;
};
export type { Main };
/** Private item of a layer: the owner's decision about one sender. There is at most one record for each DID. The layer also writes 'accepted' when the owner first sends or shares an item with an account that has no decision. */
declare const main: l.RecordSchema<"tid", "org.example.layer.senderDecision", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.layer.senderDecision";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.layer.senderDecision", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        did: l.DidString;
        decision: "accepted" | "declined" | "blocked" | l.UnknownString;
        decidedAt: l.DatetimeString;
        $type: "org.example.layer.senderDecision";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        did: l.DidString;
        decision: "accepted" | "declined" | "blocked" | l.UnknownString;
        decidedAt: l.DatetimeString;
        $type: "org.example.layer.senderDecision";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    did: l.DidString;
    decision: "accepted" | "declined" | "blocked" | l.UnknownString;
    decidedAt: l.DatetimeString;
    $type: "org.example.layer.senderDecision";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    did: l.DidString;
    decision: "accepted" | "declined" | "blocked" | l.UnknownString;
    decidedAt: l.DatetimeString;
    $type: "org.example.layer.senderDecision";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    did: l.DidString;
    decision: "accepted" | "declined" | "blocked" | l.UnknownString;
    decidedAt: l.DatetimeString;
    $type: "org.example.layer.senderDecision";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    did: l.DidString;
    decision: "accepted" | "declined" | "blocked" | l.UnknownString;
    decidedAt: l.DatetimeString;
    $type: "org.example.layer.senderDecision";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    did: l.DidString;
    decision: "accepted" | "declined" | "blocked" | l.UnknownString;
    decidedAt: l.DatetimeString;
    $type: "org.example.layer.senderDecision";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    did: l.DidString;
    decision: "accepted" | "declined" | "blocked" | l.UnknownString;
    decidedAt: l.DatetimeString;
    $type: "org.example.layer.senderDecision";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    did: l.DidString;
    decision: "accepted" | "declined" | "blocked" | l.UnknownString;
    decidedAt: l.DatetimeString;
    $type: "org.example.layer.senderDecision";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    did: l.DidString;
    decision: "accepted" | "declined" | "blocked" | l.UnknownString;
    decidedAt: l.DatetimeString;
    $type: "org.example.layer.senderDecision";
}>;
