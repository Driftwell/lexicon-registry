import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.listSenders";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly limit: l.OptionalSchema<l.WithDefaultSchema<l.IntegerSchema>>;
    readonly cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    senders: l.ArraySchema<l.RefSchema<l.Validator<Sender, Sender>>>;
    cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Lists the owner's decisions about senders, the newest decision first. It includes accounts that are accepted because the owner first sent or shared something with them. Owner-only: the caller is an app that the owner approved on /connect for inboxRead, with AT Protocol service authentication. */
declare const main: l.Query<"org.example.layer.listSenders", l.ParamsSchema<{
    readonly owner: l.StringSchema<{
        readonly format: "did";
    }>;
    readonly limit: l.OptionalSchema<l.WithDefaultSchema<l.IntegerSchema>>;
    readonly cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    senders: l.ArraySchema<l.RefSchema<l.Validator<Sender, Sender>>>;
    cursor: l.OptionalSchema<l.StringSchema<{
        readonly maxLength: 1024;
    }>>;
}>>, readonly ["Forbidden", "AccountUnavailable"]>;
export { main };
declare const $lxm = "org.example.layer.listSenders";
type $lxm = typeof $lxm;
export { $lxm };
/** The decision about one sender. */
type Sender = {
    $type?: "org.example.layer.listSenders#sender";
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
export type { Sender };
/** The decision about one sender. */
declare const sender: l.TypedObjectSchema<"org.example.layer.listSenders#sender", l.Validator<Sender, Sender>>;
export { sender };
