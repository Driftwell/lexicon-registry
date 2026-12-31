// The license of this repository, and the licenses that the runtime dependencies
// of its distributed parts may have. docs/licenses.md explains the choices.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const LICENSE_ID = 'Apache-2.0';

/** SHA-256 of https://www.apache.org/licenses/LICENSE-2.0.txt */
const LICENSE_SHA256 = 'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30';

export const LICENSE_FILES = ['LICENSE', 'packages/lexicons/LICENSE'];

/** Checked even when Git does not list them; other `package.json` files are added. */
export const MANIFESTS = [
  'package.json',
  'apps/registry/package.json',
  'packages/lexicons/package.json',
];

/** The parts that are distributed: the registry site and the types package. */
export const DISTRIBUTED = ['apps/registry', 'packages/lexicons'];

/** All permissive. Adding one is a deliberate decision. */
export const ALLOWED = new Set([
  'MIT',
  'Apache-2.0',
  'ISC',
  'BSD-2-Clause',
  'BSD-3-Clause',
  '0BSD',
  'BlueOak-1.0.0',
  'CC0-1.0',
  'PSF-2.0',
]);

/** @typedef {Record<string, string>} Versions */
/**
 * @typedef {object} Manifest
 * @property {string} [name]
 * @property {string} [version]
 * @property {unknown} [license]
 * @property {boolean} [private]
 * @property {Versions} [dependencies]
 * @property {Versions} [optionalDependencies]
 * @property {Versions} [peerDependencies]
 * @property {Record<string, { optional?: boolean }>} [peerDependenciesMeta]
 */

/** @param {string} file @returns {Manifest} */
const readManifest = (file) => JSON.parse(readFileSync(file, 'utf8'));

/**
 * Every manifest names the license and stays private.
 *
 * @param {string} root
 * @param {string[]} manifests paths from the root
 * @returns {string[]} problems
 */
export function checkManifests(root, manifests) {
  return manifests.flatMap((file) => {
    if (!existsSync(join(root, file))) return [`${file}: missing`];
    const manifest = readManifest(join(root, file));
    const problems = [];
    if (manifest.license !== LICENSE_ID) {
      problems.push(`${file}: "license" must be "${LICENSE_ID}"`);
    }
    if (manifest.private !== true) problems.push(`${file}: "private" must be true`);
    return problems;
  });
}

/**
 * @param {string} root
 * @returns {string[]} problems
 */
export function checkLicenseFiles(root) {
  return LICENSE_FILES.flatMap((file) => {
    if (!existsSync(join(root, file))) return [`${file}: missing`];
    const hash = createHash('sha256')
      .update(readFileSync(join(root, file)))
      .digest('hex');
    return hash === LICENSE_SHA256 ? [] : [`${file}: not the unchanged ${LICENSE_ID} text`];
  });
}

/**
 * Whether an SPDX expression of identifiers, `AND`, `OR` and parentheses can be
 * met with allowed licenses. Anything else, such as `WITH`, is not allowed.
 *
 * @param {string} expression
 */
export function isAllowed(expression) {
  const tokens = expression.match(/[()]|[^\s()]+/g) ?? [];
  let position = 0;
  let valid = true;

  /** @returns {boolean} */
  const either = () => {
    let allowed = both();
    while (tokens[position] === 'OR') {
      position += 1;
      const other = both();
      allowed ||= other;
    }
    return allowed;
  };
  /** @returns {boolean} */
  const both = () => {
    let allowed = one();
    while (tokens[position] === 'AND') {
      position += 1;
      const other = one();
      allowed &&= other;
    }
    return allowed;
  };
  /** @returns {boolean} */
  const one = () => {
    const token = tokens[position++];
    if (token === '(') {
      const allowed = either();
      if (tokens[position++] !== ')') valid = false;
      return allowed;
    }
    if (token === undefined || [')', 'AND', 'OR', 'WITH'].includes(token)) valid = false;
    return token !== undefined && ALLOWED.has(token);
  };

  const allowed = either();
  return allowed && valid && position === tokens.length;
}

/**
 * The folder of a package, found as Node finds it from the folder of its parent.
 *
 * @param {string} from
 * @param {string} name
 * @returns {string | undefined}
 */
function resolvePackage(from, name) {
  for (let folder = from; ; folder = dirname(folder)) {
    const candidate = join(folder, 'node_modules', name);
    if (existsSync(join(candidate, 'package.json'))) return realpathSync(candidate);
    if (folder === dirname(folder)) return undefined;
  }
}

/**
 * The names that a manifest needs at run time, and whether each may be absent.
 *
 * @param {Manifest} manifest
 * @returns {[string, boolean][]}
 */
function runtimeDependencies(manifest) {
  const required = Object.keys({ ...manifest.dependencies, ...manifest.optionalDependencies });
  const peers = Object.keys(manifest.peerDependencies ?? {}).filter((p) => !required.includes(p));
  return [
    ...required.map((name) => /** @type {[string, boolean]} */ ([name, false])),
    ...peers.map(
      (name) =>
        /** @type {[string, boolean]} */ ([
          name,
          manifest.peerDependenciesMeta?.[name]?.optional === true,
        ]),
    ),
  ];
}

/**
 * Checks the license of every installed runtime dependency, direct or
 * transitive, of the distributed parts.
 *
 * @param {string} root
 * @param {string[]} [parts] folders of the distributed parts, from the root
 * @returns {{ problems: string[], checked: string[] }} `checked` holds `name@version`
 */
export function checkDependencies(root, parts = DISTRIBUTED) {
  /** @type {string[]} */
  const problems = [];
  /** @type {Set<string>} */
  const checked = new Set();
  /** @type {Set<string>} */
  const visited = new Set();
  const queue = parts.map((part) => realpathSync(join(root, part)));

  // The queue grows while it is walked.
  for (const folder of queue) {
    const parent = readManifest(join(folder, 'package.json'));
    for (const [name, mayBeAbsent] of runtimeDependencies(parent)) {
      const found = resolvePackage(folder, name);
      if (found === undefined) {
        if (!mayBeAbsent) {
          problems.push(`${name}, needed by ${parent.name}: not installed, cannot be checked`);
        }
        continue;
      }
      if (visited.has(found)) continue;
      visited.add(found);
      queue.push(found);
      // Its own name, which differs from `name` for an npm alias.
      const manifest = readManifest(join(found, 'package.json'));
      const { license } = manifest;
      const id = `${manifest.name ?? name}@${manifest.version}`;
      checked.add(id);
      if (typeof license !== 'string') {
        problems.push(`${id}: no readable license`);
      } else if (!isAllowed(license)) {
        problems.push(`${id}: license "${license}" is not allowed`);
      }
    }
  }
  return { problems, checked: [...checked].sort() };
}
