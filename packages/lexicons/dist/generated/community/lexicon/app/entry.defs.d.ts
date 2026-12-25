import { l } from "@atproto/lex";
import * as AppDefs from "./defs.defs.js";
declare const $nsid = "community.lexicon.app.entry";
type $nsid = typeof $nsid;
export { $nsid };
/** A third-party or community listing for an app built on or for the AT Protocol. */
type Main = {
    $type: "community.lexicon.app.entry";
    /**
     * The display name of the app.
     */
    "name": string;
    /**
     * Open discovery tags for filtering and search, preferably lowercase. Do not use tags for platforms, lexicon interoperability, or listing language.
     */
    "tags"?: (string)[];
    /**
     * Human language of this entry's text. This describes the listing, not the languages supported by the app.
     */
    "langs"?: (l.LanguageString)[];
    /**
     * Relevant destinations for the app. The first link should be the primary destination.
     */
    "links": (AppDefs.Link)[];
    /**
     * Visual assets for directories and stores, such as icons, hero images, screenshots, banners, and social cards.
     */
    "images"?: (AppDefs.Image)[];
    /**
     * Current release or maintenance status of the app.
     */
    "status"?: AppDefs.Status;
    /**
     * Self-declared AT Protocol lexicon interoperability signals.
     */
    "lexicons"?: AppDefs.LexiconInterop;
    /**
     * Client-declared timestamp when this entry was created.
     */
    "createdAt": l.DatetimeString;
    /**
     * Platforms where this app is available.
     */
    "platforms"?: (AppDefs.Platform)[];
    /**
     * Client-declared timestamp when this entry was last updated.
     */
    "updatedAt"?: l.DatetimeString;
    /**
     * DID expected to publish the canonical app profile at community.lexicon.app.profile/self.
     */
    "profileDid"?: l.DidString;
    /**
     * A short description of what the app does.
     */
    "description"?: string;
    /**
     * The long-form description of the app. Directories and stores render it on the listing detail page.
     */
    "longDescription"?: string;
    /**
     * Records whose presence in an account can indicate that the account probably uses this app.
     */
    "accountIndicators"?: (AppDefs.AccountIndicator)[];
};
export type { Main };
/** A third-party or community listing for an app built on or for the AT Protocol. */
declare const main: l.RecordSchema<"tid", "community.lexicon.app.entry", l.Validator<Omit<Main, "$type">, Omit<Main, "$type">>>;
export { main };
declare const $type = "community.lexicon.app.entry";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends {
    $type?: unknown;
}>(value: TValue) => value is l.TypedRecord<"community.lexicon.app.entry", TValue>;
export declare const $build: {
    (input: Omit<Omit<Main, "$type">, "$type">): {
        name: string;
        description?: string | undefined;
        status?: AppDefs.Status | undefined;
        createdAt: l.DatetimeString;
        updatedAt?: l.DatetimeString | undefined;
        tags?: (string)[] | undefined;
        langs?: (l.LanguageString)[] | undefined;
        links: (AppDefs.Link)[];
        images?: (AppDefs.Image)[] | undefined;
        lexicons?: AppDefs.LexiconInterop | undefined;
        platforms?: (AppDefs.Platform)[] | undefined;
        profileDid?: l.DidString | undefined;
        longDescription?: string | undefined;
        accountIndicators?: (AppDefs.AccountIndicator)[] | undefined;
        $type: "community.lexicon.app.entry";
    };
    (input: Omit<Omit<Main, "$type">, "$type">): {
        name: string;
        description?: string | undefined;
        status?: AppDefs.Status | undefined;
        createdAt: l.DatetimeString;
        updatedAt?: l.DatetimeString | undefined;
        tags?: (string)[] | undefined;
        langs?: (l.LanguageString)[] | undefined;
        links: (AppDefs.Link)[];
        images?: (AppDefs.Image)[] | undefined;
        lexicons?: AppDefs.LexiconInterop | undefined;
        platforms?: (AppDefs.Platform)[] | undefined;
        profileDid?: l.DidString | undefined;
        longDescription?: string | undefined;
        accountIndicators?: (AppDefs.AccountIndicator)[] | undefined;
        $type: "community.lexicon.app.entry";
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    name: string;
    description?: string | undefined;
    status?: AppDefs.Status | undefined;
    createdAt: l.DatetimeString;
    updatedAt?: l.DatetimeString | undefined;
    tags?: (string)[] | undefined;
    langs?: (l.LanguageString)[] | undefined;
    links: (AppDefs.Link)[];
    images?: (AppDefs.Image)[] | undefined;
    lexicons?: AppDefs.LexiconInterop | undefined;
    platforms?: (AppDefs.Platform)[] | undefined;
    profileDid?: l.DidString | undefined;
    longDescription?: string | undefined;
    accountIndicators?: (AppDefs.AccountIndicator)[] | undefined;
    $type: "community.lexicon.app.entry";
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    name: string;
    description?: string | undefined;
    status?: AppDefs.Status | undefined;
    createdAt: l.DatetimeString;
    updatedAt?: l.DatetimeString | undefined;
    tags?: (string)[] | undefined;
    langs?: (l.LanguageString)[] | undefined;
    links: (AppDefs.Link)[];
    images?: (AppDefs.Image)[] | undefined;
    lexicons?: AppDefs.LexiconInterop | undefined;
    platforms?: (AppDefs.Platform)[] | undefined;
    profileDid?: l.DidString | undefined;
    longDescription?: string | undefined;
    accountIndicators?: (AppDefs.AccountIndicator)[] | undefined;
    $type: "community.lexicon.app.entry";
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    name: string;
    description?: string | undefined;
    status?: AppDefs.Status | undefined;
    createdAt: l.DatetimeString;
    updatedAt?: l.DatetimeString | undefined;
    tags?: (string)[] | undefined;
    langs?: (l.LanguageString)[] | undefined;
    links: (AppDefs.Link)[];
    images?: (AppDefs.Image)[] | undefined;
    lexicons?: AppDefs.LexiconInterop | undefined;
    platforms?: (AppDefs.Platform)[] | undefined;
    profileDid?: l.DidString | undefined;
    longDescription?: string | undefined;
    accountIndicators?: (AppDefs.AccountIndicator)[] | undefined;
    $type: "community.lexicon.app.entry";
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    name: string;
    description?: string | undefined;
    status?: AppDefs.Status | undefined;
    createdAt: l.DatetimeString;
    updatedAt?: l.DatetimeString | undefined;
    tags?: (string)[] | undefined;
    langs?: (l.LanguageString)[] | undefined;
    links: (AppDefs.Link)[];
    images?: (AppDefs.Image)[] | undefined;
    lexicons?: AppDefs.LexiconInterop | undefined;
    platforms?: (AppDefs.Platform)[] | undefined;
    profileDid?: l.DidString | undefined;
    longDescription?: string | undefined;
    accountIndicators?: (AppDefs.AccountIndicator)[] | undefined;
    $type: "community.lexicon.app.entry";
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    name: string;
    description?: string | undefined;
    status?: AppDefs.Status | undefined;
    createdAt: l.DatetimeString;
    updatedAt?: l.DatetimeString | undefined;
    tags?: (string)[] | undefined;
    langs?: (l.LanguageString)[] | undefined;
    links: (AppDefs.Link)[];
    images?: (AppDefs.Image)[] | undefined;
    lexicons?: AppDefs.LexiconInterop | undefined;
    platforms?: (AppDefs.Platform)[] | undefined;
    profileDid?: l.DidString | undefined;
    longDescription?: string | undefined;
    accountIndicators?: (AppDefs.AccountIndicator)[] | undefined;
    $type: "community.lexicon.app.entry";
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    name: string;
    description?: string | undefined;
    status?: AppDefs.Status | undefined;
    createdAt: l.DatetimeString;
    updatedAt?: l.DatetimeString | undefined;
    tags?: (string)[] | undefined;
    langs?: (l.LanguageString)[] | undefined;
    links: (AppDefs.Link)[];
    images?: (AppDefs.Image)[] | undefined;
    lexicons?: AppDefs.LexiconInterop | undefined;
    platforms?: (AppDefs.Platform)[] | undefined;
    profileDid?: l.DidString | undefined;
    longDescription?: string | undefined;
    accountIndicators?: (AppDefs.AccountIndicator)[] | undefined;
    $type: "community.lexicon.app.entry";
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    name: string;
    description?: string | undefined;
    status?: AppDefs.Status | undefined;
    createdAt: l.DatetimeString;
    updatedAt?: l.DatetimeString | undefined;
    tags?: (string)[] | undefined;
    langs?: (l.LanguageString)[] | undefined;
    links: (AppDefs.Link)[];
    images?: (AppDefs.Image)[] | undefined;
    lexicons?: AppDefs.LexiconInterop | undefined;
    platforms?: (AppDefs.Platform)[] | undefined;
    profileDid?: l.DidString | undefined;
    longDescription?: string | undefined;
    accountIndicators?: (AppDefs.AccountIndicator)[] | undefined;
    $type: "community.lexicon.app.entry";
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    name: string;
    description?: string | undefined;
    status?: AppDefs.Status | undefined;
    createdAt: l.DatetimeString;
    updatedAt?: l.DatetimeString | undefined;
    tags?: (string)[] | undefined;
    langs?: (l.LanguageString)[] | undefined;
    links: (AppDefs.Link)[];
    images?: (AppDefs.Image)[] | undefined;
    lexicons?: AppDefs.LexiconInterop | undefined;
    platforms?: (AppDefs.Platform)[] | undefined;
    profileDid?: l.DidString | undefined;
    longDescription?: string | undefined;
    accountIndicators?: (AppDefs.AccountIndicator)[] | undefined;
    $type: "community.lexicon.app.entry";
}>;
