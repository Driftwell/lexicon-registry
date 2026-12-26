/**
 * The value by the schema, or undefined. The library takes an object with equal
 * `/` and `bytes` members for a link and reads it as text, which would pass any
 * other member of the object and every limit of the field. On some such objects
 * it throws.
 */
export declare function parseText<T>(schema: {
    safeParse(value: unknown): {
        success: boolean;
        value?: T;
    };
}, input: unknown): T | undefined;
