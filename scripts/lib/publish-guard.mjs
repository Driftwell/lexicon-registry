import { inNamespace, PLACEHOLDER_NAMESPACE } from './namespace.mjs';

/**
 * Refuses a publication while the namespace is the placeholder, or when a type
 * is outside the namespace, has no status entry or is not finished.
 *
 * @param {object} options
 * @param {string} options.namespace
 * @param {Record<string, { state?: string }>} options.status Content of `lexicons/status.json`.
 * @param {string[]} options.types Type names that are about to be published.
 * @throws {Error} Lists every reason to refuse.
 */
export function assertPublishable({ namespace, status, types }) {
  /** @type {string[]} */
  const reasons = [];
  if (namespace === PLACEHOLDER_NAMESPACE) {
    reasons.push(`the namespace ${namespace} is a placeholder`);
  }
  for (const type of types) {
    const state = Object.hasOwn(status, type) ? status[type]?.state : undefined;
    if (!inNamespace(type, namespace)) reasons.push(`${type} is outside the namespace`);
    if (state === 'draft') reasons.push(`${type} is a draft`);
    else if (state !== 'ready' && state !== 'published') {
      reasons.push(`${type} has no status entry with a known state`);
    }
  }
  if (reasons.length > 0) throw new Error(`Refusing to publish: ${reasons.join('; ')}.`);
}
