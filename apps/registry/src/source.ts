// What the site needs from a network index of Lexicons. An own index can
// implement it later.
import type { Json } from './lexicon.ts';

export interface Found {
  nsid: string;
  kind: string;
  summary: string;
  uri: string;
  /** Whether the DNS authority of the name publishes it. */
  authoritative: boolean;
}

export interface Resolved {
  uri: string;
  cid: string;
  schema: Json;
}

export interface NetworkSource {
  search(query: string): Promise<Found[]>;
  /** The authority's version, or null when there is none. */
  resolve(nsid: string): Promise<Resolved | null>;
}

/** The source failed, was too slow or too large, or answered in an unknown form. */
export class Unavailable extends Error {
  override name = 'Unavailable';
}

/** The shortest and longest query that a source takes. */
export const NETWORK_QUERY = { min: 2, max: 256 };

const LABEL = '[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?';
const NSID = new RegExp(
  `^[a-zA-Z](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\\.${LABEL})+\\.[a-zA-Z][a-zA-Z0-9]{0,62}$`,
);

export const isNsid = (value: string): boolean => value.length <= 317 && NSID.test(value);
