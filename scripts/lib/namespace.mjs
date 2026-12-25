import { join } from 'node:path';
import { readJson } from './lexicons.mjs';

/**
 * The namespace used until the project has a domain. Built from parts, so that
 * `set-namespace` does not rewrite it.
 */
export const PLACEHOLDER_NAMESPACE = ['org', 'example'].join('.');

/**
 * The namespace of our types, from `namespace.json`.
 *
 * @param {string} root Repository folder.
 * @returns {string}
 */
export function readNamespace(root) {
  const { namespace } = readJson(join(root, 'namespace.json'));
  if (typeof namespace !== 'string' || !isNamespace(namespace)) {
    throw new Error(`namespace.json does not hold a valid namespace: ${JSON.stringify(namespace)}`);
  }
  return namespace;
}

/**
 * Whether a value can start our type names: two or more lowercase domain labels,
 * reversed, as in the authority part of an NSID.
 *
 * @param {string} value
 */
export function isNamespace(value) {
  const label = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
  const labels = value.split('.');
  return (
    value.length <= 253 &&
    labels.length >= 2 &&
    /^[a-z]/.test(value) &&
    labels.every((part) => label.test(part))
  );
}

/**
 * @param {string} nsid
 * @param {string} namespace
 */
export const inNamespace = (nsid, namespace) => nsid.startsWith(`${namespace}.`);
