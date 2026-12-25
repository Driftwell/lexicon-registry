import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { vectorProblems, writeVectors } from '../scripts/lib/vectors.mjs';
import { sampleFolder } from './sample.js';

// Signs with a fixed test key. Ed25519 signatures are deterministic.
const generator = `
import { createPrivateKey, sign } from 'node:crypto';
const key = createPrivateKey({
  key: Buffer.from('302e020100300506032b657004220420' + '07'.repeat(32), 'hex'),
  format: 'der',
  type: 'pkcs8',
});
export function generate() {
  const body = { type: 'net.sample.note.post', at: '2026-01-01T00:00:00Z' };
  const signature = sign(null, Buffer.from(JSON.stringify(body)), key).toString('base64');
  return { 'signed.json': JSON.stringify({ ...body, signature }) + '\\n' };
}
`;

describe('generated test vectors', () => {
  const sample = sampleFolder();
  const generators = () => join(sample.path, 'generators');
  const vectors = () => join(sample.path, 'vectors');
  const signed = () => join(vectors(), 'signed-copy/signed.json');

  beforeEach(async () => {
    sample.write('generators/signed-copy.mjs', generator);
    await writeVectors(generators(), vectors());
  });

  it('are the same bytes on every run', async () => {
    const first = readFileSync(signed());
    await writeVectors(generators(), vectors());
    expect(readFileSync(signed())).toEqual(first);
    expect(await vectorProblems(generators(), vectors())).toEqual([]);
  });

  it('fail when a file is edited', async () => {
    sample.write('vectors/signed-copy/signed.json', '{}');
    expect(await vectorProblems(generators(), vectors())).toEqual([
      'differs: signed-copy/signed.json',
    ]);
  });

  it('fail when a file is added', async () => {
    sample.write('vectors/signed-copy/extra.json', '{}');
    expect(await vectorProblems(generators(), vectors())).toEqual([
      'not generated: signed-copy/extra.json',
    ]);
  });

  it('fail when a file is removed', async () => {
    rmSync(signed());
    expect(await vectorProblems(generators(), vectors())).toEqual([
      'missing: signed-copy/signed.json',
    ]);
  });

  it('leave hand-written topics alone', async () => {
    sample.write('vectors/addresses/cases.json', '[]');
    expect(await vectorProblems(generators(), vectors())).toEqual([]);
  });
});
