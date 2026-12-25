import { l } from "@atproto/lex";
import * as MarkpubText from "./text.defs.js";
declare const $nsid = "at.markpub.markdown";
type $nsid = typeof $nsid;
export { $nsid };
type Main = {
    $type?: "at.markpub.markdown";
    /**
     * An object that includes the text in markdown. May include anything that is valid markdown syntax for your flavor. Make sure it is properly escaped if necessary.
     */
    "text": MarkpubText.Main;
    /**
     * Markdown may be rendered in many flavors. The most common are CommonMark and Github Flavored Markdown (GFM). Generally your markdown is one of those two and if you don't know then it is likely CommonMark. At this time the lexicon only recognizes these two flavors. Submit a PR if you think one should be added.
     */
    "flavor"?: "gfm" | "commonmark" | l.UnknownString;
    /**
     * The Markdown community expects certain extensions to mainline Markdown flavors. This setting allows you to note to a renderer what extensions might be expected. The most common is LaTeX. Rendering systems may choose to render these extensions in a variety of ways or present them raw. It is not required that you include YAML in the markdown text itself, if you choose to include a YAML metadata block, note it in this field.
     */
    "extensions"?: (string)[];
    /**
     * If your markdown includes a front matter block, you can include it here as a set of objects describing the data. This is optional but may be more convenient for some systems to have it separate. It is expected that if you include this field that the front matter block is not included in the raw markdown text field. It would likely be parsed out of a YAML block and transformed into this array of objects or an array holding a single object.
     */
    "frontMatter"?: (l.Unknown$TypedObject)[];
    /**
     * Using this field is highly suggested. Different rendering systems for Markdown may introduce slight or significant changes to the resulting HTML. This setting allows you to specify your renderer so systems can understand the rules you expect. Keep in mind that no consuming entity is obligated to honor this preference. While rendering views may infer rules established by different Markdown renderers with this field, they can and should use the rendering system of their choice. Do **not** use rendering systems you don't know. Some examples might be `marked`, `pandoc`, `markdown-it` `mdxt`, etc. Generally, this lexicon assumes that you are pulling the Markdown from an existing site that includes an existing rendering process. The processor used for that process to build your site's pages is the one you should include here. If you don't know then just leave this field out.
     */
    "renderingRules"?: string;
};
export type { Main };
declare const main: l.TypedObjectSchema<"at.markpub.markdown", l.Validator<Main, Main>>;
export { main };
declare const $type = "at.markpub.markdown";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends Record<string, unknown>>(value: TValue) => value is l.MaybeTypedObject<"at.markpub.markdown", TValue>;
export declare const $build: {
    (input: Omit<Main, "$type">): {
        $type: "at.markpub.markdown";
        text: MarkpubText.Main;
        flavor?: ("gfm" | "commonmark" | l.UnknownString) | undefined;
        extensions?: (string)[] | undefined;
        frontMatter?: (l.Unknown$TypedObject)[] | undefined;
        renderingRules?: string | undefined;
    };
    (input: Omit<Main, "$type">): {
        $type: "at.markpub.markdown";
        text: MarkpubText.Main;
        flavor?: ("gfm" | "commonmark" | l.UnknownString) | undefined;
        extensions?: (string)[] | undefined;
        frontMatter?: (l.Unknown$TypedObject)[] | undefined;
        renderingRules?: string | undefined;
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    $type?: "at.markpub.markdown" | undefined;
    text: MarkpubText.Main;
    flavor?: ("gfm" | "commonmark" | l.UnknownString) | undefined;
    extensions?: (string)[] | undefined;
    frontMatter?: (l.Unknown$TypedObject)[] | undefined;
    renderingRules?: string | undefined;
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    $type?: "at.markpub.markdown" | undefined;
    text: MarkpubText.Main;
    flavor?: ("gfm" | "commonmark" | l.UnknownString) | undefined;
    extensions?: (string)[] | undefined;
    frontMatter?: (l.Unknown$TypedObject)[] | undefined;
    renderingRules?: string | undefined;
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    $type?: "at.markpub.markdown" | undefined;
    text: MarkpubText.Main;
    flavor?: ("gfm" | "commonmark" | l.UnknownString) | undefined;
    extensions?: (string)[] | undefined;
    frontMatter?: (l.Unknown$TypedObject)[] | undefined;
    renderingRules?: string | undefined;
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    $type?: "at.markpub.markdown" | undefined;
    text: MarkpubText.Main;
    flavor?: ("gfm" | "commonmark" | l.UnknownString) | undefined;
    extensions?: (string)[] | undefined;
    frontMatter?: (l.Unknown$TypedObject)[] | undefined;
    renderingRules?: string | undefined;
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    $type?: "at.markpub.markdown" | undefined;
    text: MarkpubText.Main;
    flavor?: ("gfm" | "commonmark" | l.UnknownString) | undefined;
    extensions?: (string)[] | undefined;
    frontMatter?: (l.Unknown$TypedObject)[] | undefined;
    renderingRules?: string | undefined;
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    $type?: "at.markpub.markdown" | undefined;
    text: MarkpubText.Main;
    flavor?: ("gfm" | "commonmark" | l.UnknownString) | undefined;
    extensions?: (string)[] | undefined;
    frontMatter?: (l.Unknown$TypedObject)[] | undefined;
    renderingRules?: string | undefined;
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    $type?: "at.markpub.markdown" | undefined;
    text: MarkpubText.Main;
    flavor?: ("gfm" | "commonmark" | l.UnknownString) | undefined;
    extensions?: (string)[] | undefined;
    frontMatter?: (l.Unknown$TypedObject)[] | undefined;
    renderingRules?: string | undefined;
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    $type?: "at.markpub.markdown" | undefined;
    text: MarkpubText.Main;
    flavor?: ("gfm" | "commonmark" | l.UnknownString) | undefined;
    extensions?: (string)[] | undefined;
    frontMatter?: (l.Unknown$TypedObject)[] | undefined;
    renderingRules?: string | undefined;
}>;
