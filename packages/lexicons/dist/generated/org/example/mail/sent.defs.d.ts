import { l } from "@atproto/lex";
declare const $nsid = "org.example.mail.sent";
type $nsid = typeof $nsid;
export { $nsid };
/** The send record of one message, written before the message exists. It names Bcc recipients. A private item that is never shared: a layer refuses a request to share one. */
type Main = {
    $type: "org.example.mail.sent";
    /**
     * CID of the message, computed before sending.
     */
    "messageCid": l.CidString;
    /**
     * The 'entity://' address of the message, added after the layer has created it.
     */
    "messageUri"?: l.UriString;
    /**
     * requestId of the request that creates the message.
     */
    "requestId": string;
    /**
     * Every recipient, To, Cc and Bcc.
     */
    "recipients": (Recipient)[];
    "createdAt": l.DatetimeString;
    "updatedAt": l.DatetimeString;
};
export type { Main };
/** The send record of one message, written before the message exists. It names Bcc recipients. A private item that is never shared: a layer refuses a request to share one. */
declare const main: l.RecordSchema<"tid", "org.example.mail.sent", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.mail.sent";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.mail.sent", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        requestId: string;
        messageCid: l.CidString;
        messageUri?: l.UriString | undefined;
        recipients: (Recipient)[];
        createdAt: l.DatetimeString;
        updatedAt: l.DatetimeString;
        $type: "org.example.mail.sent";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        requestId: string;
        messageCid: l.CidString;
        messageUri?: l.UriString | undefined;
        recipients: (Recipient)[];
        createdAt: l.DatetimeString;
        updatedAt: l.DatetimeString;
        $type: "org.example.mail.sent";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    requestId: string;
    messageCid: l.CidString;
    messageUri?: l.UriString | undefined;
    recipients: (Recipient)[];
    createdAt: l.DatetimeString;
    updatedAt: l.DatetimeString;
    $type: "org.example.mail.sent";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    requestId: string;
    messageCid: l.CidString;
    messageUri?: l.UriString | undefined;
    recipients: (Recipient)[];
    createdAt: l.DatetimeString;
    updatedAt: l.DatetimeString;
    $type: "org.example.mail.sent";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    requestId: string;
    messageCid: l.CidString;
    messageUri?: l.UriString | undefined;
    recipients: (Recipient)[];
    createdAt: l.DatetimeString;
    updatedAt: l.DatetimeString;
    $type: "org.example.mail.sent";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    requestId: string;
    messageCid: l.CidString;
    messageUri?: l.UriString | undefined;
    recipients: (Recipient)[];
    createdAt: l.DatetimeString;
    updatedAt: l.DatetimeString;
    $type: "org.example.mail.sent";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    requestId: string;
    messageCid: l.CidString;
    messageUri?: l.UriString | undefined;
    recipients: (Recipient)[];
    createdAt: l.DatetimeString;
    updatedAt: l.DatetimeString;
    $type: "org.example.mail.sent";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    requestId: string;
    messageCid: l.CidString;
    messageUri?: l.UriString | undefined;
    recipients: (Recipient)[];
    createdAt: l.DatetimeString;
    updatedAt: l.DatetimeString;
    $type: "org.example.mail.sent";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    requestId: string;
    messageCid: l.CidString;
    messageUri?: l.UriString | undefined;
    recipients: (Recipient)[];
    createdAt: l.DatetimeString;
    updatedAt: l.DatetimeString;
    $type: "org.example.mail.sent";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    requestId: string;
    messageCid: l.CidString;
    messageUri?: l.UriString | undefined;
    recipients: (Recipient)[];
    createdAt: l.DatetimeString;
    updatedAt: l.DatetimeString;
    $type: "org.example.mail.sent";
}>;
type Recipient = {
    $type?: "org.example.mail.sent#recipient";
    /**
     * The recipient.
     */
    "did": l.DidString;
    "role": "to" | "cc" | "bcc" | l.UnknownString;
    /**
     * requestId of the request that shares the message with them.
     */
    "requestId": string;
    "state": "sending" | "waiting" | "sent" | "refused" | "failed" | l.UnknownString;
};
export type { Recipient };
declare const recipient: l.TypedObjectSchema<"org.example.mail.sent#recipient", l.Validator<Recipient, Recipient>>;
export { recipient };
