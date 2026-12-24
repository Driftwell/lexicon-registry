import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { goatArchive, installGoat } from '../scripts/lib/goat.mjs';

describe('installing goat', () => {
  let temp: string;
  let dir: string;
  let bytes: Buffer;
  let sha256: string;

  beforeEach(() => {
    temp = mkdtempSync(join(tmpdir(), 'goat-'));
    dir = join(temp, 'tools');
    writeFileSync(join(temp, 'goat'), '#!/bin/sh\necho stand-in\n', { mode: 0o755 });
    execFileSync('tar', ['-czf', 'archive.tar.gz', 'goat'], { cwd: temp });
    bytes = readFileSync(join(temp, 'archive.tar.gz'));
    sha256 = createHash('sha256').update(bytes).digest('hex');
  });

  afterEach(() => rmSync(temp, { recursive: true, force: true }));

  const archive = () => ({ name: 'goat.tar.gz', url: 'unused:', sha256 });

  it('unpacks an archive whose checksum matches', async () => {
    const binary = await installGoat({ dir, archive: archive(), download: async () => bytes });

    expect(execFileSync(binary, { encoding: 'utf8' })).toBe('stand-in\n');
  });

  it('fails on a wrong checksum before unpacking', async () => {
    const download = async () => Buffer.concat([bytes, Buffer.from('tampered')]);

    await expect(installGoat({ dir, archive: archive(), download })).rejects.toThrow('SHA-256');
    expect(existsSync(join(dir, 'goat'))).toBe(false);
    expect(existsSync(join(dir, 'goat.tar.gz'))).toBe(false);
  });

  it('does not use a kept archive or binary that no longer matches', async () => {
    await installGoat({ dir, archive: archive(), download: async () => bytes });
    writeFileSync(join(dir, 'goat.tar.gz'), 'tampered');
    const download = async () => Buffer.from('also tampered');

    await expect(installGoat({ dir, archive: archive(), download })).rejects.toThrow('SHA-256');
    expect(existsSync(join(dir, 'goat'))).toBe(false);
  });

  it('rejects other systems', () => {
    expect(() => goatArchive('darwin', 'arm64')).toThrow('Linux');
  });
});
