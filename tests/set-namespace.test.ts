import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { listFiles } from '../scripts/lib/files.mjs';
import { setNamespace } from '../scripts/lib/set-namespace.mjs';
import { sampleFolder } from './sample.js';

describe('changing the namespace of a sample repository', () => {
  const sample = sampleFolder();
  const read = (file: string) => readFileSync(join(sample.path, file), 'utf8');
  const snapshot = () =>
    listFiles(sample.path)
      .filter((file) => !file.startsWith('.git/'))
      .map((file) => [file, read(file)]);
  const status = (state: string) => ({ 'net.sample.note.post': { group: 'stage-1', state } });
  const history = 'Old: net.sample, net/sample.\n';

  beforeEach(() => {
    execFileSync('git', ['init', '-q'], { cwd: sample.path });
    sample.write('namespace.json', { namespace: 'net.sample' });
    sample.write('lexicons/net/sample/note/post.json', { id: 'net.sample.note.post' });
    sample.write('lexicons/status.json', status('draft'));
    sample.write('lexicons-released/net/sample/note/post.json', { id: 'net.sample.note.post' });
    sample.write('examples/net.sample.note.post/valid/a.json', { $type: 'net.sample.note.post' });
    sample.write('third-party-lexicons/com/other/thing.json', { id: 'com.other.thing' });
    sample.write('other.md', 'net.samples, subnet.sample and net/sample-two stay.\n');
    sample.write('docs/spec.md', history);
    sample.write('CHANGELOG.md', `## Unreleased\n\n- Breaking: net.sample.note.post\n${history}`);
  });

  it('changes names and paths, but not the spec or the changelog', () => {
    const changelog = read('CHANGELOG.md');
    const result = setNamespace(sample.path, 'app.drift.entity');

    expect(result).toEqual({
      previous: 'net.sample',
      redeclare: ['app.drift.entity.note.post'],
    });
    expect(read('lexicons/app/drift/entity/note/post.json')).toContain('app.drift.entity.note');
    expect(read('lexicons-released/app/drift/entity/note/post.json')).toContain('app.drift');
    expect(read('examples/app.drift.entity.note.post/valid/a.json')).toContain('app.drift');
    expect(read('lexicons/status.json')).toContain('app.drift.entity.note.post');
    expect(read('namespace.json')).toContain('app.drift.entity');
    expect(existsSync(join(sample.path, 'lexicons/net'))).toBe(false);
    expect(read('other.md')).toContain('net.samples, subnet.sample and net/sample-two');
    expect(read('docs/spec.md')).toBe(history);
    expect(read('CHANGELOG.md')).toBe(changelog);
  });

  it.each([
    ['an invalid namespace', 'Net.Sample', 'not a valid namespace'],
    ['a single label', 'app', 'not a valid namespace'],
    ['one that contains the old one', 'net.sample.more', 'contains'],
    ['one that collides with a third-party Lexicon', 'com.other', 'collides'],
  ])('refuses %s and writes nothing', (_case, next, message) => {
    const before = snapshot();
    expect(() => setNamespace(sample.path, next)).toThrow(message);
    expect(snapshot()).toEqual(before);
  });

  it.each(['lexicons', 'lexicons-released'])('refuses when %s has a published type', (folder) => {
    sample.write(`${folder}/status.json`, status('published'));
    const before = snapshot();
    expect(() => setNamespace(sample.path, 'app.drift')).toThrow('is published');
    expect(snapshot()).toEqual(before);
  });

  it('refuses to move a file over another', () => {
    sample.write('lexicons/app/drift/note/post.json', {});
    const before = snapshot();
    expect(() => setNamespace(sample.path, 'app.drift')).toThrow('exists');
    expect(snapshot()).toEqual(before);
  });
});
