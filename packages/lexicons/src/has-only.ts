// For the records that may keep no content. Internal: not exported by the package.

/**
 * Whether an object has only these fields. `$type` is allowed only with the
 * name of the object's own type, so that it cannot carry anything else.
 */
export function hasOnly(value: object, names: readonly string[], type: string): boolean {
  return Object.entries(value).every(
    ([name, field]) =>
      field === undefined || (name === '$type' ? field === type : names.includes(name)),
  );
}
