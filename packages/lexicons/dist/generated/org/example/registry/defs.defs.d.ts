import { l } from "@atproto/lex";
declare const $nsid = "org.example.registry.defs";
type $nsid = typeof $nsid;
export { $nsid };
/** What a registry answers about one editor. Only an 'active' result has 'active'; a result with another status MUST NOT carry it or any of its fields. The types package has the rule function isEditorResultConsistent, because the schema cannot say this. 'active' means valid and not hidden. It does not mean reviewed, and apps SHOULD say so. The caller MUST check the bundle hash itself, and SHOULD read the record from the publisher's PDS before the first use. */
type EditorResult = {
    $type?: "org.example.registry.defs#editorResult";
    /**
     * Address of the editor record.
     */
    "uri": l.AtUriString;
    /**
     * 'active' means valid and not hidden, not reviewed. 'unavailable' means that the account is not active. A caller MUST treat an unknown value as not active.
     */
    "status": "active" | "invalid" | "unavailable" | "deleted" | "hidden" | "not-found" | l.UnknownString;
    /**
     * Present if and only if the status is 'active'.
     */
    "active"?: ActiveEditor;
    /**
     * A public reason for a status other than 'active'. An 'active' result MUST NOT have one. The known values are those for 'hidden'.
     */
    "reason"?: "malware-or-phishing" | "impersonation" | "spam" | "illegal-content" | "code-mismatch" | l.UnknownString;
};
export type { EditorResult };
/** What a registry answers about one editor. Only an 'active' result has 'active'; a result with another status MUST NOT carry it or any of its fields. The types package has the rule function isEditorResultConsistent, because the schema cannot say this. 'active' means valid and not hidden. It does not mean reviewed, and apps SHOULD say so. The caller MUST check the bundle hash itself, and SHOULD read the record from the publisher's PDS before the first use. */
declare const editorResult: l.TypedObjectSchema<"org.example.registry.defs#editorResult", l.Validator<EditorResult, EditorResult>>;
export { editorResult };
/** The content of an active editor, from its record and from the registry. 'active' means valid and not hidden. It does not mean reviewed, and apps SHOULD say so. The caller MUST check the bundle hash itself, and SHOULD read the record from the publisher's PDS before the first use. An editor has one record, and a new version replaces it at the same address. The PDS may then delete the old bundle, so an app keeps its own copy of the bundle that the owner approved. To notice an update, compare bundle CIDs, not version texts. */
type ActiveEditor = {
    $type?: "org.example.registry.defs#activeEditor";
    /**
     * CID of the record.
     */
    "cid": l.CidString;
    /**
     * The account that holds the record.
     */
    "publisher": l.DidString;
    /**
     * Handle of the publisher. Absent when the registry cannot verify it.
     */
    "handle"?: l.HandleString;
    "name": string;
    "version": string;
    /**
     * The record types that the editor creates or changes.
     */
    "collections": (l.NsidString)[];
    /**
     * The body formats that the editor supports.
     */
    "bodyFormats"?: (l.NsidString)[];
    "description"?: string;
    /**
     * A web page about the editor. An app MUST link to it only if it is an 'https:' URL.
     */
    "homepage"?: l.UriString;
    "bundle": EditorBundle;
    /**
     * The registry's own check of the bundle. It does not replace the check of the caller.
     */
    "bundleCheck": "pending" | "ok" | "mismatch" | "missing" | l.UnknownString;
    /**
     * When this registry first saw the editor.
     */
    "firstSeenAt": l.DatetimeString;
    /**
     * When this registry last saw the editor change.
     */
    "updatedAt": l.DatetimeString;
};
export type { ActiveEditor };
/** The content of an active editor, from its record and from the registry. 'active' means valid and not hidden. It does not mean reviewed, and apps SHOULD say so. The caller MUST check the bundle hash itself, and SHOULD read the record from the publisher's PDS before the first use. An editor has one record, and a new version replaces it at the same address. The PDS may then delete the old bundle, so an app keeps its own copy of the bundle that the owner approved. To notice an update, compare bundle CIDs, not version texts. */
declare const activeEditor: l.TypedObjectSchema<"org.example.registry.defs#activeEditor", l.Validator<ActiveEditor, ActiveEditor>>;
export { activeEditor };
/** The web app as a file in the account of the publisher. The caller MUST check that its hash matches the CID. */
type EditorBundle = {
    $type?: "org.example.registry.defs#editorBundle";
    "cid": l.CidString;
    "mimeType": string;
    /**
     * In bytes.
     */
    "size": number;
};
export type { EditorBundle };
/** The web app as a file in the account of the publisher. The caller MUST check that its hash matches the CID. */
declare const editorBundle: l.TypedObjectSchema<"org.example.registry.defs#editorBundle", l.Validator<EditorBundle, EditorBundle>>;
export { editorBundle };
