import { l } from "@atproto/lex";
import * as LayerDefs from "./defs.defs.js";
declare const $nsid = "org.example.layer.suggestion";
type $nsid = typeof $nsid;
export { $nsid };
/** Private item of a layer: a change request that waits for the owner, or what became of it. While 'status' is pending it holds the full request. When it is accepted, rejected or out of date, or its item is deleted, 'status' is replaced by the outcome, which holds no patch, record or message. The schema accepts unknown fields, so a reader MUST use the rule function isSuggestion of the types package. */
type Main = {
    $type: "org.example.layer.suggestion";
    /**
     * Who sent the request.
     */
    "requester": l.DidString;
    /**
     * The caller's ID of the request.
     */
    "requestId": string;
    /**
     * What the request does.
     */
    "operation": "create" | "update" | "delete" | "share" | l.UnknownString;
    /**
     * When the request arrived.
     */
    "createdAt": l.DatetimeString;
    "status": l.$Typed<Pending> | l.$Typed<Outcome> | l.Unknown$TypedObject;
    /**
     * Address of the item. A create has none until it is accepted.
     */
    "item"?: l.UriString;
    /**
     * For create: the type of the new item.
     */
    "collection"?: l.NsidString;
    /**
     * CID that the request is based on.
     */
    "baseCid"?: l.CidString;
    /**
     * CID of the version that the request gave or would give.
     */
    "resultCid"?: l.CidString;
};
export type { Main };
/** Private item of a layer: a change request that waits for the owner, or what became of it. While 'status' is pending it holds the full request. When it is accepted, rejected or out of date, or its item is deleted, 'status' is replaced by the outcome, which holds no patch, record or message. The schema accepts unknown fields, so a reader MUST use the rule function isSuggestion of the types package. */
declare const main: l.RecordSchema<"tid", "org.example.layer.suggestion", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "org.example.layer.suggestion";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"org.example.layer.suggestion", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        item?: l.UriString | undefined;
        status: l.$Typed<Pending> | l.$Typed<Outcome> | l.Unknown$TypedObject;
        collection?: l.NsidString | undefined;
        createdAt: l.DatetimeString;
        operation: "create" | "update" | "delete" | "share" | l.UnknownString;
        requestId: string;
        baseCid?: l.CidString | undefined;
        resultCid?: l.CidString | undefined;
        requester: l.DidString;
        $type: "org.example.layer.suggestion";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        item?: l.UriString | undefined;
        status: l.$Typed<Pending> | l.$Typed<Outcome> | l.Unknown$TypedObject;
        collection?: l.NsidString | undefined;
        createdAt: l.DatetimeString;
        operation: "create" | "update" | "delete" | "share" | l.UnknownString;
        requestId: string;
        baseCid?: l.CidString | undefined;
        resultCid?: l.CidString | undefined;
        requester: l.DidString;
        $type: "org.example.layer.suggestion";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    item?: l.UriString | undefined;
    status: l.$Typed<Pending> | l.$Typed<Outcome> | l.Unknown$TypedObject;
    collection?: l.NsidString | undefined;
    createdAt: l.DatetimeString;
    operation: "create" | "update" | "delete" | "share" | l.UnknownString;
    requestId: string;
    baseCid?: l.CidString | undefined;
    resultCid?: l.CidString | undefined;
    requester: l.DidString;
    $type: "org.example.layer.suggestion";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    item?: l.UriString | undefined;
    status: l.$Typed<Pending> | l.$Typed<Outcome> | l.Unknown$TypedObject;
    collection?: l.NsidString | undefined;
    createdAt: l.DatetimeString;
    operation: "create" | "update" | "delete" | "share" | l.UnknownString;
    requestId: string;
    baseCid?: l.CidString | undefined;
    resultCid?: l.CidString | undefined;
    requester: l.DidString;
    $type: "org.example.layer.suggestion";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    item?: l.UriString | undefined;
    status: l.$Typed<Pending> | l.$Typed<Outcome> | l.Unknown$TypedObject;
    collection?: l.NsidString | undefined;
    createdAt: l.DatetimeString;
    operation: "create" | "update" | "delete" | "share" | l.UnknownString;
    requestId: string;
    baseCid?: l.CidString | undefined;
    resultCid?: l.CidString | undefined;
    requester: l.DidString;
    $type: "org.example.layer.suggestion";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    item?: l.UriString | undefined;
    status: l.$Typed<Pending> | l.$Typed<Outcome> | l.Unknown$TypedObject;
    collection?: l.NsidString | undefined;
    createdAt: l.DatetimeString;
    operation: "create" | "update" | "delete" | "share" | l.UnknownString;
    requestId: string;
    baseCid?: l.CidString | undefined;
    resultCid?: l.CidString | undefined;
    requester: l.DidString;
    $type: "org.example.layer.suggestion";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    item?: l.UriString | undefined;
    status: l.$Typed<Pending> | l.$Typed<Outcome> | l.Unknown$TypedObject;
    collection?: l.NsidString | undefined;
    createdAt: l.DatetimeString;
    operation: "create" | "update" | "delete" | "share" | l.UnknownString;
    requestId: string;
    baseCid?: l.CidString | undefined;
    resultCid?: l.CidString | undefined;
    requester: l.DidString;
    $type: "org.example.layer.suggestion";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    item?: l.UriString | undefined;
    status: l.$Typed<Pending> | l.$Typed<Outcome> | l.Unknown$TypedObject;
    collection?: l.NsidString | undefined;
    createdAt: l.DatetimeString;
    operation: "create" | "update" | "delete" | "share" | l.UnknownString;
    requestId: string;
    baseCid?: l.CidString | undefined;
    resultCid?: l.CidString | undefined;
    requester: l.DidString;
    $type: "org.example.layer.suggestion";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    item?: l.UriString | undefined;
    status: l.$Typed<Pending> | l.$Typed<Outcome> | l.Unknown$TypedObject;
    collection?: l.NsidString | undefined;
    createdAt: l.DatetimeString;
    operation: "create" | "update" | "delete" | "share" | l.UnknownString;
    requestId: string;
    baseCid?: l.CidString | undefined;
    resultCid?: l.CidString | undefined;
    requester: l.DidString;
    $type: "org.example.layer.suggestion";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    item?: l.UriString | undefined;
    status: l.$Typed<Pending> | l.$Typed<Outcome> | l.Unknown$TypedObject;
    collection?: l.NsidString | undefined;
    createdAt: l.DatetimeString;
    operation: "create" | "update" | "delete" | "share" | l.UnknownString;
    requestId: string;
    baseCid?: l.CidString | undefined;
    resultCid?: l.CidString | undefined;
    requester: l.DidString;
    $type: "org.example.layer.suggestion";
}>;
/** Waiting for the owner. It holds what the owner must see. */
type Pending = {
    $type?: "org.example.layer.suggestion#pending";
    /**
     * For update: the JSON Patch (RFC 6902), as JSON text.
     */
    "patch"?: string;
    /**
     * For create: the new record.
     */
    "record"?: l.LexMap;
    /**
     * Free text of the requester.
     */
    "message"?: string;
    /**
     * For share: the proposed grant.
     */
    "grant"?: LayerDefs.ProposedGrant;
    /**
     * The requester's signature, if there is one.
     */
    "sig"?: LayerDefs.Signature;
};
export type { Pending };
/** Waiting for the owner. It holds what the owner must see. */
declare const pending: l.TypedObjectSchema<"org.example.layer.suggestion#pending", l.Validator<Pending, Pending>>;
export { pending };
/** What became of a request. It holds no content. */
type Outcome = {
    $type?: "org.example.layer.suggestion#outcome";
    /**
     * What became of the request. 'stale': the item changed or was deleted.
     */
    "state": "accepted" | "rejected" | "stale" | l.UnknownString;
    "decidedAt": l.DatetimeString;
    /**
     * For share: the proposed grant, also after a refusal.
     */
    "grant"?: LayerDefs.ProposedGrant;
};
export type { Outcome };
/** What became of a request. It holds no content. */
declare const outcome: l.TypedObjectSchema<"org.example.layer.suggestion#outcome", l.Validator<Outcome, Outcome>>;
export { outcome };
