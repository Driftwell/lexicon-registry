// Changes the namespace of a copy of this repository, then runs the checks in
// it, and again as after a publication.
import { execFileSync } from 'node:child_process';
import { cpSync, lstatSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readNamespace } from '../scripts/lib/namespace.mjs';
import { sampleFolder } from './sample.js';

const root = resolve(import.meta.dirname, '..');
/** Set in the copy, so that its tests do not copy it again. */
const SKIP = 'LEXICON_SKIP_NAMESPACE_COPY';

const files = (cwd: string) =>
  execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd,
    encoding: 'utf8',
  })
    .split('\0')
    .filter(Boolean);

type Status = Record<string, { group: string; state: string; uri?: string; cid?: string }>;

/** Changes every entry of a status file of the copy. */
function editStatus(path: string, edit: (type: string, entry: Status[string]) => Status[string]) {
  const status = JSON.parse(readFileSync(path, 'utf8')) as Status;
  const entries = Object.entries(status).map(([type, entry]) => [type, edit(type, entry)]);
  writeFileSync(path, `${JSON.stringify(Object.fromEntries(entries), null, 2)}\n`);
}

function runChecks(options: { cwd: string; env: NodeJS.ProcessEnv; stdio: 'pipe' }, when: string) {
  try {
    execFileSync('bash', ['scripts/checks.sh'], { ...options, maxBuffer: 64 * 1024 * 1024 });
  } catch (error) {
    const { stdout, stderr } = error as { stdout: Buffer; stderr: Buffer };
    throw new Error(`checks.sh failed in the copy ${when}:\n${stdout}${stderr}`, { cause: error });
  }
}

describe.skipIf(process.env[SKIP])('a second namespace on a copy of the repository', () => {
  const sample = sampleFolder();

  it('leaves no old name behind, and the checks pass', { timeout: 2_400_000 }, () => {
    const copy = sample.path;
    const previous = readNamespace(root);
    const next = previous === 'net.second.space' ? 'net.third.space' : 'net.second.space';
    for (const file of files(root)) {
      // Git still lists a file that was deleted or moved but not yet committed.
      if (!lstatSync(join(root, file), { throwIfNoEntry: false })) continue;
      mkdirSync(dirname(join(copy, file)), { recursive: true });
      // Some tracked entries are symlinks, which stay links.
      cpSync(join(root, file), join(copy, file), { recursive: true, verbatimSymlinks: true });
    }
    for (const link of [
      'node_modules',
      'packages/lexicons/node_modules',
      'apps/registry/node_modules',
      '.tools',
    ]) {
      symlinkSync(join(root, link), join(copy, link));
    }

    // One of everything that holds a type name.
    const type = `${previous}.sampleCopy.note`;
    const path = type.replaceAll('.', '/');
    sample.write(`lexicons/${path}.json`, {
      lexicon: 1,
      id: type,
      defs: {
        main: {
          type: 'record',
          description: 'A sample note.',
          key: 'tid',
          record: {
            type: 'object',
            required: ['text'],
            properties: { text: { type: 'string', maxLength: 100, maxGraphemes: 10 } },
          },
        },
      },
    });
    // A published name cannot change, so the copy starts as before any publication.
    for (const folder of ['lexicons', 'lexicons-released']) {
      editStatus(join(copy, folder, 'status.json'), (_, { group, state }) => ({
        group,
        state: state === 'published' ? 'ready' : state,
      }));
    }
    const statusFile = JSON.parse(readFileSync(join(copy, 'lexicons/status.json'), 'utf8'));
    sample.write('lexicons/status.json', {
      ...statusFile,
      [type]: { group: 'stage-1', state: 'draft' },
    });
    sample.write(
      `lexicons-released/${path}.json`,
      readFileSync(join(copy, `lexicons/${path}.json`), 'utf8'),
    );
    sample.write(`packages/lexicons/examples/${type}/valid/a.json`, { $type: type, text: 'a' });
    sample.write(`packages/lexicons/examples/${type}/invalid/b.json`, { $type: type });
    sample.write(
      'scripts/vectors/sample-copy.mjs',
      `import { createHash } from 'node:crypto';

export function generate() {
  const hash = createHash('sha256').update('${type}').digest('hex');
  return { 'hash.json': JSON.stringify({ type: '${type}', hash }) + '\\n' };
}
`,
    );
    sample.write('docs/sample-copy.md', `The type \`${type}\` is in \`lexicons/${path}.json\`.\n`);

    const options = { cwd: copy, env: { ...process.env, [SKIP]: '1' }, stdio: 'pipe' } as const;
    execFileSync('git', ['init', '-q'], options);
    execFileSync(process.execPath, ['scripts/set-namespace.mjs', next], options);

    const old = [previous, previous.replaceAll('.', '/')];
    const leftovers = files(copy)
      .filter((file) => file !== 'docs/spec.md' && file !== 'CHANGELOG.md')
      .filter((file) => {
        // Links, such as those to the installed tools, have no content of their own.
        if (lstatSync(join(copy, file)).isSymbolicLink()) return false;
        const content = readFileSync(join(copy, file), 'utf8');
        return old.some((name) => file.includes(name) || content.includes(name));
      });
    expect(leftovers).toEqual([]);

    runChecks(options, 'after the namespace change');

    editStatus(join(copy, 'lexicons/status.json'), (name, entry) =>
      entry.state === 'draft'
        ? entry
        : {
            ...entry,
            state: 'published',
            uri: `at://did:plc:sample/com.atproto.lexicon.schema/${name}`,
            cid: 'bafyreiac547jcgdr2w5la2wzs3ex2raczsbiaasde3mbxe2t5kwirkljvq',
          },
    );
    runChecks(options, 'after a publication');
  });
});
