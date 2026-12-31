// Checks that the repository and the package carry Apache-2.0, and that the
// runtime dependencies of what is distributed have allowed licenses.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { MANIFESTS, checkDependencies, checkLicenseFiles, checkManifests } from './lib/license.mjs';
import { report } from './lib/report.mjs';

const root = resolve(import.meta.dirname, '..');

// Untracked files too, so that a new manifest is checked before it is committed.
const listed = execFileSync(
  'git',
  ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
  { cwd: root, encoding: 'utf8' },
)
  .split('\0')
  .filter((file) => basename(file) === 'package.json' && existsSync(join(root, file)));

report('The license is not declared everywhere:', [
  ...checkManifests(root, [...new Set([...MANIFESTS, ...listed])]),
  ...checkLicenseFiles(root),
]);

const { problems, checked } = checkDependencies(root);
report('Runtime dependencies with a license problem (see docs/licenses.md):', problems);
console.log(`Checked the licenses of ${checked.length} runtime dependencies.`);
