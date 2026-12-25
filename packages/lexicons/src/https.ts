/** Whether a value is an absolute `https:` URL, written out in full. */
export function isHttpsUrl(value: string): boolean {
  // The URL parser would also repair "https:host" and ignore spaces around it.
  return /^https:\/\/[^/\\]/i.test(value) && !/\s/.test(value) && URL.canParse(value);
}
