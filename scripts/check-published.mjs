// Checks that every published Lexicon resolves and matches the repository. It
// needs no account and changes nothing, so it can run on a schedule.
//
//   node scripts/check-published.mjs [--test]
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { checkPublished } from './lib/check-published.mjs';
import { fileResolveTxt, resolveTxt } from './lib/network.mjs';
import { report } from './lib/report.mjs';

try {
  const { values } = parseArgs({ options: { test: { type: 'boolean' } } });
  const { env } = process;
  // Read in test mode only: another repository folder and fake DNS answers.
  const fake = values.test ? env['LEXICON_TEST_DNS'] : undefined;
  report(
    'Published Lexicons that do not match:',
    await checkPublished({
      root: (values.test && env['LEXICON_TEST_ROOT']) || resolve(import.meta.dirname, '..'),
      env,
      test: values.test,
      resolveTxt: fake ? fileResolveTxt(fake) : resolveTxt,
    }),
  );
} catch (error) {
  console.error(/** @type {Error} */ (error).message);
  process.exitCode = 1;
}
