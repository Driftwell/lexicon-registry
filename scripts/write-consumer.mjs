// Writes the files of the empty project that test-install.sh installs the
// package into. "setup" writes what is needed before the install, "checks" the
// code that uses the installed package.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { listFiles } from './lib/files.mjs';
import { readJson, readLexicons } from './lib/lexicons.mjs';
import { inNamespace, readNamespace } from './lib/namespace.mjs';

const root = resolve(import.meta.dirname, '..');
const [command, folder] = process.argv.slice(2);
if ((command !== 'setup' && command !== 'checks') || folder === undefined) {
  throw new Error('usage: node scripts/write-consumer.mjs setup|checks <folder>');
}

/**
 * @param {string} file
 * @param {unknown} content Written as JSON unless it is a string.
 */
function write(file, content) {
  const text = typeof content === 'string' ? content : `${JSON.stringify(content, null, 2)}\n`;
  writeFileSync(join(folder ?? '', file), text);
}

function setup() {
  const { packageManager, devDependencies } = readJson(join(root, 'package.json'));
  const names = ['@atproto/crypto', '@atproto/lex', '@types/node', 'typescript'];
  write('package.json', {
    name: 'consumer',
    private: true,
    type: 'module',
    packageManager,
    devDependencies: Object.fromEntries(names.map((name) => [name, devDependencies[name]])),
  });
  write('tsconfig.json', {
    compilerOptions: {
      target: 'es2022',
      lib: ['esnext', 'dom', 'dom.iterable'],
      types: ['node'],
      module: 'nodenext',
      strict: true,
      skipLibCheck: false,
      resolveJsonModule: true,
      rootDir: 'src',
      outDir: 'out',
    },
    include: ['src'],
  });
}

/** The validator of each part of a method, as a consumer writes it after the name. */
const METHOD_PARTS = { params: '$params', input: '$input.schema', output: '$output.schema' };

/**
 * The lines that check one type: its name constant and its examples. Records and
 * objects are validated by their main definition, methods part by part, and
 * Lexicons with only definitions by each definition.
 *
 * @param {any} doc
 * @param {string} name
 */
function typeAssertions(doc, name) {
  const main = doc.defs.main?.type;
  const method = main === 'query' || main === 'procedure';
  const folder = join(root, 'packages/lexicons/examples', doc.id);
  const lines = [];
  let valid = 0;

  for (const kind of ['valid', 'invalid']) {
    for (const file of listFiles(join(folder, kind))) {
      const parts = file.split('/');
      // Files in folders are examples of other definitions than main.
      if (parts.length !== (main === undefined ? 2 : 1)) continue;
      const json = readJson(join(folder, kind, file));
      let schemaParts = method ? Object.entries(json) : [];
      if (method && Object.hasOwn(json, 'error')) {
        // An error has no schema: its name must be one that the method declares.
        lines.push(
          `assert.equal(declares(${name}.main.errors, ${JSON.stringify(json.error)}), ` +
            `${kind === 'valid'}, ${JSON.stringify(`${doc.id} ${kind}/${file}`)});`,
        );
        schemaParts = schemaParts.filter(([part]) => part !== 'error');
      }
      /** @type {[string, unknown][]} Validator and value. */
      const checks = method
        ? schemaParts.map(([part, value]) => {
            const validator = METHOD_PARTS[/** @type {keyof typeof METHOD_PARTS} */ (part)];
            if (!validator) throw new Error(`${doc.id}: no validator for "${part}"`);
            return [`${name}.${validator}`, value];
          })
        : main === undefined
          ? [[`${name}.${parts[0]}`, json]]
          : [[name, json]];
      // Schemas that are not a main definition have no "$" helpers.
      const validate = main === 'record' || main === 'object' ? '$safeValidate' : 'safeValidate';
      for (const [validator, value] of checks) {
        lines.push(
          `assert.equal(accepts((value) => ${validator}.${validate}(value), ${JSON.stringify(value)}), ` +
            `${kind === 'valid'}, ${JSON.stringify(`${doc.id} ${kind}/${file}`)});`,
        );
      }
      if (kind === 'valid') valid += 1;
    }
  }
  if (valid === 0) throw new Error(`${doc.id} has no valid example`);

  const constant = method ? '$lxm' : main === undefined ? '$nsid' : '$type';
  return [`assert.equal(${name}.${constant}, ${JSON.stringify(doc.id)});`, ...lines];
}

/** One program that validates the examples of every type in the package. */
function typeChecks() {
  const installed = join(folder ?? '', 'node_modules/@driftwell/lexicons');
  const namespace = readNamespace(root);
  const lexicons = readLexicons(join(installed, 'dist/lexicons'));
  if (lexicons.length === 0) throw new Error('the package holds no Lexicons');

  const groups = new Set();
  const checks = lexicons.flatMap(({ doc }) => {
    if (!inNamespace(doc.id, namespace)) throw new Error(`${doc.id} is not in ${namespace}`);
    // The name as a consumer writes it, such as "license.statement".
    const name = doc.id.slice(namespace.length + 1);
    groups.add(name.split('.')[0]);
    return typeAssertions(doc, name);
  });

  const [first] = lexicons;
  const vector = listFiles(join(installed, 'vectors')).find((file) => file.endsWith('.json'));
  if (!first || !vector) throw new Error('the package holds no vectors');

  return `import assert from 'node:assert/strict';
import { jsonToLex } from '@atproto/lex';
import { ${[...groups].join(', ')} } from '@driftwell/lexicons';
import lexicon from '@driftwell/lexicons/lexicons/${first.file}' with { type: 'json' };
import vectors from '@driftwell/lexicons/vectors/${vector}' with { type: 'json' };

function accepts(validate: (value: unknown) => { success: boolean }, json: unknown): boolean {
  let value: unknown;
  try {
    value = jsonToLex(json as Parameters<typeof jsonToLex>[0], { strict: true });
  } catch {
    return false;
  }
  return validate(value).success;
}

function declares(errors: readonly string[] | undefined, value: { error: string; message?: string }): boolean {
  return errors?.includes(value.error) ?? false;
}

assert.equal(lexicon.id, ${JSON.stringify(first.doc.id)});
assert.ok(vectors);
${checks.join('\n')}
console.log('Validated the examples of ${lexicons.length} types.');
`;
}

/** Every `ts` code block of the package's guide, each as a program of its own. */
function guideExamples() {
  const guide = readFileSync(
    join(folder ?? '', 'node_modules/@driftwell/lexicons/README.md'),
    'utf8',
  );
  const blocks = [...guide.matchAll(/^```ts\n(.*?)^```$/gms)].map((match) => match[1] ?? '');
  if (blocks.length === 0) throw new Error('the guide of the package has no ts examples');
  return blocks;
}

if (command === 'setup') setup();
else {
  mkdirSync(join(folder, 'src'), { recursive: true });
  write('src/types.ts', typeChecks());
  guideExamples().forEach((code, index) => write(`src/guide-${index + 1}.ts`, code));
}
