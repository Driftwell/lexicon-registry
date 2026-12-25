import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { exampleProblems } from '../../../scripts/lib/examples.mjs';

const root = resolve(import.meta.dirname, '../../..');
const generated = join(root, 'packages/lexicons/src/generated');

describe('examples of our Lexicons', () => {
  it('are accepted or rejected by the generated validators, as their folder says', async () => {
    const problems = await exampleProblems({
      lexicons: join(root, 'lexicons'),
      examples: join(root, 'packages/lexicons/examples'),
      // Loaded by module path, which stays right when the namespace changes.
      load: (nsid) => import(join(generated, `${nsid.replaceAll('.', '/')}.defs.ts`)),
    });

    expect(problems).toEqual([]);
  });
});
