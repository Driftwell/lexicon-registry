import { describe, expect, it } from 'vitest';
import { isArticleModified } from '../src/article.js';
import { address, article, blob, body, item, jsonBlob, twoImages } from './articles.js';

const items = [item('one'), item('two')];

describe('the comparison of two articles', () => {
  it('ignores the fields that differ in a copy', () => {
    const copy = article({
      site: 'https://other.example',
      path: '/copy',
      publishedAt: '2027-01-01T00:00:00Z',
      updatedAt: '2027-01-02T00:00:00Z',
      tags: ['copy'],
      textContent: 'Hello',
    });
    expect(isArticleModified(article(), copy)).toBe(false);
  });

  it('takes a missing description as an empty one', () => {
    const none = article({ description: undefined });
    expect(isArticleModified(none, article({ description: '' }))).toBe(false);
  });

  it('ignores items that the text does not show', () => {
    const fewer = article({ content: body(twoImages.replace(/!\[two.*/, ''), [item('one')]) });
    const more = article({ content: body(twoImages.replace(/!\[two.*/, ''), items) });
    expect(isArticleModified(fewer, more)).toBe(false);
  });

  it('reads blobs in their JSON form too', () => {
    const json = article({
      coverImage: jsonBlob('one'),
      content: body(
        twoImages,
        items.map((each, index) => ({ ...each, image: jsonBlob(index === 0 ? 'one' : 'two') })),
      ),
    });
    expect(isArticleModified(article(), json)).toBe(false);
  });

  it.each([
    ['title', { title: 'Hallo' }],
    ['description', { description: 'Another.' }],
    ['Markdown text', { content: body(`${twoImages}More.\n`, items) }],
    ['cover image', { coverImage: blob('two') }],
    ['missing cover image', { coverImage: undefined }],
    [
      'blob behind a shown image',
      { content: body(twoImages, [item('one'), item('two', { image: blob('one') })]) },
    ],
    ['missing item of a shown image', { content: body(twoImages, [item('one')]) }],
  ])('counts a changed %s', (_case, change) => {
    expect(isArticleModified(article(), article(change))).toBe(true);
  });

  it.each([
    ['no body', undefined],
    ['another body format', { $type: 'net.sample.html', html: '<p>Hello</p>' }],
    ['a body without text', { $type: 'at.markpub.markdown' }],
  ])('refuses to answer for %s', (_case, content) => {
    expect(() => isArticleModified(article(), article({ content }))).toThrow(TypeError);
    expect(() => isArticleModified(article({ content }), article())).toThrow(TypeError);
  });

  it('takes the text of a textBlob from the caller', () => {
    const inBlob = (photo: 'one' | 'two') =>
      article({
        content: {
          ...body('preview', items),
          text: { markdown: 'preview', textBlob: blob(photo, 'text/markdown') },
        },
      });
    const texts = { original: twoImages, copy: twoImages };

    expect(isArticleModified(inBlob('one'), inBlob('one'), texts)).toBe(false);
    expect(isArticleModified(inBlob('one'), inBlob('two'), texts)).toBe(true);
    expect(() => isArticleModified(inBlob('one'), inBlob('one'))).toThrow(TypeError);
  });

  it('counts the blob of a reference image', () => {
    const markdown = `![one][a]\n\n[a]: ${address('one')}\n`;
    const original = article({ content: body(markdown, [item('one')]) });
    const changed = article({ content: body(markdown, [item('one', { image: blob('two') })]) });
    expect(isArticleModified(original, changed)).toBe(true);
  });
});
