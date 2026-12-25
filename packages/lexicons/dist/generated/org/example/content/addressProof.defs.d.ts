import { l } from "@atproto/lex";
declare const $nsid = "org.example.content.addressProof";
type $nsid = typeof $nsid;
export { $nsid };
/** A service's signature that it gave a web address to an account's publication. It is the extra property 'addressProof' of site.standard.publication, with its '$type'. The signature covers the DAG-CBOR encoding of this object without 'sig', plus 'publication', the at:// URI of the record that holds it. Trust only the service's own list of keys. Limits: the person controls the record. If they delete it or the property, the name is no longer protected after a lost database. They can also put back an older 'active' proof of their own. So this records the person's wish; it cannot enforce a ban by the operator. */
type Main = {
    $type?: "org.example.content.addressProof";
    /**
     * Full 'https:' address of the blog: lowercase host, no trailing slash, query or fragment.
     */
    "address": l.UriString;
    /**
     * 'active': restore the address. 'removed': serve nothing, but keep the name reserved for this account. An unknown value is never served, but its name stays reserved.
     */
    "state": "active" | "removed" | l.UnknownString;
    /**
     * When the name was first given to this account. Never changes.
     */
    "issuedAt": l.DatetimeString;
    /**
     * When this proof was signed.
     */
    "signedAt": l.DatetimeString;
    "sig": Sig;
};
export type { Main };
/** A service's signature that it gave a web address to an account's publication. It is the extra property 'addressProof' of site.standard.publication, with its '$type'. The signature covers the DAG-CBOR encoding of this object without 'sig', plus 'publication', the at:// URI of the record that holds it. Trust only the service's own list of keys. Limits: the person controls the record. If they delete it or the property, the name is no longer protected after a lost database. They can also put back an older 'active' proof of their own. So this records the person's wish; it cannot enforce a ban by the operator. */
declare const main: l.TypedObjectSchema<"org.example.content.addressProof", l.Validator<Main, Main>>;
export { main };
declare const $type = "org.example.content.addressProof";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends Record<string, unknown>>(value: TValue) => value is l.MaybeTypedObject<"org.example.content.addressProof", TValue>;
export declare const $build: {
    (input: Omit<Main, "$type">): {
        $type: "org.example.content.addressProof";
        address: l.UriString;
        state: "active" | "removed" | l.UnknownString;
        issuedAt: l.DatetimeString;
        signedAt: l.DatetimeString;
        sig: Sig;
    };
    (input: Omit<Main, "$type">): {
        $type: "org.example.content.addressProof";
        address: l.UriString;
        state: "active" | "removed" | l.UnknownString;
        issuedAt: l.DatetimeString;
        signedAt: l.DatetimeString;
        sig: Sig;
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    $type?: "org.example.content.addressProof" | undefined;
    address: l.UriString;
    state: "active" | "removed" | l.UnknownString;
    issuedAt: l.DatetimeString;
    signedAt: l.DatetimeString;
    sig: Sig;
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    $type?: "org.example.content.addressProof" | undefined;
    address: l.UriString;
    state: "active" | "removed" | l.UnknownString;
    issuedAt: l.DatetimeString;
    signedAt: l.DatetimeString;
    sig: Sig;
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    $type?: "org.example.content.addressProof" | undefined;
    address: l.UriString;
    state: "active" | "removed" | l.UnknownString;
    issuedAt: l.DatetimeString;
    signedAt: l.DatetimeString;
    sig: Sig;
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    $type?: "org.example.content.addressProof" | undefined;
    address: l.UriString;
    state: "active" | "removed" | l.UnknownString;
    issuedAt: l.DatetimeString;
    signedAt: l.DatetimeString;
    sig: Sig;
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    $type?: "org.example.content.addressProof" | undefined;
    address: l.UriString;
    state: "active" | "removed" | l.UnknownString;
    issuedAt: l.DatetimeString;
    signedAt: l.DatetimeString;
    sig: Sig;
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    $type?: "org.example.content.addressProof" | undefined;
    address: l.UriString;
    state: "active" | "removed" | l.UnknownString;
    issuedAt: l.DatetimeString;
    signedAt: l.DatetimeString;
    sig: Sig;
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    $type?: "org.example.content.addressProof" | undefined;
    address: l.UriString;
    state: "active" | "removed" | l.UnknownString;
    issuedAt: l.DatetimeString;
    signedAt: l.DatetimeString;
    sig: Sig;
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    $type?: "org.example.content.addressProof" | undefined;
    address: l.UriString;
    state: "active" | "removed" | l.UnknownString;
    issuedAt: l.DatetimeString;
    signedAt: l.DatetimeString;
    sig: Sig;
}>;
type Sig = {
    $type?: "org.example.content.addressProof#sig";
    /**
     * The did:key of the service.
     */
    "key": l.DidString;
    /**
     * The signature, base64url without padding.
     */
    "value": string;
};
export type { Sig };
declare const sig: l.TypedObjectSchema<"org.example.content.addressProof#sig", l.Validator<Sig, Sig>>;
export { sig };
