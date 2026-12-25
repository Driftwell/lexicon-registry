import * as images from './generated/org/example/content/images.defs.js';
import { isHttpsUrl } from './https.js';
import { imageAddresses, isFields, readBody, shownText } from './markpub.js';
/**
 * Matches the images that a Markdown body shows with the items of its images
 * objects, by the exact address. Loads nothing and changes nothing.
 *
 * @param body A decoded `at.markpub.markdown` value: blobs as `jsonToLex` or an
 *   atproto client gives them, not in their JSON form.
 * @param blobText The text of `textBlob`, when the body has one.
 * @throws {TypeError} When the value is not a Markpub body, or the text is missing.
 */
export function matchImages(body, blobText) {
    const read = readBody(body);
    const addresses = imageAddresses(shownText(read, blobText));
    const result = { matched: [], unusedItems: [], unmatchedImages: [], problems: [] };
    const seen = new Set();
    const matched = new Set();
    for (const object of read.imageObjects) {
        const items = object['items'];
        // The most that the schema allows.
        if (!Array.isArray(items) || items.length > 100) {
            result.problems.push({ problem: 'invalid-object', value: object });
        }
        for (const value of Array.isArray(items) ? items : []) {
            const src = isFields(value) && typeof value['src'] === 'string' ? value['src'] : undefined;
            const problem = (name) => result.problems.push({ problem: name, ...(src === undefined ? {} : { src }), value });
            const item = images.item.safeValidate(value);
            if (!item.success)
                problem('invalid-item');
            if (src === undefined)
                continue;
            if (seen.has(src))
                problem('repeated-src');
            seen.add(src);
            const https = isHttpsUrl(src);
            if (!https)
                problem('not-https');
            if (!addresses.includes(src))
                result.unusedItems.push(value);
            else if (item.success && https && !matched.has(src)) {
                matched.add(src);
                // The item as it is in the record, with any fields that we do not know.
                result.matched.push({ src, item: value });
            }
        }
    }
    result.unmatchedImages = addresses.filter((address) => !seen.has(address));
    return result;
}
