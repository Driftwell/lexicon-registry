// Renders our own documents. Raw HTML in them is shown as text.
import { posix } from 'node:path';
import MarkdownIt from 'markdown-it';

/** The documents in `docs/` that the site serves. `spec.md` is left out. */
export const DOCUMENTS = [
  'public-records',
  'images',
  'address-proof',
  'entity-uri',
  'registry-queries',
  'service-listing',
  'vouches',
  'layer-records',
  'layer-methods',
  'files',
  'move',
  'signed-copies',
  'mail-records',
  'inbox',
  'connect',
  'conventions',
  'reuse',
] as const;

export type DocumentName = (typeof DOCUMENTS)[number];

export const isDocument = (name: string): name is DocumentName =>
  (DOCUMENTS as readonly string[]).includes(name);

/** The anchor that GitHub gives a heading, so that links between documents work. */
export const slug = (heading: string): string =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .replaceAll(' ', '-');

function target(href: string, from: DocumentName, repositoryUrl: string, ownPage: boolean): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return href;
  const [path = '', anchor] = href.split('#', 2);
  const hash = anchor === undefined ? '' : `#${anchor}`;
  if (path === '') return ownPage ? hash : `/docs/${from}${hash}`;
  const file = posix.normalize(posix.join('docs', path));
  const name = /^docs\/([^/]+)\.md$/.exec(file)?.[1];
  if (name !== undefined && isDocument(name)) return `/docs/${name}${hash}`;
  return `${repositoryUrl}/blob/main/${file.replace(/^(\.\.\/)+/, '')}${hash}`;
}

/**
 * HTML of a whole document, or of parts of it on another page (`ownPage` false).
 */
export function renderMarkdown(
  text: string,
  from: DocumentName,
  repositoryUrl: string,
  ownPage: boolean,
): string {
  const markdown = new MarkdownIt({ html: false }).disable('image');

  markdown.core.ruler.push('site', (state) => {
    state.tokens.forEach((token, index) => {
      if (token.type === 'heading_open') {
        const title = state.tokens[index + 1]?.children ?? [];
        if (ownPage) token.attrSet('id', slug(title.map((child) => child.content).join('')));
        // A type page has its own h1 and h2 above the rules.
        else {
          const level = Math.min(Number(token.tag.slice(1)) + 1, 6);
          token.tag = `h${level}`;
          const close = state.tokens[index + 2];
          if (close) close.tag = token.tag;
        }
      }
      for (const child of token.children ?? []) {
        const href = child.type === 'link_open' ? child.attrGet('href') : null;
        if (href !== null) {
          child.attrSet('href', target(String(href), from, repositoryUrl, ownPage));
        }
      }
    });
  });

  // Wide tables and code scroll on their own, and can be scrolled by keyboard.
  const { fence, code_block: codeBlock } = markdown.renderer.rules;
  markdown.renderer.rules.table_open = () =>
    '<div class="scroll" tabindex="0" role="group" aria-label="Table"><table>\n';
  markdown.renderer.rules.table_close = () => '</table></div>\n';
  for (const [name, rule] of [
    ['fence', fence],
    ['code_block', codeBlock],
  ] as const) {
    markdown.renderer.rules[name] = (...args) =>
      `<div class="scroll" tabindex="0" role="group" aria-label="Code">${rule?.(...args)}</div>\n`;
  }

  return markdown.render(text);
}
