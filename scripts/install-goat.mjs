// Downloads the pinned goat into .tools/ and prints the path of the binary.
import { join, resolve } from 'node:path';
import { GOAT_VERSION, goatArchive, installGoat } from './lib/goat.mjs';

const root = resolve(import.meta.dirname, '..');
const binary = await installGoat({
  dir: join(root, '.tools', `goat-${GOAT_VERSION}`),
  archive: goatArchive(process.platform, process.arch),
});
console.log(binary);
