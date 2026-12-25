// Puts the test browser, and any system library that it lacks, into .tools/
// without root. Downloads only what is not there yet.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { browserPaths } from './lib/browser.mjs';

const root = resolve(import.meta.dirname, '..');
const { browsers, libraries, libraryPath } = browserPaths(root);

/** Packages by library, newer Ubuntu and Debian names first. */
const PACKAGES = {
  'libX11.so.6': ['libx11-6'],
  'libXau.so.6': ['libxau6'],
  'libXcomposite.so.1': ['libxcomposite1'],
  'libXdamage.so.1': ['libxdamage1'],
  'libXdmcp.so.6': ['libxdmcp6'],
  'libXext.so.6': ['libxext6'],
  'libXfixes.so.3': ['libxfixes3'],
  'libXi.so.6': ['libxi6'],
  'libXrandr.so.2': ['libxrandr2'],
  'libXrender.so.1': ['libxrender1'],
  'libasound.so.2': ['libasound2t64', 'libasound2'],
  'libatk-1.0.so.0': ['libatk1.0-0t64', 'libatk1.0-0'],
  'libatk-bridge-2.0.so.0': ['libatk-bridge2.0-0t64', 'libatk-bridge2.0-0'],
  'libatspi.so.0': ['libatspi2.0-0t64', 'libatspi2.0-0'],
  'libavahi-client.so.3': ['libavahi-client3'],
  'libavahi-common.so.3': ['libavahi-common3'],
  'libcairo.so.2': ['libcairo2'],
  'libcups.so.2': ['libcups2t64', 'libcups2'],
  'libdbus-1.so.3': ['libdbus-1-3'],
  'libdrm.so.2': ['libdrm2'],
  'libexpat.so.1': ['libexpat1'],
  'libfontconfig.so.1': ['libfontconfig1'],
  'libfreetype.so.6': ['libfreetype6'],
  'libfribidi.so.0': ['libfribidi0'],
  'libgbm.so.1': ['libgbm1'],
  'libglib-2.0.so.0': ['libglib2.0-0t64', 'libglib2.0-0'],
  'libnspr4.so': ['libnspr4'],
  'libnss3.so': ['libnss3'],
  'libpango-1.0.so.0': ['libpango-1.0-0'],
  'libpixman-1.so.0': ['libpixman-1-0'],
  'libthai.so.0': ['libthai0'],
  'libwayland-server.so.0': ['libwayland-server0'],
  'libxcb.so.1': ['libxcb1'],
  'libxcb-randr.so.0': ['libxcb-randr0'],
  'libxcb-render.so.0': ['libxcb-render0'],
  'libxcb-shm.so.0': ['libxcb-shm0'],
  'libxkbcommon.so.0': ['libxkbcommon0'],
};

const env = {
  ...process.env,
  PLAYWRIGHT_BROWSERS_PATH: browsers,
  PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS: '1',
};
const playwright = join(root, 'apps/registry/node_modules/.bin/playwright');
execFileSync(playwright, ['install', '--only-shell', 'chromium'], { env, stdio: 'inherit' });

/** @param {string} folder */
const files = (folder) =>
  existsSync(folder)
    ? readdirSync(folder, { recursive: true, encoding: 'utf8' }).map((file) => join(folder, file))
    : [];

const binary = files(browsers).find((file) =>
  ['chrome-headless-shell', 'headless_shell'].includes(basename(file)),
);
if (!binary) throw new Error(`No headless browser was installed in ${browsers}`);

/** The libraries that the browser, or one of the fetched libraries, cannot find. */
function missing() {
  // Subfolders hold plugins, such as GPU drivers, which a headless browser does not load.
  const fetched = libraryPath
    .split(':')
    .filter((folder) => existsSync(folder))
    .flatMap((folder) =>
      readdirSync(folder, { withFileTypes: true })
        .filter((entry) => !entry.isDirectory() && /\.so(\.\d+)*$/.test(entry.name))
        .map((entry) => join(folder, entry.name)),
    );
  const output = execFileSync('ldd', [/** @type {string} */ (binary), ...fetched], {
    encoding: 'utf8',
    env: { ...process.env, LD_LIBRARY_PATH: libraryPath },
  });
  return [...new Set([...output.matchAll(/^\s*(\S+) => not found/gm)].map((match) => match[1]))];
}

const debs = join(libraries, 'debs');
const tried = new Set();
for (let names = missing(); names.length > 0; names = missing()) {
  for (const name of /** @type {string[]} */ (names)) {
    const candidates = PACKAGES[/** @type {keyof typeof PACKAGES} */ (name)];
    if (!candidates || tried.has(name)) {
      throw new Error(`The test browser needs ${name}, which this script cannot fetch`);
    }
    tried.add(name);
    rmSync(debs, { recursive: true, force: true });
    mkdirSync(debs, { recursive: true });
    const fetched = candidates.some((candidate) => {
      try {
        execFileSync('apt-get', ['download', candidate], { cwd: debs, stdio: 'pipe' });
        return true;
      } catch {
        return false;
      }
    });
    if (!fetched) {
      throw new Error(
        `The test browser needs ${name}. apt-get could not download ${candidates.join(' or ')}; ` +
          'on a system without apt, or with old package lists, install it first.',
      );
    }
    for (const deb of readdirSync(debs)) {
      execFileSync('dpkg', ['-x', join(debs, deb), join(libraries, 'root')]);
    }
    console.log(`Fetched the library ${name}`);
  }
}
rmSync(debs, { recursive: true, force: true });
console.log('The test browser is ready.');
