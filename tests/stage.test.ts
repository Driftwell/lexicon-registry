import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { listFiles } from '../scripts/lib/files.mjs';
import { stageLexicons } from '../scripts/lib/stage.mjs';

describe('staging Lexicons for code generation', () => {
  let temp: string;

  beforeEach(() => {
    temp = mkdtempSync(join(tmpdir(), 'stage-'));
  });

  afterEach(() => rmSync(temp, { recursive: true, force: true }));

  const write = (path: string) => {
    mkdirSync(dirname(join(temp, path)), { recursive: true });
    writeFileSync(join(temp, path), '{}');
  };
  const sources = () => [join(temp, 'ours'), join(temp, 'theirs')];

  it('copies the JSON of every folder into one', () => {
    write('ours/org/example/a.json');
    write('ours/.gitkeep');
    write('theirs/com/example/b.json');

    stageLexicons(sources(), join(temp, 'staged'));

    expect(listFiles(join(temp, 'staged'))).toEqual(['com/example/b.json', 'org/example/a.json']);
  });

  it('fails when two folders hold the same path', () => {
    write('ours/com/example/a.json');
    write('theirs/com/example/a.json');

    expect(() => stageLexicons(sources(), join(temp, 'staged'))).toThrow(
      'com/example/a.json is in both',
    );
    expect(existsSync(join(temp, 'staged'))).toBe(false);
  });
});
