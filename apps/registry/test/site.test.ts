import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DOCUMENTS } from '../src/markdown.ts';
import { app, contentWithPublishedType, ourType, root } from './helpers.ts';

const site = app();
const get = async (path: string) => {
  const response = await site.request(path);
  return { response, status: response.status, text: await response.text() };
};

describe('pages of our Lexicons', () => {
  it('lists them and sends the security headers', async () => {
    const { response, text } = await get('/');
    expect(text).toContain(`href="/lexicons/${ourType('license.statement')}"`);
    expect(response.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(response.headers.get('referrer-policy')).toBe('no-referrer');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('set-cookie')).toBeNull();
    expect((await get('/style.css')).status).toBe(200);
  });

  it('shows an unpublished type', async () => {
    const { status, text } = await get(`/lexicons/${ourType('license.statement')}`);
    expect(status).toBe(200);
    for (const part of [
      'How others may reuse',
      'ready',
      'subject',
      'attribution',
      'createdAt',
      'in the same account as the subject',
      'LicenseRef-AllRightsReserved',
      'subject-without-cid.json',
      '0.1.0',
      'not published yet',
      'pnpm add',
    ]) {
      expect(text).toContain(part);
    }
    expect(text).not.toContain('lex install');
  });

  it('shows a published type, and HTML in its schema as text', async () => {
    const added = contentWithPublishedType();
    const response = await app({ CONTENT_ROOT: added.folder }).request(`/lexicons/${added.nsid}`);
    const text = await response.text();
    expect(text).toContain(added.published.uri);
    expect(text).toContain(added.published.cid);
    expect(text).toContain(`lex install ${added.nsid}`);
    expect(text).not.toContain('not published yet');
    expect(text).toContain('&lt;script&gt;');
    expect(text).not.toContain('<script>');
    expect(text).not.toContain('<img');
  });

  it('shows a query with its fields and rules', async () => {
    const { status, text } = await get(`/lexicons/${ourType('registry.getEditors')}`);
    expect(status).toBe(200);
    for (const part of ['Parameters', 'uris', 'Output', 'Rules for callers']) {
      expect(text).toContain(part);
    }
    const document = await get('/docs/registry-queries');
    expect(document.status).toBe(200);
    expect(document.text).toContain('compare bundle CIDs');
  });

  it('shows the item reference with the rules of addresses', async () => {
    const { status, text } = await get(`/lexicons/${ourType('layer.defs')}`);
    expect(status).toBe(200);
    for (const part of ['itemRef', 'No private addresses in public records', 'isItemUri']) {
      expect(text).toContain(part);
    }
    const document = await get('/docs/entity-uri');
    expect(document.status).toBe(200);
    expect(document.text).toContain('Address of a private item');
  });

  it('shows a vouch query with the rules of vouches', async () => {
    const { status, text } = await get(`/lexicons/${ourType('vouch.getPaths')}`);
    expect(status).toBe(200);
    for (const part of ['Who may ask', 'TemporarilyUnavailable', 'Which vouches count']) {
      expect(text).toContain(part);
    }
    const document = await get('/docs/vouches');
    expect(document.status).toBe(200);
    expect(document.text).toContain('Count each voucher once');
  });

  it('shows a grant with the rules of layer records', async () => {
    const { status, text } = await get(`/lexicons/${ourType('layer.grant')}`);
    expect(status).toBe(200);
    for (const part of ['What a grant allows', 'Waiting for confirmation', 'Protected types']) {
      expect(text).toContain(part);
    }
    const document = await get('/docs/layer-records');
    expect(document.status).toBe(200);
    expect(document.text).toContain('Records that hold no content');
  });

  it('shows the service record with its proof rules', async () => {
    const { status, text } = await get(`/lexicons/${ourType('registry.service')}`);
    expect(status).toBe(200);
    for (const part of ['Proof', 'without redirecting to another host', '/.well-known/']) {
      expect(text).toContain(part);
    }
    const document = await get('/docs/service-listing');
    expect(document.status).toBe(200);
    expect(document.text).toContain('Layer services');
  });

  it('shows the move method with its rules', async () => {
    const { status, text } = await get(`/lexicons/${ourType('layer.confirmMove')}`);
    expect(status).toBe(200);
    for (const part of ['The hold', 'Finding the old server', 'MOVE_SCOPE']) {
      expect(text).toContain(part);
    }
    const document = await get('/docs/move');
    expect(document.status).toBe(200);
    expect(document.text).toContain('Never log');
  });

  it('answers 404 for an unknown type', async () => {
    expect((await get('/lexicons/com.other.thing')).status).toBe(404);
  });
});

describe('documents and "Before you create"', () => {
  it.each(DOCUMENTS)('renders %s', async (name) => {
    const { status, text } = await get(`/docs/${name}`);
    const title = /^# (.+)$/m.exec(readFileSync(join(root, 'docs', `${name}.md`), 'utf8'))?.[1];
    expect(status).toBe(200);
    expect(text).toContain(`<h1`);
    expect(text).toContain(title);
  });

  it('keeps links between served documents on the site', async () => {
    const { text } = await get('/docs/public-records');
    expect(text).toContain('href="/docs/images"');
    expect(text).toContain('href="#license-values"');
    expect(text).toContain('id="license-values"');
  });

  it('does not serve the spec, and links to it in the repository', async () => {
    expect((await get('/docs/spec')).status).toBe(404);
    expect((await get('/docs/spec.md')).status).toBe(404);
    const { text } = await get('/docs/public-records');
    expect(text).toContain(
      'href="https://github.com/Driftwell/lexicon-registry/blob/main/docs/spec.md"',
    );
    expect(text).not.toContain('href="/docs/spec');
  });

  it('gives the steps and a search box', async () => {
    const { text } = await get('/before-you-create');
    for (const part of ['Search.', 'Prefer reuse.', 'optional fields', 'publish it', 'name="q"']) {
      expect(text).toContain(part);
    }
  });
});

describe('the search page without the network', () => {
  it('shows our matches for "license" with publisher mark and source', async () => {
    const { text } = await get('/search?q=license');
    expect(text.indexOf(ourType('license.statement'))).toBeLessThan(
      text.indexOf(ourType('license.copy')),
    );
    expect(text).toContain('<strong>no</strong>');
    expect(text).toContain('/blob/main/lexicons/');
    expect(text).toContain('Network search is off');
    expect(text).not.toContain('sent to Lexicon Garden');
  });

  it('shows only the form for an empty query', async () => {
    const { status, text } = await get('/search?q=%20');
    expect(status).toBe(200);
    expect(text).not.toContain('Results');
  });

  it('says when there are no matches, and escapes the query', async () => {
    const { text } = await get(`/search?q=${encodeURIComponent('"><script>')}`);
    expect(text).toContain('No matches.');
    expect(text).not.toContain('<script>');
  });

  it('refuses a query that is too long', async () => {
    expect((await get(`/search?q=${'a'.repeat(257)}`)).status).toBe(400);
  });
});
