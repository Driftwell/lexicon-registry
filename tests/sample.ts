import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach } from 'vitest';

/** A temporary folder for each test, and a way to write files into it. */
export function sampleFolder() {
  const folder = {
    path: '',
    /** Writes a file; anything but a string is written as JSON. */
    write(file: string, content: unknown) {
      mkdirSync(dirname(join(folder.path, file)), { recursive: true });
      writeFileSync(
        join(folder.path, file),
        typeof content === 'string' ? content : JSON.stringify(content),
      );
    },
  };
  beforeEach(() => {
    folder.path = mkdtempSync(join(tmpdir(), 'sample-'));
  });
  afterEach(() => rmSync(folder.path, { recursive: true, force: true }));
  return folder;
}
