import { jsonToLex } from '@atproto/lex';
import { join } from 'node:path';
import { listFiles } from './files.mjs';
import { readJson, readLexicons } from './lexicons.mjs';

/** Definitions whose examples are objects of the parts below. */
const METHODS = ['query', 'procedure', 'subscription'];

/**
 * The validator of each part of a method, in a generated module.
 *
 * @type {Record<string, (module: any) => any>}
 */
const PARTS = {
  params: (module) => module.$params,
  input: (module) => module.$input?.schema,
  output: (module) => module.$output?.schema,
  message: (module) => module.$message,
  error: (module) => errorSchema(module.main?.errors),
};

/**
 * The validator of an error response that shows one of the errors that a method
 * declares: `{"error": <name>, "message"?: <text>}` and nothing else.
 *
 * @param {readonly string[] | undefined} errors
 */
function errorSchema(errors) {
  if (!errors?.length) return undefined;
  return {
    /** @param {any} value */
    safeValidate: (value) => ({
      success:
        typeof value === 'object' &&
        value !== null &&
        errors.includes(value.error) &&
        Object.entries(value).every(
          ([key, item]) => key === 'error' || (key === 'message' && typeof item === 'string'),
        ),
    }),
  };
}

/**
 * Whether the validators accept an example. Throws if nothing can validate it.
 *
 * @param {any} module Generated module of the type.
 * @param {string} def
 * @param {string | undefined} kind Type of the definition.
 * @param {any} json
 */
function accepts(module, def, kind, json) {
  /** @type {[any, unknown][]} */
  let checks;
  if (def === 'main' && METHODS.includes(kind ?? '')) {
    const parts = Object.entries(json ?? {});
    if (parts.length === 0) throw new Error(`needs one of ${Object.keys(PARTS).join(', ')}`);
    checks = parts.map(([part, value]) => {
      const schema = Object.hasOwn(PARTS, part) ? PARTS[part]?.(module) : undefined;
      if (!schema) throw new Error(`there is no validator for "${part}"`);
      return [schema, value];
    });
  } else {
    const schema = module[def];
    if (typeof schema?.safeValidate !== 'function') {
      throw new Error(`there is no validator for the ${kind} definition "${def}"`);
    }
    checks = [[schema, json]];
  }

  return checks.every(([schema, value]) => {
    let lex;
    try {
      lex = jsonToLex(/** @type {any} */ (value), { strict: true });
    } catch {
      return false;
    }
    return schema.safeValidate(lex).success;
  });
}

/**
 * Checks every example with the generated validators.
 *
 * Files are `<type>/valid/<name>.json` and `<type>/invalid/<name>.json` for the
 * `main` definition, and `<type>/valid/<def>/<name>.json` for the others.
 *
 * @param {object} options
 * @param {string} options.lexicons Folder of our Lexicons.
 * @param {string} options.examples
 * @param {(nsid: string) => Promise<any>} options.load Generated module of a type.
 * @returns {Promise<string[]>} Problems; empty when every example behaves.
 */
export async function exampleProblems({ lexicons, examples, load }) {
  const docs = new Map(readLexicons(lexicons).map(({ doc }) => [doc.id, doc]));
  /** @type {string[]} */
  const problems = [];
  const found = new Set();

  for (const file of listFiles(examples)) {
    if (file === '.gitkeep') continue;
    const [type = '', group, ...rest] = file.split('/');
    const def = rest.length === 2 ? /** @type {string} */ (rest[0]) : 'main';
    const doc = docs.get(type);
    if (
      !doc ||
      (group !== 'valid' && group !== 'invalid') ||
      rest.length < 1 ||
      rest.length > 2 ||
      !file.endsWith('.json') ||
      !Object.hasOwn(doc.defs ?? {}, def)
    ) {
      problems.push(`${file}: does not match a definition of our Lexicons`);
      continue;
    }
    found.add(`${type}/${group}`);

    try {
      const json = readJson(join(examples, file));
      const accepted = accepts(await load(type), def, doc.defs[def].type, json);
      if (accepted !== (group === 'valid')) {
        problems.push(`${file}: ${accepted ? 'accepted' : 'rejected'}, but is under ${group}/`);
      }
    } catch (error) {
      problems.push(`${file}: ${/** @type {Error} */ (error).message}`);
    }
  }

  for (const type of docs.keys()) {
    for (const group of ['valid', 'invalid']) {
      if (!found.has(`${type}/${group}`)) problems.push(`${type}: has no ${group} example`);
    }
  }
  return problems;
}
