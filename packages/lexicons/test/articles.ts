// Articles for the tests of the rules.
import { jsonToLex } from '@atproto/lex';
import * as images from '../src/generated/org/example/content/images.defs.js';

const cids = {
  one: 'bafkreibme22gw2h7y2h7tg2fhqotaqjucnbc24deqo72b6mkl2egezxhvy',
  two: 'bafkreifjjcie6lypi6ny7amxnfftagclbuxndqonfipmb64f2km2devei4',
};
export type Photo = keyof typeof cids;

export const address = (photo: Photo) =>
  `https://pds.example/xrpc/com.atproto.sync.getBlob?did=did:plc:ana&cid=${cids[photo]}`;

export const jsonBlob = (photo: Photo, mimeType = 'image/jpeg') => ({
  $type: 'blob',
  ref: { $link: cids[photo] },
  mimeType,
  size: 1000,
});

/** Decoded, as the rules and validators take it. */
export const blob = (photo: Photo, mimeType?: string) => jsonToLex(jsonBlob(photo, mimeType));

export const item = (photo: Photo, more: object = {}) => ({
  src: address(photo),
  image: blob(photo),
  ...more,
});

export const body = (markdown: string, items: unknown[] = []) => ({
  $type: 'at.markpub.markdown',
  text: { $type: 'at.markpub.text', markdown },
  frontMatter: [{ $type: images.$type, items }],
});

export const twoImages = `# Hello\n\n![one](${address('one')})\n\n![two](${address('two')})\n`;

export const article = (more: object = {}) => ({
  $type: 'site.standard.document',
  site: 'at://did:plc:ana/site.standard.publication/3lab2c',
  path: '/hello',
  title: 'Hello',
  description: 'A greeting.',
  publishedAt: '2026-12-23T10:00:00Z',
  coverImage: blob('one'),
  content: body(twoImages, [item('one'), item('two')]),
  ...more,
});
