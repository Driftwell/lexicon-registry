import { isHttpsUrl } from './https.js';

/** Whether an app may link to the `homepage` of an editor record: `https:` only. */
export function isHomepageUrl(homepage: string): boolean {
  return isHttpsUrl(homepage);
}
