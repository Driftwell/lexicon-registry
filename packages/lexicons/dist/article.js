import * as markpub from './generated/at/markpub/markdown.defs.js';
import { blobCid, imageAddresses, isFields, readBody, shownText } from './markpub.js';
/** What counts as the content of an article, in a form that can be compared. */
function counted(article, blobText) {
    const content = article.content;
    if (!isFields(content) || content['$type'] !== markpub.$type) {
        throw new TypeError(`only articles with a ${markpub.$type} body can be compared`);
    }
    const body = readBody(content);
    const items = body.imageObjects
        .flatMap((object) => (Array.isArray(object['items']) ? object['items'] : []))
        .filter(isFields);
    const images = imageAddresses(shownText(body, blobText)).map((address) => [
        address,
        items
            .filter((item) => item['src'] === address && item['image'] !== undefined)
            .map((item) => blobCid(item['image'])),
    ]);
    return JSON.stringify([
        article.title,
        article.description ?? '',
        body.markdown,
        body.textBlob ?? null,
        article.coverImage === undefined ? null : blobCid(article.coverImage),
        images,
    ]);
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
export function isArticleModified(original, copy, texts = {}) {
    return counted(original, texts.original) !== counted(copy, texts.copy);
}
