export type Fields = Record<string, unknown>;
export declare function isFields(value: unknown): value is Fields;
/** The text of a body as written in the record, and the CID of its text blob. */
export interface Body {
    markdown: string;
    textBlob: string | undefined;
    /** Every `org.example.content.images` entry of `frontMatter`. */
    imageObjects: Fields[];
}
/** The CID of a blob reference, in its decoded or its JSON form. */
export declare function blobCid(blob: unknown): string;
/** @throws {TypeError} When the value is not a Markpub body. */
export declare function readBody(body: unknown): Body;
/**
 * The text that is shown. A text blob replaces `markdown`, so its content has to
 * be passed in: nothing is loaded here.
 */
export declare function shownText(body: Body, blobText: string | undefined): string;
/** The address of every image that the Markdown shows, each once, in order. */
export declare function imageAddresses(markdown: string): string[];
