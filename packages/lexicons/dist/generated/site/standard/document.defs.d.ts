import { l } from "@atproto/lex";
import * as LabelDefs from "../../com/atproto/label/defs.defs.js";
import * as RepoStrongRef from "../../com/atproto/repo/strongRef.defs.js";
declare const $nsid = "site.standard.document";
type $nsid = typeof $nsid;
export { $nsid };
/** A document record representing a published article, blog post, or other content. Documents can belong to a publication or exist independently. */
type Main = {
    $type: "site.standard.document";
    /**
     * Combine with site or publication url to construct a canonical URL to the document. Prepend with a leading slash.
     */
    "path"?: string;
    /**
     * Points to a publication record (at://) or a publication url (https://) for loose documents. Avoid trailing slashes.
     */
    "site": l.UriString;
    /**
     * Array of strings used to tag or categorize the document. Avoid prepending tags with hashtags.
     */
    "tags"?: (string)[];
    /**
     * Array of values describing relationships between this document and external resources
     */
    "links"?: l.Unknown$TypedObject;
    /**
     * Title of the document.
     */
    "title": string;
    /**
     * Self-label values for this post. Effectively content warnings.
     */
    "labels"?: l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject;
    /**
     * Open union used to define the record's content. Each entry must specify a $type and may be extended with other lexicons to support additional content formats.
     */
    "content"?: l.Unknown$TypedObject;
    /**
     * Timestamp of the documents last edit.
     */
    "updatedAt"?: l.DatetimeString;
    /**
     * Image to used for thumbnail or cover image. Less than 1MB is size.
     */
    "coverImage"?: l.BlobRef;
    /**
     * Strong reference to a Bluesky post. Useful to keep track of comments off-platform.
     */
    "bskyPostRef"?: RepoStrongRef.Main;
    /**
     * A brief description or excerpt from the document.
     */
    "description"?: string;
    /**
     * Timestamp of the documents publish time.
     */
    "publishedAt": l.DatetimeString;
    /**
     * Plaintext representation of the documents contents. Should not contain markdown or other formatting.
     */
    "textContent"?: string;
    "contributors"?: (Contributor)[];
};
export type { Main };
/** A document record representing a published article, blog post, or other content. Documents can belong to a publication or exist independently. */
declare const main: l.RecordSchema<"tid", "site.standard.document", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "site.standard.document";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"site.standard.document", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        content?: l.Unknown$TypedObject | undefined;
        title: string;
        path?: string | undefined;
        textContent?: string | undefined;
        labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
        description?: string | undefined;
        updatedAt?: l.DatetimeString | undefined;
        site: l.UriString;
        tags?: (string)[] | undefined;
        links?: l.Unknown$TypedObject | undefined;
        coverImage?: l.BlobRef | undefined;
        bskyPostRef?: RepoStrongRef.Main | undefined;
        publishedAt: l.DatetimeString;
        contributors?: (Contributor)[] | undefined;
        $type: "site.standard.document";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        content?: l.Unknown$TypedObject | undefined;
        title: string;
        path?: string | undefined;
        textContent?: string | undefined;
        labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
        description?: string | undefined;
        updatedAt?: l.DatetimeString | undefined;
        site: l.UriString;
        tags?: (string)[] | undefined;
        links?: l.Unknown$TypedObject | undefined;
        coverImage?: l.BlobRef | undefined;
        bskyPostRef?: RepoStrongRef.Main | undefined;
        publishedAt: l.DatetimeString;
        contributors?: (Contributor)[] | undefined;
        $type: "site.standard.document";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    content?: l.Unknown$TypedObject | undefined;
    title: string;
    path?: string | undefined;
    textContent?: string | undefined;
    labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
    description?: string | undefined;
    updatedAt?: l.DatetimeString | undefined;
    site: l.UriString;
    tags?: (string)[] | undefined;
    links?: l.Unknown$TypedObject | undefined;
    coverImage?: l.BlobRef | undefined;
    bskyPostRef?: RepoStrongRef.Main | undefined;
    publishedAt: l.DatetimeString;
    contributors?: (Contributor)[] | undefined;
    $type: "site.standard.document";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    content?: l.Unknown$TypedObject | undefined;
    title: string;
    path?: string | undefined;
    textContent?: string | undefined;
    labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
    description?: string | undefined;
    updatedAt?: l.DatetimeString | undefined;
    site: l.UriString;
    tags?: (string)[] | undefined;
    links?: l.Unknown$TypedObject | undefined;
    coverImage?: l.BlobRef | undefined;
    bskyPostRef?: RepoStrongRef.Main | undefined;
    publishedAt: l.DatetimeString;
    contributors?: (Contributor)[] | undefined;
    $type: "site.standard.document";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    content?: l.Unknown$TypedObject | undefined;
    title: string;
    path?: string | undefined;
    textContent?: string | undefined;
    labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
    description?: string | undefined;
    updatedAt?: l.DatetimeString | undefined;
    site: l.UriString;
    tags?: (string)[] | undefined;
    links?: l.Unknown$TypedObject | undefined;
    coverImage?: l.BlobRef | undefined;
    bskyPostRef?: RepoStrongRef.Main | undefined;
    publishedAt: l.DatetimeString;
    contributors?: (Contributor)[] | undefined;
    $type: "site.standard.document";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    content?: l.Unknown$TypedObject | undefined;
    title: string;
    path?: string | undefined;
    textContent?: string | undefined;
    labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
    description?: string | undefined;
    updatedAt?: l.DatetimeString | undefined;
    site: l.UriString;
    tags?: (string)[] | undefined;
    links?: l.Unknown$TypedObject | undefined;
    coverImage?: l.BlobRef | undefined;
    bskyPostRef?: RepoStrongRef.Main | undefined;
    publishedAt: l.DatetimeString;
    contributors?: (Contributor)[] | undefined;
    $type: "site.standard.document";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    content?: l.Unknown$TypedObject | undefined;
    title: string;
    path?: string | undefined;
    textContent?: string | undefined;
    labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
    description?: string | undefined;
    updatedAt?: l.DatetimeString | undefined;
    site: l.UriString;
    tags?: (string)[] | undefined;
    links?: l.Unknown$TypedObject | undefined;
    coverImage?: l.BlobRef | undefined;
    bskyPostRef?: RepoStrongRef.Main | undefined;
    publishedAt: l.DatetimeString;
    contributors?: (Contributor)[] | undefined;
    $type: "site.standard.document";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    content?: l.Unknown$TypedObject | undefined;
    title: string;
    path?: string | undefined;
    textContent?: string | undefined;
    labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
    description?: string | undefined;
    updatedAt?: l.DatetimeString | undefined;
    site: l.UriString;
    tags?: (string)[] | undefined;
    links?: l.Unknown$TypedObject | undefined;
    coverImage?: l.BlobRef | undefined;
    bskyPostRef?: RepoStrongRef.Main | undefined;
    publishedAt: l.DatetimeString;
    contributors?: (Contributor)[] | undefined;
    $type: "site.standard.document";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    content?: l.Unknown$TypedObject | undefined;
    title: string;
    path?: string | undefined;
    textContent?: string | undefined;
    labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
    description?: string | undefined;
    updatedAt?: l.DatetimeString | undefined;
    site: l.UriString;
    tags?: (string)[] | undefined;
    links?: l.Unknown$TypedObject | undefined;
    coverImage?: l.BlobRef | undefined;
    bskyPostRef?: RepoStrongRef.Main | undefined;
    publishedAt: l.DatetimeString;
    contributors?: (Contributor)[] | undefined;
    $type: "site.standard.document";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    content?: l.Unknown$TypedObject | undefined;
    title: string;
    path?: string | undefined;
    textContent?: string | undefined;
    labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
    description?: string | undefined;
    updatedAt?: l.DatetimeString | undefined;
    site: l.UriString;
    tags?: (string)[] | undefined;
    links?: l.Unknown$TypedObject | undefined;
    coverImage?: l.BlobRef | undefined;
    bskyPostRef?: RepoStrongRef.Main | undefined;
    publishedAt: l.DatetimeString;
    contributors?: (Contributor)[] | undefined;
    $type: "site.standard.document";
}>;
type Contributor = {
    $type?: "site.standard.document#contributor";
    "did": l.DidString;
    "role"?: string;
    "displayName"?: string;
};
export type { Contributor };
declare const contributor: l.TypedObjectSchema<"site.standard.document#contributor", l.Validator<Contributor, Contributor>>;
export { contributor };
