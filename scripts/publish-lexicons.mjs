// Publishes our Lexicons. Without --confirm it only shows what it would do.
// See docs/publishing.md.
//
//   node scripts/publish-lexicons.mjs <group | type names...> [--confirm <list>] [--test]
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileResolveTxt, resolveTxt } from './lib/network.mjs';
import { publishLexicons } from './lib/publish.mjs';

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { confirm: { type: 'string' }, test: { type: 'boolean' } },
  });
  const { env } = process;
  // Read in test mode only: another repository folder and fake DNS answers.
  const fake = values.test ? env['LEXICON_TEST_DNS'] : undefined;
  await publishLexicons({
    root: (values.test && env['LEXICON_TEST_ROOT']) || resolve(import.meta.dirname, '..'),
    names: positionals,
    env,
    confirm: values.confirm,
    test: values.test,
    resolveTxt: fake ? fileResolveTxt(fake) : resolveTxt,
  });
} catch (error) {
  console.error(/** @type {Error} */ (error).message);
  process.exitCode = 1;
}
