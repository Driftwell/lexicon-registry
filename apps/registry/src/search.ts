// Search over our own Lexicons, in memory.
import type { OurType } from './content.ts';
import { definitions } from './lexicon.ts';

export const MAX_QUERY = 256;

/** Every word must occur. A word counts more in the name, then the title, then the description. */
export function searchOurs(types: Iterable<OurType>, query: string): OurType[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const matches: { type: OurType; score: number }[] = [];
  for (const type of types) {
    const rest = definitions(type.schema).flatMap((def) => [
      def.name,
      def.description,
      ...def.limits,
      ...def.groups.flatMap((group) =>
        group.fields.flatMap((field) => [field.name, field.description, ...field.limits]),
      ),
    ]);
    const places = [type.nsid, type.title, type.description, rest.join('\n')].map((place) =>
      place.toLowerCase(),
    );
    const weights = [8, 4, 2, 1];
    let score = 0;
    const all = words.every((word) => {
      const found = places.reduce(
        (sum, place, index) => sum + (place.includes(word) ? (weights[index] ?? 0) : 0),
        0,
      );
      score += found;
      return found > 0;
    });
    if (all) matches.push({ type, score });
  }
  return matches
    .sort((a, b) => b.score - a.score || (a.type.nsid < b.type.nsid ? -1 : 1))
    .map((match) => match.type);
}
