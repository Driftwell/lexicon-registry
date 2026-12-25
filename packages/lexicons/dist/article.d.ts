/** The fields of a `site.standard.document` that the comparison reads. */
export interface Article {
    title: string;
    description?: string;
    content?: unknown;
    coverImage?: unknown;
}
/**
 * The `modified` of a copy record: whether the title, the description, the
 * Markdown text or the image hashes of two articles differ. Image hashes are
 * those of the cover and of the body images that the text shows. Nothing else
 * counts, such as `site`, `path` or dates.
 *
 * @param texts The text of each `textBlob`, for a body that has one.
 * @throws {TypeError} When either body is not Markpub, or a text is missing.
 */
export declare function isArticleModified(original: Article, copy: Article, texts?: {
    original?: string;
    copy?: string;
}): boolean;
