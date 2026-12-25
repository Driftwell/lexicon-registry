import { l } from "@atproto/lex";
import * as LayerDefs from "./defs.defs.js";
declare const $nsid = "org.example.layer.change";
type $nsid = typeof $nsid;
export { $nsid };
/** Private history of a layer: one accepted change request. It shows who changed which fields and when, but not the values. It cannot rebuild an old version. For a very small item, someone who reads the history could confirm a guess of its content from its CID. It MUST NOT hold a patch, a record, a field value or the message of the request. The schema accepts unknown fields, so a reader MUST use the rule function isHistoryRecord of the types package. */
type Main = {
    $type: "org.example.layer.change";
    /**
     * Address of the item.
     */
    "item": l.UriString;
    /**
     * Who asked for the change.
     */
    "author": l.DidString;
    /**
     * What the request does.
     */
    "operation": "create" | "update" | "delete" | "share" | l.UnknownString;
    /**
     * The caller's ID of the request.
     */
    "requestId": string;
    /**
     * When the change was saved.
     */
    "createdAt": l.DatetimeString;
    /**
     * CID of the version before. Missing for create and share.
     */
    "baseCid"?: l.CidString;
    /**
     * CID of the new version. Missing for delete and share.
     */
    "resultCid"?: l.CidString;
    /**
     * Names of the top-level fields that changed, never their values.
     */
    "changedFields"?: (string)[];
    /**
     * For share: address of the grant that was made.
     */
    "grantUri"?: l.UriString;
    /**
     * For share: the proposed grant, exactly as it was sent.
     */
    "grant"?: LayerDefs.ProposedGrant;
    /**
     * The author's signature of the request, if there is one. Without it, the history is only the owner's word about who made the change.
     */
    "sig"?: LayerDefs.Signature;
};
export type { Main };
/** Private history of a layer: one accepted change request. It shows who changed which fields and when, but not the values. It cannot rebuild an old version. For a very small item, someone who reads the history could confirm a guess of its content from its CID. It MUST NOT hold a patch, a record, a field value or the message of the request. The schema accepts unknown fields, so a reader MUST use the rule function isHistoryRecord of the types package. */
declare const main: l.RecordSchema<"tid", "org.example.layer.change", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.layer.change";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.layer.change", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        item: l.UriString;
        sig?: LayerDefs.Signature | undefined;
        requestId: string;
        operation: "create" | "update" | "delete" | "share" | l.UnknownString;
        baseCid?: l.CidString | undefined;
        grant?: LayerDefs.ProposedGrant | undefined;
        resultCid?: l.CidString | undefined;
        author: l.DidString;
        createdAt: l.DatetimeString;
        changedFields?: (string)[] | undefined;
        grantUri?: l.UriString | undefined;
        $type: "org.example.layer.change";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        item: l.UriString;
        sig?: LayerDefs.Signature | undefined;
        requestId: string;
        operation: "create" | "update" | "delete" | "share" | l.UnknownString;
        baseCid?: l.CidString | undefined;
        grant?: LayerDefs.ProposedGrant | undefined;
        resultCid?: l.CidString | undefined;
        author: l.DidString;
        createdAt: l.DatetimeString;
        changedFields?: (string)[] | undefined;
        grantUri?: l.UriString | undefined;
        $type: "org.example.layer.change";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    item: l.UriString;
    sig?: LayerDefs.Signature | undefined;
    requestId: string;
    operation: "create" | "update" | "delete" | "share" | l.UnknownString;
    baseCid?: l.CidString | undefined;
    grant?: LayerDefs.ProposedGrant | undefined;
    resultCid?: l.CidString | undefined;
    author: l.DidString;
    createdAt: l.DatetimeString;
    changedFields?: (string)[] | undefined;
    grantUri?: l.UriString | undefined;
    $type: "org.example.layer.change";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    item: l.UriString;
    sig?: LayerDefs.Signature | undefined;
    requestId: string;
    operation: "create" | "update" | "delete" | "share" | l.UnknownString;
    baseCid?: l.CidString | undefined;
    grant?: LayerDefs.ProposedGrant | undefined;
    resultCid?: l.CidString | undefined;
    author: l.DidString;
    createdAt: l.DatetimeString;
    changedFields?: (string)[] | undefined;
    grantUri?: l.UriString | undefined;
    $type: "org.example.layer.change";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    item: l.UriString;
    sig?: LayerDefs.Signature | undefined;
    requestId: string;
    operation: "create" | "update" | "delete" | "share" | l.UnknownString;
    baseCid?: l.CidString | undefined;
    grant?: LayerDefs.ProposedGrant | undefined;
    resultCid?: l.CidString | undefined;
    author: l.DidString;
    createdAt: l.DatetimeString;
    changedFields?: (string)[] | undefined;
    grantUri?: l.UriString | undefined;
    $type: "org.example.layer.change";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    item: l.UriString;
    sig?: LayerDefs.Signature | undefined;
    requestId: string;
    operation: "create" | "update" | "delete" | "share" | l.UnknownString;
    baseCid?: l.CidString | undefined;
    grant?: LayerDefs.ProposedGrant | undefined;
    resultCid?: l.CidString | undefined;
    author: l.DidString;
    createdAt: l.DatetimeString;
    changedFields?: (string)[] | undefined;
    grantUri?: l.UriString | undefined;
    $type: "org.example.layer.change";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    item: l.UriString;
    sig?: LayerDefs.Signature | undefined;
    requestId: string;
    operation: "create" | "update" | "delete" | "share" | l.UnknownString;
    baseCid?: l.CidString | undefined;
    grant?: LayerDefs.ProposedGrant | undefined;
    resultCid?: l.CidString | undefined;
    author: l.DidString;
    createdAt: l.DatetimeString;
    changedFields?: (string)[] | undefined;
    grantUri?: l.UriString | undefined;
    $type: "org.example.layer.change";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    item: l.UriString;
    sig?: LayerDefs.Signature | undefined;
    requestId: string;
    operation: "create" | "update" | "delete" | "share" | l.UnknownString;
    baseCid?: l.CidString | undefined;
    grant?: LayerDefs.ProposedGrant | undefined;
    resultCid?: l.CidString | undefined;
    author: l.DidString;
    createdAt: l.DatetimeString;
    changedFields?: (string)[] | undefined;
    grantUri?: l.UriString | undefined;
    $type: "org.example.layer.change";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    item: l.UriString;
    sig?: LayerDefs.Signature | undefined;
    requestId: string;
    operation: "create" | "update" | "delete" | "share" | l.UnknownString;
    baseCid?: l.CidString | undefined;
    grant?: LayerDefs.ProposedGrant | undefined;
    resultCid?: l.CidString | undefined;
    author: l.DidString;
    createdAt: l.DatetimeString;
    changedFields?: (string)[] | undefined;
    grantUri?: l.UriString | undefined;
    $type: "org.example.layer.change";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    item: l.UriString;
    sig?: LayerDefs.Signature | undefined;
    requestId: string;
    operation: "create" | "update" | "delete" | "share" | l.UnknownString;
    baseCid?: l.CidString | undefined;
    grant?: LayerDefs.ProposedGrant | undefined;
    resultCid?: l.CidString | undefined;
    author: l.DidString;
    createdAt: l.DatetimeString;
    changedFields?: (string)[] | undefined;
    grantUri?: l.UriString | undefined;
    $type: "org.example.layer.change";
}>;
