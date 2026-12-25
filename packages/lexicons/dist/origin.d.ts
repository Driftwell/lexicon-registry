declare const origins: readonly ["human", "ai-assisted", "ai-generated"];
export type Origin = (typeof origins)[number] | 'not-stated';
/**
 * What an origin tag states. No tag, or a value that is not known, gives
 * `not-stated`, never `human`. Check `appliesToVersion` first.
 */
export declare function readOrigin(tag: {
    origin?: unknown;
} | null | undefined): Origin;
export {};
