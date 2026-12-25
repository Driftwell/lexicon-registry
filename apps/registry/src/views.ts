// The pages. `html` escapes every value; only our own rendered Markdown is raw.
import { html, raw } from 'hono/html';
import type { Content, OurType } from './content.ts';
import { definitions, descriptionOf, kindOf, type Json } from './lexicon.ts';
import type { NetworkState, Result } from './results.ts';
import { MAX_QUERY } from './search.ts';
import type { Resolved } from './source.ts';

type Html = ReturnType<typeof html>;

const MAX_JSON = 100_000;

export interface Site {
  repositoryUrl: string;
  networkSearch: boolean;
}

export function layout(title: string, body: Html): Html {
  return html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${title} - Lexicon registry</title>
        <link rel="icon" href="data:," />
        <link rel="stylesheet" href="/style.css" />
      </head>
      <body>
        <a class="skip" href="#content">Skip to content</a>
        <header>
          <nav aria-label="Main">
            <ul>
              <li><a href="/">Our Lexicons</a></li>
              <li><a href="/search">Search</a></li>
              <li><a href="/before-you-create">Before you create</a></li>
            </ul>
          </nav>
        </header>
        <main id="content">${body}</main>
      </body>
    </html>`;
}

const searchForm = (query = '') =>
  html`<form action="/search" method="get" role="search">
    <label for="q">Search Lexicons by name or description</label>
    <input id="q" name="q" type="search" value="${query}" maxlength="${MAX_QUERY}" required />
    <button type="submit">Search</button>
  </form>`;

const scroll = (label: string, content: Html) =>
  html`<div class="scroll" tabindex="0" role="group" aria-label="${label}">${content}</div>`;

const code = (label: string, text: string) => scroll(label, html`<pre><code>${text}</code></pre>`);

const json = (label: string, value: unknown) => {
  const text = JSON.stringify(value, null, 2);
  return code(label, text.length > MAX_JSON ? `${text.slice(0, MAX_JSON)}\n(cut off)` : text);
};

function schemaSections(schema: Json): Html[] {
  return definitions(schema).map(
    (def) =>
      html`<h3>Definition <code>${def.name}</code></h3>
        <p>
          Type:
          ${def.type}${def.key ? html`, key: <code>${def.key}</code>` : ''}${
            def.limits.length ? `; ${def.limits.join('; ')}` : ''
          }
        </p>
        ${def.description ? html`<p>${def.description}</p>` : ''}
        ${def.groups.map((group) =>
          group.fields.length === 0
            ? html`<p>${group.title}</p>`
            : scroll(
                `${group.title} of ${def.name}`,
                html`<table>
                  <caption>
                    ${group.title}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Type</th>
                      <th scope="col">Required</th>
                      <th scope="col">Limits</th>
                      <th scope="col">Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${group.fields.map(
                      (field) =>
                        html`<tr>
                          <th scope="row"><code>${field.name}</code></th>
                          <td>${field.type}</td>
                          <td>${field.required ? 'yes' : 'no'}</td>
                          <td>${field.limits.join('; ')}</td>
                          <td>${field.description}</td>
                        </tr>`,
                    )}
                  </tbody>
                </table>`,
              ),
        )}`,
  );
}

export function homePage(content: Content): Html {
  return layout(
    'Our Lexicons',
    html`<h1>Lexicon registry</h1>
      <p>See what exists before you define a new type.</p>
      ${searchForm()}
      <h2>Our Lexicons</h2>
      <ul class="results">
        ${[...content.types.values()].map(
          (type) =>
            html`<li>
              <a href="/lexicons/${type.nsid}">${type.nsid}</a> (${type.kind}, ${type.state})<br />
              ${type.title}
            </li>`,
        )}
      </ul>
      <h2>Rules and formats</h2>
      <ul>
        ${[...content.documents].map(
          ([name, document]) => html`<li><a href="/docs/${name}">${document.title}</a></li>`,
        )}
      </ul>`,
  );
}

/** The command that installs the types package from a commit of the repository. */
function packageCommand(repositoryUrl: string): string {
  const github = /^https:\/\/github\.com\/([^/]+\/[^/]+?)(?:\.git)?$/.exec(repositoryUrl)?.[1];
  const source = github ? `github:${github}` : `git+${repositoryUrl}`;
  return `pnpm add "${source}#<commit>&path:/packages/lexicons"`;
}

export function typePage(type: OurType, site: Site): Html {
  return layout(
    type.nsid,
    html`<h1>${type.nsid}</h1>
      <p>${type.description}</p>
      <p>State: <strong>${type.state}</strong>. Kind: ${type.kind}.</p>
      <p>
        <a href="${site.repositoryUrl}/blob/main/${type.path}">Source file</a>.
        <a href="/search?q=${encodeURIComponent(type.title || type.nsid)}"
          >Search for similar Lexicons</a
        >.
      </p>

      <h2>How to get it</h2>
      ${
        type.published
          ? html`<p>
                URI: <code>${type.published.uri}</code><br />
                CID: <code>${type.published.cid}</code>
              </p>
              ${code('Install command', `lex install ${type.nsid}`)}`
          : html`<p>
                This type is not published yet. Install the types package from the repository, with
                a full commit hash in place of <code>&lt;commit&gt;</code>:
              </p>
              ${code('Install command', packageCommand(site.repositoryUrl))}`
      }

      <h2>Fields</h2>
      ${schemaSections(type.schema)}

      <h2>Rules the schema cannot express</h2>
      ${
        type.rules.html
          ? html`${raw(type.rules.html)}
              <p><a href="/docs/${type.rules.document}">The whole document</a></p>`
          : html`<p>None are written down.</p>`
      }

      <h2>Examples</h2>
      ${type.examples.length === 0 ? html`<p>None.</p>` : ''}
      ${type.examples.map(
        (example) =>
          html`<h3>${example.valid ? 'Valid' : 'Invalid'}: <code>${example.file}</code></h3>
            ${code(`Example ${example.file}`, example.json)}`,
      )}

      <h2>Version history</h2>
      ${type.history.length === 0 ? html`<p>No entry in the changelog.</p>` : ''}
      ${type.history.map(
        (entry) =>
          html`<h3>${entry.version}</h3>
            ${raw(entry.html)}`,
      )}

      <h2>JSON</h2>
      ${json('Lexicon JSON', type.schema)}`,
  );
}

export function networkPage(nsid: string, resolved: Resolved): Html {
  return layout(
    nsid,
    html`<h1>${nsid}</h1>
      <p class="note">
        From the network, published by the DNS authority of its name. It is not ours, and its text
        is its publisher's.
      </p>
      <p>${descriptionOf(resolved.schema)}</p>
      <p>Kind: ${kindOf(resolved.schema)}.</p>
      <p>URI: <code>${resolved.uri}</code><br />CID: <code>${resolved.cid}</code></p>
      <p>
        <a href="https://lexicon.garden/lexicon/${resolved.uri.split('/')[2]}/${nsid}"
          >Source at Lexicon Garden</a
        >
      </p>
      <h2>Fields</h2>
      ${schemaSections(resolved.schema)}
      <h2>JSON</h2>
      ${json('Lexicon JSON', resolved.schema)}`,
  );
}

const NOTES: Record<NetworkState, string> = {
  ok: '',
  off: 'Only our Lexicons were searched. Network search is off.',
  unavailable: 'Network results are missing: the network source did not answer properly.',
  skipped: 'Only our Lexicons were searched. The network takes 2 characters or more.',
};

export function searchPage(
  query: string,
  found: { results: Result[]; network: NetworkState } | undefined,
  site: Site,
): Html {
  const item = (result: Result) =>
    html`<li>
      <a href="${result.links.page ?? result.links.source}">${result.nsid}</a> (${result.kind},
      ${result.origin === 'ours' ? 'ours' : 'network'})<br />
      ${result.description ? html`${result.description}<br />` : ''} Published by its DNS authority:
      <strong>${result.publishedByAuthority ? 'yes' : 'no'}</strong>.
      <a href="${result.links.source}">Source<span class="skip"> of ${result.nsid}</span></a>
    </li>`;

  return layout(
    query ? `Search: ${query}` : 'Search',
    html`<h1>Search</h1>
      ${searchForm(query)}
      ${
        site.networkSearch
          ? html`<p>Your search text is sent to Lexicon Garden to search the network.</p>`
          : ''
      }
      ${
        found
          ? html`${found.network === 'ok' ? '' : html`<p class="note">${NOTES[found.network]}</p>`}
              <h2>Results</h2>
              ${
                found.results.length === 0
                  ? html`<p>No matches.</p>`
                  : html`<ol class="results">
                      ${found.results.map(item)}
                    </ol>`
              }`
          : ''
      }`,
  );
}

export function beforePage(): Html {
  return layout(
    'Before you create',
    html`<h1>Before you create a type</h1>
      <ol>
        <li><strong>Search.</strong> Look for a Lexicon that already does what you need.</li>
        <li><strong>Prefer reuse.</strong> Use a published Lexicon as it is, if it fits.</li>
        <li>
          <strong>Extend only your own.</strong> Add optional fields to an existing Lexicon only if
          you own it.
        </li>
        <li>
          <strong>Else define a new one, and publish it</strong>, so that others can reuse it.
        </li>
      </ol>
      ${searchForm()}
      <p><a href="/docs/reuse">What we reviewed before defining our types</a>.</p>`,
  );
}

export function documentPage(document: { title: string; html: string }): Html {
  return layout(document.title, html`${raw(document.html)}`);
}

export function messagePage(title: string, message: string): Html {
  return layout(
    title,
    html`<h1>${title}</h1>
      <p>${message}</p>`,
  );
}
