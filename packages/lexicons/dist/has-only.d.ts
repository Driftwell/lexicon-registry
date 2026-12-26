/**
 * Whether an object has only these fields. `$type` is allowed only with the
 * name of the object's own type, so that it cannot carry anything else.
 */
export declare function hasOnly(value: object, names: readonly string[], type: string): boolean;
