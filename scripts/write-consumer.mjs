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
    const examples = join(root, 'packages/lexicons/examples', doc.id);
    const cases = ['valid', 'invalid'].flatMap((kind) =>
      listFiles(join(examples, kind))
        // Files in folders are examples of other definitions than main.
        .filter((file) => !file.includes('/'))
        .map((file) => ({ kind, file, json: readJson(join(examples, kind, file)) })),
    );
    if (!cases.some(({ kind }) => kind === 'valid')) {
      throw new Error(`${doc.id} has no valid example`);
    }
    return [
      `assert.equal(${name}.$type, ${JSON.stringify(doc.id)});`,
      ...cases.map(
        ({ kind, file, json }) =>
          `assert.equal(accepts((value) => ${name}.$safeValidate(value), ${JSON.stringify(json)}), ` +
          `${kind === 'valid'}, ${JSON.stringify(`${doc.id} ${kind}/${file}`)});`,
      ),
    ];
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
