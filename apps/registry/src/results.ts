// One search for the page and the API: our matches first, then the network's.
import type { Content } from './content.ts';
import { searchOurs } from './search.ts';
import { NETWORK_QUERY, Unavailable, type NetworkSource } from './source.ts';

export type NetworkState = 'ok' | 'off' | 'unavailable' | 'skipped';

export interface Result {
  nsid: string;
  kind: string;
  description: string;
  origin: 'ours' | 'network';
  publishedByAuthority: boolean;
  links: { page: string | null; source: string };
}

export const GARDEN_URL = 'https://lexicon.garden';

export async function search(
  query: string,
  content: Content,
  source: NetworkSource | undefined,
  repositoryUrl: string,
): Promise<{ results: Result[]; network: NetworkState }> {
  const results: Result[] = searchOurs(content.types.values(), query).map((type) => ({
    nsid: type.nsid,
    kind: type.kind,
    description: type.description,
    origin: 'ours',
    publishedByAuthority: type.state === 'published',
    links: {
      page: `/lexicons/${type.nsid}`,
      source: `${repositoryUrl}/blob/main/${type.path}`,
    },
  }));
  if (!source) return { results, network: 'off' };
  if (query.length < NETWORK_QUERY.min || query.length > NETWORK_QUERY.max) {
    return { results, network: 'skipped' };
  }

  try {
    for (const found of await source.search(query)) {
      if (content.types.has(found.nsid)) continue;
      // Built from the checked DID and name, never from a link in the answer.
      const did = found.uri.slice('at://'.length).split('/')[0];
      results.push({
        nsid: found.nsid,
        kind: found.kind,
        description: found.summary,
        origin: 'network',
        publishedByAuthority: found.authoritative,
        links: {
          // Resolving a name gives the authority's version, not another publisher's.
          page: found.authoritative ? `/lexicons/${found.nsid}` : null,
          source: `${GARDEN_URL}/lexicon/${did}/${found.nsid}`,
        },
      });
    }
    return { results, network: 'ok' };
  } catch (error) {
    if (!(error instanceof Unavailable)) throw error;
    return { results, network: 'unavailable' };
  }
}
