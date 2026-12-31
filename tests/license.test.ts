import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  LICENSE_FILES,
  MANIFESTS,
  checkDependencies,
  checkLicenseFiles,
  checkManifests,
  isAllowed,
} from '../scripts/lib/license.mjs';
import { sampleFolder } from './sample.js';

const root = resolve(import.meta.dirname, '..');

describe('license declarations', () => {
  const sample = sampleFolder();
  const good = { private: true, license: 'Apache-2.0' };

  it('passes manifests that name the license', () => {
    for (const file of MANIFESTS) sample.write(file, good);
    expect(checkManifests(sample.path, MANIFESTS)).toEqual([]);
  });

  it.each([undefined, 'MIT'])('fails on the license %s and names the file', (license) => {
    sample.write('package.json', { private: true, license });
    expect(checkManifests(sample.path, ['package.json'])).toEqual([
      'package.json: "license" must be "Apache-2.0"',
    ]);
  });

  it('fails on a missing manifest and on one that is not private', () => {
    sample.write('package.json', { license: 'Apache-2.0' });
    expect(checkManifests(sample.path, ['package.json', 'other/package.json'])).toEqual([
      'package.json: "private" must be true',
      'other/package.json: missing',
    ]);
  });

  const copyLicenses = () => {
    for (const file of LICENSE_FILES) {
      sample.write(file, '');
      cpSync(join(root, file), join(sample.path, file));
    }
  };

  it('passes the unchanged license files', () => {
    copyLicenses();
    expect(checkLicenseFiles(sample.path)).toEqual([]);
  });

  it.each(LICENSE_FILES)('fails when %s is missing or edited', (file) => {
    copyLicenses();
    rmSync(join(sample.path, file));
    expect(checkLicenseFiles(sample.path)).toEqual([`${file}: missing`]);
    writeFileSync(join(sample.path, file), 'Apache License\n');
    expect(checkLicenseFiles(sample.path)).toEqual([`${file}: not the unchanged Apache-2.0 text`]);
  });
});

describe('license expressions', () => {
  it.each([
    'MIT',
    'Apache-2.0 OR MIT',
    '(GPL-3.0-only OR MIT)',
    'MIT AND ISC',
    'GPL-3.0-only AND MIT OR ISC',
    '(MIT OR GPL-3.0-only) AND Apache-2.0',
  ])('allows %s', (expression) => {
    expect(isAllowed(expression)).toBe(true);
  });

  it.each([
    '',
    'GPL-3.0-only',
    'GPL-3.0-only OR LGPL-3.0-or-later',
    'MIT AND GPL-3.0-only',
    'MIT AND (GPL-3.0-only OR MPL-2.0)',
    'Apache-2.0 WITH LLVM-exception',
    'SEE LICENSE IN LICENSE.md',
    'UNLICENSED',
    'MIT OR',
    '(MIT',
    'MIT ISC',
  ])('refuses "%s"', (expression) => {
    expect(isAllowed(expression)).toBe(false);
  });
});

describe('runtime dependency licenses', () => {
  const sample = sampleFolder();
  const part = (manifest: object) => sample.write('app/package.json', { name: 'app', ...manifest });
  const install = (name: string, manifest: object) =>
    sample.write(`node_modules/${name}/package.json`, { name, version: '1.0.0', ...manifest });
  const check = () => checkDependencies(sample.path, ['app']);

  it('fails on a disallowed transitive license and names the package', () => {
    part({ dependencies: { a: '1' } });
    install('a', { license: 'MIT', dependencies: { b: '1' } });
    install('b', { license: 'GPL-3.0-only' });
    expect(check()).toEqual({
      problems: ['b@1.0.0: license "GPL-3.0-only" is not allowed'],
      checked: ['a@1.0.0', 'b@1.0.0'],
    });
  });

  it('checks the nearest installed version', () => {
    part({ dependencies: { a: '1', b: '1' } });
    install('a', { license: 'MIT', dependencies: { b: '2' } });
    install('b', { license: 'MIT' });
    install('a/node_modules/b', { name: 'b', version: '2.0.0', license: 'GPL-3.0-only' });
    expect(check().problems).toEqual(['b@2.0.0: license "GPL-3.0-only" is not allowed']);
  });

  it('reports an aliased package by its own name', () => {
    part({ dependencies: { alias: 'npm:real@1' } });
    install('alias', { name: 'real', license: 'GPL-3.0-only' });
    expect(check().problems).toEqual(['real@1.0.0: license "GPL-3.0-only" is not allowed']);
  });

  it('accepts a choice with an allowed option, not a combination with a refused one', () => {
    part({ dependencies: { either: '1', both: '1' } });
    install('either', { license: 'Apache-2.0 OR MIT' });
    install('both', { license: 'MIT AND GPL-3.0-only' });
    expect(check().problems).toEqual(['both@1.0.0: license "MIT AND GPL-3.0-only" is not allowed']);
  });

  it('fails on a missing license, also in the old list form', () => {
    part({ dependencies: { none: '1', old: '1' } });
    install('none', {});
    install('old', { licenses: [{ type: 'MIT' }] });
    expect(check().problems).toEqual([
      'none@1.0.0: no readable license',
      'old@1.0.0: no readable license',
    ]);
  });

  it('fails on a dependency, optional dependency or peer that is not installed', () => {
    part({
      dependencies: { gone: '1' },
      optionalDependencies: { platform: '1' },
      peerDependencies: { peer: '1' },
    });
    expect(check().problems).toEqual(
      ['gone', 'platform', 'peer'].map(
        (name) => `${name}, needed by app: not installed, cannot be checked`,
      ),
    );
  });

  it('skips an absent optional peer and checks an installed one', () => {
    const optional = { optional: true };
    part({
      peerDependencies: { absent: '1', present: '1' },
      peerDependenciesMeta: { absent: optional, present: optional },
    });
    install('present', { license: 'GPL-3.0-only' });
    expect(check().problems).toEqual(['present@1.0.0: license "GPL-3.0-only" is not allowed']);
  });

  it('ignores development dependencies', () => {
    part({ devDependencies: { tool: '1' } });
    install('tool', { license: 'GPL-3.0-only' });
    expect(check()).toEqual({ problems: [], checked: [] });
  });
});

describe('third-party notices', () => {
  it('names the namespace of every locked third-party Lexicon', () => {
    const notices = readFileSync(join(root, 'packages/lexicons/THIRD-PARTY-NOTICES.md'), 'utf8');
    const named = [...notices.matchAll(/`([a-z0-9.-]+\.)\*`/gi)].map((match) => match[1] ?? '');
    const lock = JSON.parse(readFileSync(join(root, 'lexicons.json'), 'utf8')) as {
      lexicons: string[];
      resolutions: Record<string, unknown>;
    };
    const types = [...lock.lexicons, ...Object.keys(lock.resolutions)];
    expect(types.length).toBeGreaterThan(0);
    expect(types.filter((type) => !named.some((prefix) => type.startsWith(prefix)))).toEqual([]);
  });
});
