import { l } from "@atproto/lex";
declare const $nsid = "org.example.vouch.getCounts";
type $nsid = typeof $nsid;
export { $nsid };
export declare const $params: l.ParamsSchema<{
    readonly accounts: l.ArraySchema<l.StringSchema<{
        readonly format: "did";
    }>>;
}>;
export type $Params = l.InferOutput<typeof $params>;
export declare const $output: l.Payload<"application/json", l.ObjectSchema<{
    counts: l.ArraySchema<l.RefSchema<l.Validator<AccountCount, AccountCount>>>;
}>>;
export type $Output<B = l.BinaryData> = l.InferPayload<typeof $output, B>;
export type $OutputBody<B = l.BinaryData> = l.InferPayloadBody<typeof $output, B>;
/** Gets the number of vouches that accounts have received. Public: needs no authentication. The number counts valid vouches (accepted, unexpired, at most one year long, not about their own author), one per voucher. It is the same for everyone and MUST NOT depend on anyone's ignore list. It does not prove that the account is a real person, because accounts can vouch for each other. Returns no names. */
declare const main: l.Query<"org.example.vouch.getCounts", l.ParamsSchema<{
    readonly accounts: l.ArraySchema<l.StringSchema<{
        readonly format: "did";
    }>>;
}>, l.Payload<"application/json", l.ObjectSchema<{
    counts: l.ArraySchema<l.RefSchema<l.Validator<AccountCount, AccountCount>>>;
}>>, readonly ["TemporarilyUnavailable"]>;
export { main };
declare const $lxm = "org.example.vouch.getCounts";
type $lxm = typeof $lxm;
export { $lxm };
type AccountCount = {
    $type?: "org.example.vouch.getCounts#accountCount";
    "account": l.DidString;
    /**
     * Vouchers with a valid vouch for the account.
     */
    "count": number;
};
export type { AccountCount };
declare const accountCount: l.TypedObjectSchema<"org.example.vouch.getCounts#accountCount", l.Validator<AccountCount, AccountCount>>;
export { accountCount };
