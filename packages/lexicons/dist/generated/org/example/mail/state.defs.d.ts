import { l } from "@atproto/lex";
import * as LayerDefs from "../layer/defs.defs.js";
declare const $nsid = "org.example.mail.state";
type $nsid = typeof $nsid;
export { $nsid };
/** Whether one received message was read and archived. A private item that is never shared: a layer refuses a request to share one. If two records name one message, the newest counts. */
type Main = {
    $type: "org.example.mail.state";
    "message": LayerDefs.ItemRef;
    "read": boolean;
    "archived": boolean;
    "updatedAt": l.DatetimeString;
};
export type { Main };
/** Whether one received message was read and archived. A private item that is never shared: a layer refuses a request to share one. If two records name one message, the newest counts. */
declare const main: l.RecordSchema<"tid", "org.example.mail.state", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.mail.state";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.mail.state", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        message: LayerDefs.ItemRef;
        read: boolean;
        updatedAt: l.DatetimeString;
        archived: boolean;
        $type: "org.example.mail.state";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        message: LayerDefs.ItemRef;
        read: boolean;
        updatedAt: l.DatetimeString;
        archived: boolean;
        $type: "org.example.mail.state";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    message: LayerDefs.ItemRef;
    read: boolean;
    updatedAt: l.DatetimeString;
    archived: boolean;
    $type: "org.example.mail.state";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    message: LayerDefs.ItemRef;
    read: boolean;
    updatedAt: l.DatetimeString;
    archived: boolean;
    $type: "org.example.mail.state";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    message: LayerDefs.ItemRef;
    read: boolean;
    updatedAt: l.DatetimeString;
    archived: boolean;
    $type: "org.example.mail.state";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    message: LayerDefs.ItemRef;
    read: boolean;
    updatedAt: l.DatetimeString;
    archived: boolean;
    $type: "org.example.mail.state";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    message: LayerDefs.ItemRef;
    read: boolean;
    updatedAt: l.DatetimeString;
    archived: boolean;
    $type: "org.example.mail.state";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    message: LayerDefs.ItemRef;
    read: boolean;
    updatedAt: l.DatetimeString;
    archived: boolean;
    $type: "org.example.mail.state";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    message: LayerDefs.ItemRef;
    read: boolean;
    updatedAt: l.DatetimeString;
    archived: boolean;
    $type: "org.example.mail.state";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    message: LayerDefs.ItemRef;
    read: boolean;
    updatedAt: l.DatetimeString;
    archived: boolean;
    $type: "org.example.mail.state";
}>;
