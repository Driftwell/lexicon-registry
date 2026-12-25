import { l } from "@atproto/lex";
import * as LayerDefs from "./layer/defs.defs.js";
declare const $nsid = "org.example.message";
type $nsid = typeof $nsid;
export { $nsid };
/** A message. A private item. Every recipient gets the same record, so it MUST NOT have a Bcc field or anything that hints at one, such as a recipient count. A sent message is final: a correction is a new message. It has no attachments. Check it with the rule function checkMessage of the types package. */
type Main = {
    $type: "org.example.message";
    /**
     * DIDs of the recipients, never handles. Empty if there are none. With cc, at most 50.
     */
    "to": (l.DidString)[];
    /**
     * DIDs of the recipients of a copy.
     */
    "cc"?: (l.DidString)[];
    "subject"?: string;
    /**
     * Plain text.
     */
    "text": string;
    "reply"?: Reply;
    /**
     * Set by the sender. A claim, not proof of time.
     */
    "createdAt": l.DatetimeString;
};
export type { Main };
/** A message. A private item. Every recipient gets the same record, so it MUST NOT have a Bcc field or anything that hints at one, such as a recipient count. A sent message is final: a correction is a new message. It has no attachments. Check it with the rule function checkMessage of the types package. */
declare const main: l.RecordSchema<"tid", "org.example.message", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.message";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.message", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        text: string;
        to: (l.DidString)[];
        cc?: (l.DidString)[] | undefined;
        createdAt: l.DatetimeString;
        subject?: string | undefined;
        reply?: Reply | undefined;
        $type: "org.example.message";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        text: string;
        to: (l.DidString)[];
        cc?: (l.DidString)[] | undefined;
        createdAt: l.DatetimeString;
        subject?: string | undefined;
        reply?: Reply | undefined;
        $type: "org.example.message";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    text: string;
    to: (l.DidString)[];
    cc?: (l.DidString)[] | undefined;
    createdAt: l.DatetimeString;
    subject?: string | undefined;
    reply?: Reply | undefined;
    $type: "org.example.message";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    text: string;
    to: (l.DidString)[];
    cc?: (l.DidString)[] | undefined;
    createdAt: l.DatetimeString;
    subject?: string | undefined;
    reply?: Reply | undefined;
    $type: "org.example.message";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    text: string;
    to: (l.DidString)[];
    cc?: (l.DidString)[] | undefined;
    createdAt: l.DatetimeString;
    subject?: string | undefined;
    reply?: Reply | undefined;
    $type: "org.example.message";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    text: string;
    to: (l.DidString)[];
    cc?: (l.DidString)[] | undefined;
    createdAt: l.DatetimeString;
    subject?: string | undefined;
    reply?: Reply | undefined;
    $type: "org.example.message";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    text: string;
    to: (l.DidString)[];
    cc?: (l.DidString)[] | undefined;
    createdAt: l.DatetimeString;
    subject?: string | undefined;
    reply?: Reply | undefined;
    $type: "org.example.message";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    text: string;
    to: (l.DidString)[];
    cc?: (l.DidString)[] | undefined;
    createdAt: l.DatetimeString;
    subject?: string | undefined;
    reply?: Reply | undefined;
    $type: "org.example.message";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    text: string;
    to: (l.DidString)[];
    cc?: (l.DidString)[] | undefined;
    createdAt: l.DatetimeString;
    subject?: string | undefined;
    reply?: Reply | undefined;
    $type: "org.example.message";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    text: string;
    to: (l.DidString)[];
    cc?: (l.DidString)[] | undefined;
    createdAt: l.DatetimeString;
    subject?: string | undefined;
    reply?: Reply | undefined;
    $type: "org.example.message";
}>;
/** The message that this one replies to and the first of the thread, each with an 'entity://' address. */
type Reply = {
    $type?: "org.example.message#reply";
    "root": LayerDefs.ItemRef;
    "parent": LayerDefs.ItemRef;
};
export type { Reply };
/** The message that this one replies to and the first of the thread, each with an 'entity://' address. */
declare const reply: l.TypedObjectSchema<"org.example.message#reply", l.Validator<Reply, Reply>>;
export { reply };
