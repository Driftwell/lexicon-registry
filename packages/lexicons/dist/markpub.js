// Reading the parts of an `at.markpub.markdown` body that the rules need.
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { gfm } from 'micromark-extension-gfm';
import * as markpub from './generated/at/markpub/markdown.defs.js';
import * as images from './generated/org/example/content/images.defs.js';
export function isFields(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
/** The CID of a blob reference, in its decoded or its JSON form. */
export function blobCid(blob) {
    const ref = isFields(blob) ? blob['ref'] : undefined;
    if (isFields(ref)) {
        const cid = typeof ref['$link'] === 'string' ? ref['$link'] : String(ref);
        if (/^[a-z0-9]+$/i.test(cid))
            return cid;
    }
    throw new TypeError('not a blob reference');
}
/** @throws {TypeError} When the value is not a Markpub body. */
export function readBody(body) {
    const text = isFields(body) ? body['text'] : undefined;
    if (!isFields(body) ||
        (body['$type'] !== undefined && body['$type'] !== markpub.$type) ||
        !isFields(text) ||
        typeof text['markdown'] !== 'string') {
        throw new TypeError(`not a ${markpub.$type} body`);
    }
    const frontMatter = Array.isArray(body['frontMatter']) ? body['frontMatter'] : [];
    return {
        markdown: text['markdown'],
        textBlob: text['textBlob'] === undefined ? undefined : blobCid(text['textBlob']),
        imageObjects: frontMatter.filter((entry) => isFields(entry) && entry['$type'] === images.$type),
    };
}
/**
 * The text that is shown. A text blob replaces `markdown`, so its content has to
 * be passed in: nothing is loaded here.
 */
export function shownText(body, blobText) {
    if (body.textBlob === undefined)
        return body.markdown;
    if (blobText === undefined) {
        throw new TypeError('the body has a textBlob: pass its text');
    }
    return blobText;
}
/** The address of every image that the Markdown shows, each once, in order. */
export function imageAddresses(markdown) {
    const tree = fromMarkdown(markdown, {
        extensions: [gfm()],
        mdastExtensions: [gfmFromMarkdown()],
    });
    const definitions = new Map();
    const shown = [];
    // A stack, not recursion: deeply nested text must not overflow.
    const stack = [tree];
    for (let node = stack.pop(); node; node = stack.pop()) {
        if (node.type === 'image' || node.type === 'imageReference')
            shown.push(node);
        // The first definition of a label wins.
        if (node.type === 'definition' && !definitions.has(node.identifier ?? '')) {
            definitions.set(node.identifier ?? '', node.url ?? '');
        }
        for (const child of [...(node.children ?? [])].reverse())
            stack.push(child);
    }
    const addresses = shown.map((node) => node.type === 'image' ? node.url : definitions.get(node.identifier ?? ''));
    return [...new Set(addresses.filter((address) => address !== undefined))];
}
