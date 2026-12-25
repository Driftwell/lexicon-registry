// Where the test browser and the system libraries that it lacks are kept.
import { join } from 'node:path';

const TRIPLETS = { x64: 'x86_64-linux-gnu', arm64: 'aarch64-linux-gnu' };

/** @param {string} root Repository folder. */
export function browserPaths(root) {
  const tools = join(root, '.tools');
  const libraries = join(tools, 'browser-libs');
  const triplet = TRIPLETS[/** @type {keyof typeof TRIPLETS} */ (process.arch)];
  return {
    browsers: join(tools, 'ms-playwright'),
    libraries,
    libraryPath: [`usr/lib/${triplet}`, `lib/${triplet}`]
      .map((folder) => join(libraries, 'root', folder))
      .join(':'),
  };
}
