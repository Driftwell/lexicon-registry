import { l } from "@atproto/lex";
import * as LabelDefs from "../../com/atproto/label/defs.defs.js";
import * as ThemeBasic from "./theme/basic.defs.js";
declare const $nsid = "site.standard.publication";
type $nsid = typeof $nsid;
export { $nsid };
/** A publication record representing a blog, website, or content platform. Publications serve as containers for documents and define the overall branding and settings. */
type Main = {
    $type: "site.standard.publication";
    /**
     * Base publication url (ex: https://standard.site). The canonical document URL is formed by combining this value with the document path.
     */
    "url": l.UriString;
    /**
     * Square image to identify the publication. Should be at least 256x256.
     */
    "icon"?: l.BlobRef;
    /**
     * Name of the publication.
     */
    "name": string;
    /**
     * Self-label values for this publication. Effectively content warnings.
     */
    "labels"?: l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject;
    /**
     * Simplified publication theme for tools and apps to utilize when displaying content.
     */
    "basicTheme"?: ThemeBasic.Main;
    /**
     * Brief description of the publication.
     */
    "description"?: string;
    /**
     * Object containing platform specific preferences (with a few shared properties).
     */
    "preferences"?: Preferences;
};
export type { Main };
/** A publication record representing a blog, website, or content platform. Publications serve as containers for documents and define the overall branding and settings. */
declare const main: l.RecordSchema<"tid", "site.standard.publication", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "site.standard.publication";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"site.standard.publication", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        name: string;
        url: l.UriString;
        labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
        description?: string | undefined;
        icon?: l.BlobRef | undefined;
        basicTheme?: ThemeBasic.Main | undefined;
        preferences?: Preferences | undefined;
        $type: "site.standard.publication";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        name: string;
        url: l.UriString;
        labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
        description?: string | undefined;
        icon?: l.BlobRef | undefined;
        basicTheme?: ThemeBasic.Main | undefined;
        preferences?: Preferences | undefined;
        $type: "site.standard.publication";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    name: string;
    url: l.UriString;
    labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
    description?: string | undefined;
    icon?: l.BlobRef | undefined;
    basicTheme?: ThemeBasic.Main | undefined;
    preferences?: Preferences | undefined;
    $type: "site.standard.publication";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    name: string;
    url: l.UriString;
    labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
    description?: string | undefined;
    icon?: l.BlobRef | undefined;
    basicTheme?: ThemeBasic.Main | undefined;
    preferences?: Preferences | undefined;
    $type: "site.standard.publication";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    name: string;
    url: l.UriString;
    labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
    description?: string | undefined;
    icon?: l.BlobRef | undefined;
    basicTheme?: ThemeBasic.Main | undefined;
    preferences?: Preferences | undefined;
    $type: "site.standard.publication";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    name: string;
    url: l.UriString;
    labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
    description?: string | undefined;
    icon?: l.BlobRef | undefined;
    basicTheme?: ThemeBasic.Main | undefined;
    preferences?: Preferences | undefined;
    $type: "site.standard.publication";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    name: string;
    url: l.UriString;
    labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
    description?: string | undefined;
    icon?: l.BlobRef | undefined;
    basicTheme?: ThemeBasic.Main | undefined;
    preferences?: Preferences | undefined;
    $type: "site.standard.publication";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    name: string;
    url: l.UriString;
    labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
    description?: string | undefined;
    icon?: l.BlobRef | undefined;
    basicTheme?: ThemeBasic.Main | undefined;
    preferences?: Preferences | undefined;
    $type: "site.standard.publication";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    name: string;
    url: l.UriString;
    labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
    description?: string | undefined;
    icon?: l.BlobRef | undefined;
    basicTheme?: ThemeBasic.Main | undefined;
    preferences?: Preferences | undefined;
    $type: "site.standard.publication";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    name: string;
    url: l.UriString;
    labels?: (l.$Typed<LabelDefs.SelfLabels> | l.Unknown$TypedObject) | undefined;
    description?: string | undefined;
    icon?: l.BlobRef | undefined;
    basicTheme?: ThemeBasic.Main | undefined;
    preferences?: Preferences | undefined;
    $type: "site.standard.publication";
}>;
type Preferences = {
    $type?: "site.standard.publication#preferences";
    /**
     * Boolean which decides whether the publication should appear in discovery feeds.
     */
    "showInDiscover"?: boolean;
};
export type { Preferences };
declare const preferences: l.TypedObjectSchema<"site.standard.publication#preferences", l.Validator<Preferences, Preferences>>;
export { preferences };
