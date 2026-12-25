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
    write('ours/net/sample/a.json');
    write('ours/.gitkeep');
    write('ours/status.json');
    write('theirs/com/sample/b.json');

    stageLexicons(sources(), join(temp, 'staged'));

    expect(listFiles(join(temp, 'staged'))).toEqual(['com/sample/b.json', 'net/sample/a.json']);
  });

  it('fails when two folders hold the same path', () => {
    write('ours/com/sample/a.json');
    write('theirs/com/sample/a.json');

    expect(() => stageLexicons(sources(), join(temp, 'staged'))).toThrow(
      'com/sample/a.json is in both',
    );
    expect(existsSync(join(temp, 'staged'))).toBe(false);
  });
});
