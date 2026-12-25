const origins = ['human', 'ai-assisted', 'ai-generated'];
/**
 * What an origin tag states. No tag, or a value that is not known, gives
 * `not-stated`, never `human`. Check `appliesToVersion` first.
 */
export function readOrigin(tag) {
    return origins.find((origin) => origin === tag?.origin) ?? 'not-stated';
}
