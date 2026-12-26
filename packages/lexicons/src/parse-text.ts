// The schema check of the mail records and notices. Internal: not exported by
// the package.

/** Whether every text of the parsed value is text in the input too. */
function textWasText(input: unknown, parsed: unknown): boolean {
  if (typeof parsed === 'string') return typeof input === 'string';
  // The library copies only the objects in which it changed something.
  if (parsed === input || typeof parsed !== 'object' || parsed === null) return true;
  return Object.entries(parsed).every(([name, value]) =>
    textWasText((input as Record<string, unknown>)[name], value),
  );
}

/**
 * The value by the schema, or undefined. The library takes an object with equal
 * `/` and `bytes` members for a link and reads it as text, which would pass any
 * other member of the object and every limit of the field. On some such objects
 * it throws.
 */
export function parseText<T>(
  schema: { safeParse(value: unknown): { success: boolean; value?: T } },
  input: unknown,
): T | undefined {
  try {
    const parsed = schema.safeParse(input);
    return parsed.success && textWasText(input, parsed.value) ? parsed.value : undefined;
  } catch {
    return undefined;
  }
}
