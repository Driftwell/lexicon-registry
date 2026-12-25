// Changes the namespace of our types everywhere, then rebuilds what is generated.
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { setNamespace } from './lib/set-namespace.mjs';

const root = resolve(import.meta.dirname, '..');
const [next, ...rest] = process.argv.slice(2);
if (next === undefined || rest.length > 0) {
  console.error('usage: corepack pnpm run set-namespace <new namespace>');
  process.exit(1);
}

let result;
try {
  result = setNamespace(root, next);
} catch (error) {
  console.error(`Nothing was changed:\n${/** @type {Error} */ (error).message}`);
  process.exit(1);
}

/**
 * @param {string} command
 * @param {string[]} args
 */
const run = (command, ...args) => execFileSync(command, args, { cwd: root, stdio: 'inherit' });
const bin = (/** @type {string} */ name) => join(root, 'node_modules/.bin', name);

run(process.execPath, 'scripts/generate.mjs');
// Longer or shorter names move line breaks.
run(bin('prettier'), '--log-level', 'warn', '--write', '.');
run(process.execPath, 'scripts/clean.mjs', 'packages/lexicons/dist');
run(bin('tsc'), '-p', 'packages/lexicons/tsconfig.build.json');
run(process.execPath, 'scripts/copy-lexicons.mjs', 'packages/lexicons/dist');
run(process.execPath, 'scripts/generate-vectors.mjs');

console.log(`Namespace changed from ${result.previous} to ${next}.`);
if (result.redeclare.length > 0) {
  console.log(
    'These types have an unreleased "Breaking:" line with the old name. Add a line ' +
      `with the new name to CHANGELOG.md for: ${result.redeclare.join(', ')}`,
  );
}
