// Releases a version of the types package in this repository. It does not
// commit, push, tag or publish anything.
import { execSync } from 'node:child_process';
import { delimiter, join, resolve } from 'node:path';
import { readJson } from './lib/lexicons.mjs';
import { release } from './lib/release.mjs';

const root = resolve(import.meta.dirname, '..');
const [version, ...rest] = process.argv.slice(2);
if (version === undefined || rest.length > 0) {
  console.error('usage: corepack pnpm run release <version>');
  process.exit(1);
}

// The `build` script, run without depending on how pnpm was started.
const build = () => {
  const { scripts } = readJson(join(root, 'package.json'));
  const PATH = `${join(root, 'node_modules/.bin')}${delimiter}${process.env['PATH']}`;
  execSync(scripts.build, { cwd: root, stdio: 'inherit', env: { ...process.env, PATH } });
};

try {
  release({ root, version, build });
} catch (error) {
  console.error(`${version} was not released:\n${/** @type {Error} */ (error).message}`);
  process.exit(1);
}
console.log(`Released ${version}. Commit the result.`);
