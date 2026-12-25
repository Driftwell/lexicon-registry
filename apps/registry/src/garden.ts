// Lexicon Garden as a network source. Search uses the `search_lexicons` tool of
// its MCP endpoint, the public way to search by description; it answers in
// Markdown. Resolving uses `com.atproto.lexicon.resolveLexicon`.
import { isObject } from './lexicon.ts';
import { isNsid, Unavailable, type Found, type NetworkSource } from './source.ts';

/** Sends a request and returns the status and the whole body as text. */
export type Request = (
  url: string,
  init?: RequestInit,
) => Promise<{ status: number; body: string }>;

const LIMIT = 20;
/** Far deeper than a real Lexicon nests, and shallow enough to write out as JSON. */
const MAX_DEPTH = 32;
const DID = 'did:[a-z]+:[A-Za-z0-9._%-]+(?::[A-Za-z0-9._%-]+)*';
const URI_LINE = new RegExp(
  `^ {3}(at://${DID}/com\\.atproto\\.lexicon\\.schema/([A-Za-z0-9.-]+))$`,
);
const HEADER = /^(\d+)\. `([A-Za-z0-9.-]+)` \(([a-z-]+)\)$/;

const unreadable = () => new Unavailable('unreadable answer');

const parseJson = (body: string): unknown => {
  try {
    return JSON.parse(body);
  } catch {
    throw unreadable();
  }
};

/** Whether objects and arrays nest deeper than the limit. It does not recurse. */
function nestsTooDeep(value: unknown): boolean {
  const open = [{ value, depth: 1 }];
  for (let next = open.pop(); next; next = open.pop()) {
    if (typeof next.value !== 'object' || next.value === null) continue;
    if (next.depth > MAX_DEPTH) return true;
    for (const child of Object.values(next.value)) {
      open.push({ value: child, depth: next.depth + 1 });
    }
  }
  return false;
}

/**
 * Reads the Markdown of a search answer. An item is a numbered header, any number
 * of summary lines and its AT-URI. The summary is the publisher's text and may
 * hold line breaks, so it could imitate an item. In the answer limited to DNS
 * authorities (`onePerName`) each name occurs once, and any imitation makes a
 * name or a URI occur twice, so such an answer is refused.
 */
export function parseSearch(text: string, onePerName: boolean): Omit<Found, 'authoritative'>[] {
  if (!text.startsWith('# Lexicon search: ') || !text.includes('\nMode: keyword\n')) {
    throw unreadable();
  }
  const tag = /^CRITICAL: [^\n]*?<(tag-[0-9A-Za-z]+)>/m.exec(text);
  if (!tag) {
    if (text.includes('\nNo lexicons matched.')) return [];
    throw unreadable();
  }
  const start = tag.index + tag[0].length;
  const end = text.lastIndexOf(`</${tag[1]}>`);
  if (end < start) throw unreadable();
  const lines = text.slice(start, end).replace(/\n+$/, '').split('\n');

  const items: Omit<Found, 'authoritative'>[] = [];
  let index = 0;
  while (index < lines.length) {
    const header = HEADER.exec(lines[index] ?? '');
    const [, number, nsid = '', kind = ''] = header ?? [];
    if (Number(number) !== items.length + 1 || !isNsid(nsid)) throw unreadable();
    const summary: string[] = [];
    let uri: RegExpExecArray | null = null;
    for (index += 1; index < lines.length && !uri; index += 1) {
      const line = lines[index] ?? '';
      uri = URI_LINE.exec(line);
      if (!uri) summary.push(line);
    }
    if (!uri || uri[2] !== nsid) throw unreadable();
    items.push({
      nsid,
      kind,
      summary: summary.join(' ').replace(/\s+/g, ' ').trim(),
      uri: uri[1] ?? '',
    });
  }

  const unique = (values: string[]) => new Set(values).size === values.length;
  if (
    items.length === 0 ||
    items.length > LIMIT ||
    !unique(items.map((item) => item.uri)) ||
    (onePerName && !unique(items.map((item) => item.nsid)))
  ) {
    throw unreadable();
  }
  return items;
}

export function gardenSource(baseUrl: string, request: Request): NetworkSource {
  async function searchOnce(query: string, everyone: boolean) {
    const { status, body } = await request(`${baseUrl}/mcp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: 'search_lexicons',
          arguments: {
            query,
            mode: 'keyword',
            limit: LIMIT,
            ...(everyone ? { include_non_authoritative: true } : {}),
          },
        },
      }),
    });
    if (status !== 200) throw new Unavailable(`status ${status}`);
    const answer = parseJson(body);
    const result = isObject(answer) && isObject(answer.result) ? answer.result : undefined;
    const content: unknown = Array.isArray(result?.content) ? result.content[0] : undefined;
    if (result?.isError || !isObject(content) || typeof content.text !== 'string') {
      throw unreadable();
    }
    return parseSearch(content.text, !everyone);
  }

  return {
    async search(query) {
      const line = query.replace(/\s+/g, ' ').trim();
      const [authority, everyone] = await Promise.all([
        searchOnce(line, false),
        searchOnce(line, true),
      ]);
      // What the authority's answer says about an item wins over the wider one.
      const own = new Map(authority.map((item) => [item.uri, { ...item, authoritative: true }]));
      const merged = everyone.map((item) => own.get(item.uri) ?? { ...item, authoritative: false });
      const listed = new Set(merged.map((item) => item.uri));
      return [...merged, ...[...own.values()].filter((item) => !listed.has(item.uri))];
    },

    async resolve(nsid) {
      const { status, body } = await request(
        `${baseUrl}/xrpc/com.atproto.lexicon.resolveLexicon?nsid=${encodeURIComponent(nsid)}`,
      );
      const answer = parseJson(body);
      if (!isObject(answer)) throw unreadable();
      if (
        (status === 400 || status === 404) &&
        (answer.error === 'NotFound' || answer.error === 'AuthorityNotFound')
      ) {
        return null;
      }
      const { uri, cid, schema } = answer;
      if (
        status !== 200 ||
        typeof uri !== 'string' ||
        URI_LINE.exec(`   ${uri}`)?.[2] !== nsid ||
        typeof cid !== 'string' ||
        !/^[a-z0-9]{10,200}$/.test(cid) ||
        !isObject(schema) ||
        schema.id !== nsid ||
        schema.lexicon !== 1 ||
        nestsTooDeep(schema)
      ) {
        throw unreadable();
      }
      return { uri, cid, schema };
    },
  };
}
