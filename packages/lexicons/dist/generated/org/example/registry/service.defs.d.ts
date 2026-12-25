import { l } from "@atproto/lex";
declare const $nsid = "org.example.registry.service";
type $nsid = typeof $nsid;
export { $nsid };
/** Lists a service of the account that holds the record. It is only the operator's claim: apps MUST check one proof that the operator controls the website before they show it, and a listing is not a review. The types package has the rule function checkServiceRecord, because the schema cannot say all rules. */
type Main = {
    $type: "org.example.registry.service";
    /**
     * Address of a community.lexicon.app.profile or community.lexicon.app.entry record in the same account, with the account's DID. It holds the name, description, links and status. No CID, so it can be edited without a new service record.
     */
    "app": l.AtUriString;
    /**
     * What the service is. Readers MUST accept values that they do not know. A service of two kinds has two records.
     */
    "kind": "blog" | "vouch" | "mail" | "layer" | l.UnknownString;
    /**
     * The website of the service. It MUST be an 'https:' URL.
     */
    "url": l.UriString;
    /**
     * Present if and only if the kind is 'layer': the DID of the layer server, '#' and a service ID, such as 'did:web:layer.example#entity_layer', as in the layer declaration.
     */
    "service"?: string;
    "createdAt": l.DatetimeString;
};
export type { Main };
/** Lists a service of the account that holds the record. It is only the operator's claim: apps MUST check one proof that the operator controls the website before they show it, and a listing is not a review. The types package has the rule function checkServiceRecord, because the schema cannot say all rules. */
declare const main: l.RecordSchema<"tid", "org.example.registry.service", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.registry.service";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.registry.service", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        url: l.UriString;
        service?: string | undefined;
        createdAt: l.DatetimeString;
        app: l.AtUriString;
        kind: "blog" | "vouch" | "mail" | "layer" | l.UnknownString;
        $type: "org.example.registry.service";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        url: l.UriString;
        service?: string | undefined;
        createdAt: l.DatetimeString;
        app: l.AtUriString;
        kind: "blog" | "vouch" | "mail" | "layer" | l.UnknownString;
        $type: "org.example.registry.service";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    url: l.UriString;
    service?: string | undefined;
    createdAt: l.DatetimeString;
    app: l.AtUriString;
    kind: "blog" | "vouch" | "mail" | "layer" | l.UnknownString;
    $type: "org.example.registry.service";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    url: l.UriString;
    service?: string | undefined;
    createdAt: l.DatetimeString;
    app: l.AtUriString;
    kind: "blog" | "vouch" | "mail" | "layer" | l.UnknownString;
    $type: "org.example.registry.service";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    url: l.UriString;
    service?: string | undefined;
    createdAt: l.DatetimeString;
    app: l.AtUriString;
    kind: "blog" | "vouch" | "mail" | "layer" | l.UnknownString;
    $type: "org.example.registry.service";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    url: l.UriString;
    service?: string | undefined;
    createdAt: l.DatetimeString;
    app: l.AtUriString;
    kind: "blog" | "vouch" | "mail" | "layer" | l.UnknownString;
    $type: "org.example.registry.service";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    url: l.UriString;
    service?: string | undefined;
    createdAt: l.DatetimeString;
    app: l.AtUriString;
    kind: "blog" | "vouch" | "mail" | "layer" | l.UnknownString;
    $type: "org.example.registry.service";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    url: l.UriString;
    service?: string | undefined;
    createdAt: l.DatetimeString;
    app: l.AtUriString;
    kind: "blog" | "vouch" | "mail" | "layer" | l.UnknownString;
    $type: "org.example.registry.service";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    url: l.UriString;
    service?: string | undefined;
    createdAt: l.DatetimeString;
    app: l.AtUriString;
    kind: "blog" | "vouch" | "mail" | "layer" | l.UnknownString;
    $type: "org.example.registry.service";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    url: l.UriString;
    service?: string | undefined;
    createdAt: l.DatetimeString;
    app: l.AtUriString;
    kind: "blog" | "vouch" | "mail" | "layer" | l.UnknownString;
    $type: "org.example.registry.service";
}>;
