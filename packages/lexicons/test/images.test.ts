import { describe, expect, it } from 'vitest';
import * as document from '../src/generated/site/standard/document.defs.js';
import { matchImages } from '../src/images.js';
import { address, article, blob, body, item, twoImages } from './articles.js';

const one = address('one');
const problems = (value: unknown, blobText?: string) =>
  matchImages(value, blobText).problems.map(({ problem }) => problem);

describe('matching images to items', () => {
  it('matches both images of an article that stays a valid document', () => {
    const record = article();
    expect(document.main.safeValidate(record).success).toBe(true);

    const result = matchImages(record.content);
    expect(result.matched.map(({ src }) => src)).toEqual([one, address('two')]);
    expect(result).toMatchObject({ unusedItems: [], unmatchedImages: [], problems: [] });
  });

  it.each([
    ['nowhere in the text', 'No image.'],
    ['only in a code block', `\`\`\`\n![one](${one})\n\`\`\``],
    ['only in code in a line', `\`![one](${one})\``],
    ['only in a plain link', `[one](${one})`],
    ['only in escaped syntax', `\\![one](${one})`],
    ['only in raw HTML', `<img src="${one}">`],
  ])('reports an item whose image is %s', (_case, markdown) => {
    const result = matchImages(body(markdown, [item('one')]));
    expect(result.unusedItems).toEqual([item('one')]);
    expect(result.matched).toEqual([]);
  });

  it.each([
    ['a reference image', `![one][a]\n\n[a]: ${one}`],
    ['a collapsed reference', `![one][]\n\n[one]: ${one}`],
    ['an image in a table', `| a |\n| - |\n| ![one](${one}) |`],
    ['an image shown twice', `![a](${one}) ![b](${one})`],
    ['an escaped ampersand', `![one](${one.replace('&', '&amp;')})`],
  ])('matches %s', (_case, markdown) => {
    const result = matchImages(body(markdown, [item('one')]));
    expect(result.matched.map(({ src }) => src)).toEqual([one]);
    expect(result.unmatchedImages).toEqual([]);
  });

  it('reports an external image as without an item, and not as a problem', () => {
    const result = matchImages(body('![cat](https://pictures.example/cat.png)'));
    expect(result.unmatchedImages).toEqual(['https://pictures.example/cat.png']);
    expect(result.problems).toEqual([]);
  });

  it('compares addresses without normalizing them', () => {
    const result = matchImages(body(`![one](${one.replace('pds.', 'PDS.')})`, [item('one')]));
    expect(result.matched).toEqual([]);
    expect(result.unusedItems).toHaveLength(1);
  });

  it.each([
    ['an SVG blob', item('one', { image: blob('one', 'image/svg+xml') })],
    ['no blob', { src: one }],
    ['a bad aspect ratio', item('one', { aspectRatio: { width: 0, height: 1 } })],
  ])('reports an item with %s as invalid, and keeps the others', (_case, bad) => {
    const result = matchImages(body(twoImages, [bad, item('two')]));
    expect(result.problems).toEqual([{ problem: 'invalid-item', src: one, value: bad }]);
    expect(result.matched.map(({ src }) => src)).toEqual([address('two')]);
  });

  it('reports a repeated src and matches the first item', () => {
    const second = item('one', { image: blob('two') });
    const result = matchImages(body(`![one](${one})`, [item('one'), second]));
    expect(result.matched).toEqual([{ src: one, item: item('one') }]);
    expect(result.problems).toEqual([{ problem: 'repeated-src', src: one, value: second }]);
  });

  it('reports a src that is not https:', () => {
    const src = 'http://pictures.example/cat.png';
    const result = matchImages(body(`![cat](${src})`, [item('one', { src })]));
    expect(result.problems.map(({ problem }) => problem)).toEqual(['not-https']);
    expect(result.matched).toEqual([]);
    expect(result.unusedItems).toEqual([]);
  });

  it('reports an images object without a list, or with too long a one', () => {
    const value = body('');
    value.frontMatter = [{ $type: value.frontMatter[0]?.$type ?? '', items: undefined as never }];
    expect(problems(value)).toEqual(['invalid-object']);

    const many = Array.from({ length: 101 }, (_, n) => item('one', { src: `${one}&n=${n}` }));
    expect(problems(body('', many))).toEqual(['invalid-object']);
  });

  it('accepts entries and fields that it does not know, and changes nothing', () => {
    const value = body(`![one](${one})`, [item('one', { credit: 'Ben' })]);
    value.frontMatter.unshift({ $type: 'net.sample.meta', items: [] });
    const before = structuredClone(value.frontMatter.map((entry) => entry.$type));

    const result = matchImages(value);
    expect(result.problems).toEqual([]);
    expect(result.matched[0]?.item).toHaveProperty('credit', 'Ben');
    expect(value.frontMatter.map((entry) => entry.$type)).toEqual(before);
  });

  it('reads the text of a textBlob that the caller passes', () => {
    const value = body('preview', [item('one')]);
    value.text = { ...value.text, textBlob: blob('two', 'text/markdown') } as typeof value.text;
    expect(matchImages(value, `![one](${one})`).matched).toHaveLength(1);
    expect(() => matchImages(value)).toThrow(TypeError);
  });

  it('refuses a value that is not a Markpub body', () => {
    expect(() => matchImages({ $type: 'net.sample.html' })).toThrow(TypeError);
  });
});
