import * as images from './generated/org/example/content/images.defs.js';
export interface ImageProblem {
    problem: 'invalid-object' | 'invalid-item' | 'repeated-src' | 'not-https';
    /** The `src` of the item, when it has one. */
    src?: string;
    /** The item, or for `invalid-object` the whole `frontMatter` entry. */
    value: unknown;
}
export interface ImageMatch {
    /** Images of the text with their item, which is valid. */
    matched: {
        src: string;
        item: images.Item;
    }[];
    /** Items whose `src` no image of the text has. */
    unusedItems: unknown[];
    /** Addresses of images in the text that no item has. An external image is one. */
    unmatchedImages: string[];
    problems: ImageProblem[];
}
/**
 * Matches the images that a Markdown body shows with the items of its images
 * objects, by the exact address. Loads nothing and changes nothing.
 *
 * @param body A decoded `at.markpub.markdown` value: blobs as `jsonToLex` or an
 *   atproto client gives them, not in their JSON form.
 * @param blobText The text of `textBlob`, when the body has one.
 * @throws {TypeError} When the value is not a Markpub body, or the text is missing.
 */
export declare function matchImages(body: unknown, blobText?: string): ImageMatch;
