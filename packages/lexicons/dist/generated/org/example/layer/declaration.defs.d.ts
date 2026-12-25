import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.declaration";
type $nsid = typeof $nsid;
export { $nsid };
/** Names the layer server of an account and every layer key the account has had. It is public, and the owner's repository signature proves it. Without 'service', the account has no layer now: callers send no calls or notices and use no server that they remember, but still check old copies with the keys. Read it with the rule function readDeclaration of the types package: a 'service' that is present but not valid is an error, not 'no layer'. */
type Main = {
    $type: "org.example.layer.declaration";
    /**
     * The DID of the layer server, '#' and a service ID, such as 'did:web:layer.example#entity_layer'. A server that lets the owner leave removes it, only if it still names that server, and with swapRecord.
     */
    "service"?: string;
    /**
     * The layer keys, old ones included. Never remove a key.
     */
    "keys": (Key)[];
    "createdAt": l.DatetimeString;
    /**
     * When the declaration was last written. Writing a new value makes a late write with swapRecord by another server fail.
     */
    "updatedAt"?: l.DatetimeString;
};
export type { Main };
/** Names the layer server of an account and every layer key the account has had. It is public, and the owner's repository signature proves it. Without 'service', the account has no layer now: callers send no calls or notices and use no server that they remember, but still check old copies with the keys. Read it with the rule function readDeclaration of the types package: a 'service' that is present but not valid is an error, not 'no layer'. */
declare const main: l.RecordSchema<"literal:self", "org.example.layer.declaration", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.layer.declaration";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.layer.declaration", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        keys: (Key)[];
        service?: string | undefined;
        createdAt: l.DatetimeString;
        updatedAt?: l.DatetimeString | undefined;
        $type: "org.example.layer.declaration";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        keys: (Key)[];
        service?: string | undefined;
        createdAt: l.DatetimeString;
        updatedAt?: l.DatetimeString | undefined;
        $type: "org.example.layer.declaration";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    keys: (Key)[];
    service?: string | undefined;
    createdAt: l.DatetimeString;
    updatedAt?: l.DatetimeString | undefined;
    $type: "org.example.layer.declaration";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    keys: (Key)[];
    service?: string | undefined;
    createdAt: l.DatetimeString;
    updatedAt?: l.DatetimeString | undefined;
    $type: "org.example.layer.declaration";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    keys: (Key)[];
    service?: string | undefined;
    createdAt: l.DatetimeString;
    updatedAt?: l.DatetimeString | undefined;
    $type: "org.example.layer.declaration";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    keys: (Key)[];
    service?: string | undefined;
    createdAt: l.DatetimeString;
    updatedAt?: l.DatetimeString | undefined;
    $type: "org.example.layer.declaration";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    keys: (Key)[];
    service?: string | undefined;
    createdAt: l.DatetimeString;
    updatedAt?: l.DatetimeString | undefined;
    $type: "org.example.layer.declaration";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    keys: (Key)[];
    service?: string | undefined;
    createdAt: l.DatetimeString;
    updatedAt?: l.DatetimeString | undefined;
    $type: "org.example.layer.declaration";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    keys: (Key)[];
    service?: string | undefined;
    createdAt: l.DatetimeString;
    updatedAt?: l.DatetimeString | undefined;
    $type: "org.example.layer.declaration";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    keys: (Key)[];
    service?: string | undefined;
    createdAt: l.DatetimeString;
    updatedAt?: l.DatetimeString | undefined;
    $type: "org.example.layer.declaration";
}>;
/** One layer key and the period in which it is valid. */
type Key = {
    $type?: "org.example.layer.declaration#key";
    /**
     * A did:key.
     */
    "key": l.DidString;
    /**
     * The first time at which the key is valid.
     */
    "validFrom": l.DatetimeString;
    /**
     * The time from which the key is no longer valid. Missing while the key is current.
     */
    "validUntil"?: l.DatetimeString;
};
export type { Key };
/** One layer key and the period in which it is valid. */
declare const key: l.TypedObjectSchema<"org.example.layer.declaration#key", l.Validator<Key, Key>>;
export { key };
