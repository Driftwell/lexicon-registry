// Compares a fresh build in packages/lexicons/.build/dist with the committed dist/.
import { join, resolve } from 'node:path';
import { compareBuilds, ignoredFiles } from './lib/dist.mjs';

const root = resolve(import.meta.dirname, '..');
const dist = 'packages/lexicons/dist';
const differences = compareBuilds(join(root, 'packages/lexicons/.build/dist'), join(root, dist));
const ignored = ignoredFiles(root, dist);

if (differences.length > 0) {
  console.error(`${dist}/ does not match a fresh build:`);
  for (const difference of differences) console.error(`  ${difference}`);
  console.error('Run "corepack pnpm run build" and commit the result. Never edit dist/ by hand.');
}
if (ignored.length > 0) {
  console.error(`git ignores these files, which must be committed:`);
  for (const file of ignored) console.error(`  ${file}`);
}
if (differences.length > 0 || ignored.length > 0) process.exit(1);
