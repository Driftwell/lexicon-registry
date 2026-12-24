import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { compareBuilds, ignoredFiles } from '../scripts/lib/dist.mjs';

let temp: string;

beforeEach(() => {
  temp = mkdtempSync(join(tmpdir(), 'dist-'));
});

afterEach(() => rmSync(temp, { recursive: true, force: true }));

describe('comparing builds', () => {
  let fresh: string;
  let committed: string;

  beforeEach(() => {
    fresh = join(temp, 'fresh');
    committed = join(temp, 'committed');
    mkdirSync(join(fresh, 'sub'), { recursive: true });
    writeFileSync(join(fresh, 'index.js'), 'export {};\n');
    writeFileSync(join(fresh, 'sub/a.js'), 'a\n');
    cpSync(fresh, committed, { recursive: true });
  });

  it('passes identical folders', () => {
    expect(compareBuilds(fresh, committed)).toEqual([]);
  });

  it('names an edited file', () => {
    writeFileSync(join(committed, 'sub/a.js'), 'b\n');
    expect(compareBuilds(fresh, committed)).toEqual(['differs: sub/a.js']);
  });

  it('names an added file', () => {
    writeFileSync(join(committed, 'extra.js'), '');
    expect(compareBuilds(fresh, committed)).toEqual(['not produced by the build: extra.js']);
  });

  it('names a removed file', () => {
    rmSync(join(committed, 'sub/a.js'));
    expect(compareBuilds(fresh, committed)).toEqual(['missing: sub/a.js']);
  });
});

describe('ignored built files', () => {
  it('names a file that an ignore rule keeps out of git', () => {
    execFileSync('git', ['init', '--quiet'], { cwd: temp });
    mkdirSync(join(temp, 'dist'));
    writeFileSync(join(temp, 'dist/kept.js'), '');
    expect(ignoredFiles(temp, 'dist')).toEqual([]);

    writeFileSync(join(temp, '.gitignore'), '*.log\n');
    writeFileSync(join(temp, 'dist/debug.log'), '');
    expect(ignoredFiles(temp, 'dist')).toEqual(['dist/debug.log']);
  });
});
