import { l } from "@atproto/lex";
declare const $nsid = "org.example.content.images";
type $nsid = typeof $nsid;
export { $nsid };
/** Draft: may change, because its final form depends on tests with real readers. Keeps the image blobs of a Markdown article, so that the PDS does not delete them. It is an entry of the 'frontMatter' list of at.markpub.markdown. The text shows an image with normal Markdown, and 'src' of its item holds exactly the same address. Readers that know this object use 'src' only to find the item: they do not load it, and get the blob by its CID from the current PDS of the account that holds the article. The alternative text stays only in the Markdown. Apps that save an article MUST keep items they do not understand, and remove an item only when its image is no longer in the text. */
type Main = {
    $type?: "org.example.content.images";
    "items": (Item)[];
};
export type { Main };
/** Draft: may change, because its final form depends on tests with real readers. Keeps the image blobs of a Markdown article, so that the PDS does not delete them. It is an entry of the 'frontMatter' list of at.markpub.markdown. The text shows an image with normal Markdown, and 'src' of its item holds exactly the same address. Readers that know this object use 'src' only to find the item: they do not load it, and get the blob by its CID from the current PDS of the account that holds the article. The alternative text stays only in the Markdown. Apps that save an article MUST keep items they do not understand, and remove an item only when its image is no longer in the text. */
declare const main: l.TypedObjectSchema<"org.example.content.images", l.Validator<Main, Main>>;
export { main };
declare const $type = "org.example.content.images";
type $type = typeof $type;
export { $type };
export declare const $isTypeOf: <TValue extends Record<string, unknown>>(value: TValue) => value is l.MaybeTypedObject<"org.example.content.images", TValue>;
export declare const $build: {
    (input: Omit<Main, "$type">): {
        $type: "org.example.content.images";
        items: (Item)[];
    };
    (input: Omit<Main, "$type">): {
        $type: "org.example.content.images";
        items: (Item)[];
    };
};
export declare const $assert: (input: unknown, options?: l.ValidateOptions) => asserts input is {
    $type?: "org.example.content.images" | undefined;
    items: (Item)[];
};
export declare const $check: (input: unknown, options?: l.ValidateOptions) => void;
export declare const $cast: <I>(input: I, options?: l.ValidateOptions) => I & {
    $type?: "org.example.content.images" | undefined;
    items: (Item)[];
};
export declare const $ifMatches: <I>(input: I, options?: l.ValidateOptions) => (I & {
    $type?: "org.example.content.images" | undefined;
    items: (Item)[];
}) | undefined;
export declare const $matches: <I>(input: I, options?: l.ValidateOptions) => input is I & {
    $type?: "org.example.content.images" | undefined;
    items: (Item)[];
};
export declare const $parse: (input: unknown, options?: l.ParseOptions) => {
    $type?: "org.example.content.images" | undefined;
    items: (Item)[];
};
export declare const $safeParse: (input: unknown, options?: l.ParseOptions) => l.ValidationResult<{
    $type?: "org.example.content.images" | undefined;
    items: (Item)[];
}>;
export declare const $validate: <I>(input: I, options?: l.ValidateOptions) => I & {
    $type?: "org.example.content.images" | undefined;
    items: (Item)[];
};
export declare const $safeValidate: <I>(input: I, options?: l.ValidateOptions) => l.ValidationResult<I & {
    $type?: "org.example.content.images" | undefined;
    items: (Item)[];
}>;
type Item = {
    $type?: "org.example.content.images#item";
    /**
     * The address of the image in the Markdown text, exactly. An 'https:' address, normally the public com.atproto.sync.getBlob URL on the author's PDS.
     */
    "src": l.UriString;
    "image": l.BlobRef;
    "aspectRatio"?: AspectRatio;
};
export type { Item };
declare const item: l.TypedObjectSchema<"org.example.content.images#item", l.Validator<Item, Item>>;
export { item };
/** Width to height, not necessarily in pixels. */
type AspectRatio = {
    $type?: "org.example.content.images#aspectRatio";
    "width": number;
    "height": number;
};
export type { AspectRatio };
/** Width to height, not necessarily in pixels. */
declare const aspectRatio: l.TypedObjectSchema<"org.example.content.images#aspectRatio", l.Validator<AspectRatio, AspectRatio>>;
export { aspectRatio };
