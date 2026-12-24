import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const GOAT_VERSION = '0.2.11';

/** Release archives by `process.arch`, Linux only, with their SHA-256. */
const ARCHIVES = {
  x64: {
    name: 'goat_Linux_x86_64.tar.gz',
    sha256: '78b8be777feb291dbb3ffa40d6725af982b0d8340953d2202603bab29e303570',
  },
  arm64: {
    name: 'goat_Linux_arm64.tar.gz',
    sha256: 'def52397762343c0259711322202ea0a27348f845f00e81e6b5d94789c22426f',
  },
};

/**
 * @param {string} platform
 * @param {string} arch
 */
export function goatArchive(platform, arch) {
  const archive =
    platform === 'linux' && (arch === 'x64' || arch === 'arm64') ? ARCHIVES[arch] : undefined;
  if (archive === undefined) {
    throw new Error(`goat is set up for Linux on x86_64 or arm64 only, not ${platform} ${arch}`);
  }
  return {
    ...archive,
    url: `https://github.com/bluesky-social/goat/releases/download/v${GOAT_VERSION}/${archive.name}`,
  };
}

/** @param {string} path */
const sha256Of = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');

/** @param {string} url */
async function fetchBytes(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(300_000) });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

/**
 * Puts a verified `goat` binary in `dir`. A kept archive is checked again on
 * every run, and nothing is unpacked unless its checksum matches.
 *
 * @param {object} options
 * @param {string} options.dir
 * @param {{ name: string, url: string, sha256: string }} options.archive
 * @param {(url: string) => Promise<Uint8Array>} [options.download]
 * @returns {Promise<string>} Path of the binary.
 */
export async function installGoat({ dir, archive, download = fetchBytes }) {
  const binary = join(dir, 'goat');
  const kept = join(dir, archive.name);
  mkdirSync(dir, { recursive: true });
  rmSync(binary, { force: true });

  if (!existsSync(kept) || sha256Of(kept) !== archive.sha256) {
    rmSync(kept, { force: true });
    const partial = `${kept}.partial`;
    writeFileSync(partial, await download(archive.url));
    const actual = sha256Of(partial);
    if (actual !== archive.sha256) {
      rmSync(partial);
      throw new Error(
        `SHA-256 of ${archive.name} is ${actual}, expected ${archive.sha256}. Not unpacked.`,
      );
    }
    renameSync(partial, kept);
  }

  execFileSync('tar', ['-xzf', kept, '-C', dir, 'goat']);
  return binary;
}
