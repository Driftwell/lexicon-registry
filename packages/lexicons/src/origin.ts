const origins = ['human', 'ai-assisted', 'ai-generated'] as const;

export type Origin = (typeof origins)[number] | 'not-stated';

/**
 * What an origin tag states. No tag, or a value that is not known, gives
 * `not-stated`, never `human`. Check `appliesToVersion` first.
 */
export function readOrigin(tag: { origin?: unknown } | null | undefined): Origin {
  return origins.find((origin) => origin === tag?.origin) ?? 'not-stated';
}
