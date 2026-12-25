import { l } from "@atproto/lex";
declare const $nsid = "at.markpub.text";
type $nsid = typeof $nsid;
export { $nsid };
type Main = {
    $type?: "at.markpub.text";
    /**
     * Facets here represent rendered versions of Markdown strings. A bold Markdown string `**bold**` might be represented by a richtext facet of #bold, in which case it is suggested to be presented without the Markdown markup as `&lt;strong&gt;bold&lt;/strong&gt;`. Facets select their character ranges based on position in the Markdown text but should be rendered without the related characters. For example: `### Header` will be selected using a character range that includes the hashes like (0,9) but will be rendered without the hashes like `&lt;h3&gt;Header&lt;/h3&gt;`. It is recommended that processors to not transform in-place for this reason. The goal of having an open union for facets is that constructing systems may choose to use the facets they prefer from across the ecosystem, either here or in other places like `pub.leaflet.richtext.facet`
     */
    "facets"?: (l.Unknown$TypedObject)[];
    /**
     * Lenses are lexicons that define translatable facets for rendering layers with limited facets. `pub.leaflet.richtext.facet#bold` and `at.markpub.facets.baseFormatting#strong` expect the same output. A lens would then include a union with both those facets and a renderer that understands either of them could translate between the two.
     */
    "lenses"?: (l.Unknown$TypedObject)[];
    /**
     * The raw text in markdown. May include anything that is valid markdown syntax for your flavor. Make sure it is properly escaped if necessary.
     */
    "markdown": string;
    /**
     * Text may be blob-ified as raw Markdown and stored on a PDS, pass it here by reference. If you use this property it is assumed that it overrides the "rawMarkdown" property. It is a PDS address for a markdown text file. You still must provide some value, even if it is a preview for "rawMarkdown" in this field.
     */
    "textBlob"?: l.BlobRef;
};
export type { Main };
declare const main: l.TypedObjectSchema<"at.markpub.text", l.Validator<Main, Main>>;
export { main };
declare const $type = "at.markpub.text";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends Record<string, unknown>>(value: TValue) => value is l.MaybeTypedObject<"at.markpub.text", TValue>;
export declare const $build: {
    (input: Omit<Main, "$type">): {
        $type: "at.markpub.text";
        facets?: (l.Unknown$TypedObject)[] | undefined;
        lenses?: (l.Unknown$TypedObject)[] | undefined;
        markdown: string;
        textBlob?: l.BlobRef | undefined;
    };
    (input: Omit<Main, "$type">): {
        $type: "at.markpub.text";
        facets?: (l.Unknown$TypedObject)[] | undefined;
        lenses?: (l.Unknown$TypedObject)[] | undefined;
        markdown: string;
        textBlob?: l.BlobRef | undefined;
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    $type?: "at.markpub.text" | undefined;
    facets?: (l.Unknown$TypedObject)[] | undefined;
    lenses?: (l.Unknown$TypedObject)[] | undefined;
    markdown: string;
    textBlob?: l.BlobRef | undefined;
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    $type?: "at.markpub.text" | undefined;
    facets?: (l.Unknown$TypedObject)[] | undefined;
    lenses?: (l.Unknown$TypedObject)[] | undefined;
    markdown: string;
    textBlob?: l.BlobRef | undefined;
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    $type?: "at.markpub.text" | undefined;
    facets?: (l.Unknown$TypedObject)[] | undefined;
    lenses?: (l.Unknown$TypedObject)[] | undefined;
    markdown: string;
    textBlob?: l.BlobRef | undefined;
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    $type?: "at.markpub.text" | undefined;
    facets?: (l.Unknown$TypedObject)[] | undefined;
    lenses?: (l.Unknown$TypedObject)[] | undefined;
    markdown: string;
    textBlob?: l.BlobRef | undefined;
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    $type?: "at.markpub.text" | undefined;
    facets?: (l.Unknown$TypedObject)[] | undefined;
    lenses?: (l.Unknown$TypedObject)[] | undefined;
    markdown: string;
    textBlob?: l.BlobRef | undefined;
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    $type?: "at.markpub.text" | undefined;
    facets?: (l.Unknown$TypedObject)[] | undefined;
    lenses?: (l.Unknown$TypedObject)[] | undefined;
    markdown: string;
    textBlob?: l.BlobRef | undefined;
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    $type?: "at.markpub.text" | undefined;
    facets?: (l.Unknown$TypedObject)[] | undefined;
    lenses?: (l.Unknown$TypedObject)[] | undefined;
    markdown: string;
    textBlob?: l.BlobRef | undefined;
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    $type?: "at.markpub.text" | undefined;
    facets?: (l.Unknown$TypedObject)[] | undefined;
    lenses?: (l.Unknown$TypedObject)[] | undefined;
    markdown: string;
    textBlob?: l.BlobRef | undefined;
}>;
