/**
 * Finds breaking changes between two versions of a Lexicon.
 *
 * Only changes known to be safe pass. Everything else, unknown keywords
 * included, is breaking, because a publication cannot be undone.
 */
import { isDeepStrictEqual } from 'node:util';

/** Limits that may only grow or go, and limits that may only shrink or go. */
const UPPER = ['maxLength', 'maxGraphemes', 'maximum', 'maxSize'];
const LOWER = ['minLength', 'minGraphemes', 'minimum'];
/** Lists in which the order means nothing. */
const SETS = ['accept', 'required', 'nullable', 'enum', 'refs'];

/** @typedef {Record<string, any>} Schema */

/**
 * @param {Schema} a
 * @param {Schema} b
 */
const keys = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();

/**
 * @param {unknown} a
 * @param {unknown} b
 */
function same(a, b) {
  return isDeepStrictEqual(a, b);
}

/** @param {unknown} value */
const set = (value) => new Set(Array.isArray(value) ? value : []);

/**
 * @param {Schema} before
 * @param {Schema} after
 * @param {string} at
 * @param {string[]} out
 */
function compareProperties(before, after, at, out) {
  const old = before.properties ?? {};
  const now = after.properties ?? {};
  const required = set(after.required);

  for (const name of keys(old, now)) {
    const path = `${at}.${name}`;
    if (!Object.hasOwn(now, name)) out.push(`${path}: field removed or renamed`);
    else if (!Object.hasOwn(old, name)) {
      if (required.has(name)) out.push(`${path}: required field added`);
    } else compareSchema(old[name], now[name], path, out);
  }

  // A new field is judged above; `required` and `nullable` must not change for the rest.
  for (const list of ['required', 'nullable']) {
    const was = set(before[list]);
    const is = set(after[list]);
    for (const name of new Set([...was, ...is])) {
      if (was.has(name) !== is.has(name) && Object.hasOwn(old, name) && Object.hasOwn(now, name)) {
        out.push(`${at}.${name}: ${is.has(name) ? 'became' : 'is no longer'} ${list}`);
      }
    }
  }
}

/**
 * `input`, `output` and `message`, which wrap a schema.
 *
 * @param {Schema} before
 * @param {Schema} after
 * @param {string} at
 * @param {string[]} out
 */
function compareBody(before, after, at, out) {
  for (const key of keys(before, after)) {
    if (key === 'description' || same(before[key], after[key])) continue;
    if (key === 'schema' && before.schema && after.schema) {
      compareSchema(before.schema, after.schema, `${at}.schema`, out);
    } else out.push(`${at}.${key}: changed`);
  }
}

/**
 * @param {Schema} before
 * @param {Schema} after
 * @param {string} at
 * @param {string[]} out
 */
function compareSchema(before, after, at, out) {
  if (before.type !== after.type) {
    out.push(`${at}: type changed from ${before.type} to ${after.type}`);
    return;
  }
  const object = before.type === 'object' || before.type === 'params';
  if (object) compareProperties(before, after, at, out);
  const closed = before.closed === true || after.closed === true;

  for (const key of keys(before, after)) {
    let was = before[key];
    const is = after[key];
    if (key === 'description' || key === 'knownValues' || same(was, is)) continue;
    if (object && ['properties', 'required', 'nullable'].includes(key)) continue;

    if (UPPER.includes(key) || LOWER.includes(key)) {
      const looser =
        is === undefined || (was !== undefined && (UPPER.includes(key) ? is > was : is < was));
      if (!looser) out.push(`${at}.${key}: limit added or made stricter`);
    } else if (key === 'closed' && Boolean(was) === Boolean(is)) {
      continue;
    } else if (SETS.includes(key) && was !== undefined && is !== undefined) {
      const removed = [...set(was)].some((value) => !set(is).has(value));
      const added = [...set(is)].some((value) => !set(was).has(value));
      if (key === 'enum' && !removed) continue;
      if (key === 'refs' && !closed && !removed) continue;
      if (removed || added) out.push(`${at}.${key}: changed`);
    } else if (key === 'items' && was && is) {
      compareSchema(was, is, `${at}.items`, out);
    } else if (key === 'record' && was && is) {
      compareSchema(was, is, `${at}.record`, out);
    } else if (key === 'parameters' && is) {
      // A method without parameters has the same ones as a method with none listed.
      was ??= { type: 'params', properties: {} };
      compareSchema(was, is, `${at}.parameters`, out);
    } else if (['input', 'output', 'message'].includes(key) && was && is) {
      compareBody(was, is, `${at}.${key}`, out);
    } else if (key === 'errors') {
      const names = set((is ?? []).map((/** @type {Schema} */ error) => error.name));
      for (const error of was ?? []) {
        if (!names.has(error.name)) out.push(`${at}.errors: ${error.name} removed`);
      }
    } else out.push(`${at}.${key}: changed`);
  }
}

/**
 * The breaking changes from one version of a Lexicon to the next.
 *
 * @param {Schema} before
 * @param {Schema} after
 * @returns {string[]} Each starts with the place of the change.
 */
export function breakingChanges(before, after) {
  /** @type {string[]} */
  const out = [];
  for (const key of keys(before, after)) {
    if (key === 'description' || key === 'defs' || same(before[key], after[key])) continue;
    out.push(`${key}: changed`);
  }
  for (const [name, def] of Object.entries(before.defs ?? {})) {
    if (!Object.hasOwn(after.defs ?? {}, name)) out.push(`#${name}: definition removed`);
    else compareSchema(def, after.defs[name], `#${name}`, out);
  }
  return out;
}
