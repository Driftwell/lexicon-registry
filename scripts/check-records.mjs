// An end-to-end check of our public records with two accounts. It deletes the
// records that it creates. See docs/publishing.md.
//
//   node scripts/check-records.mjs
import { resolve } from 'node:path';
import { checkRecords } from './lib/check-records.mjs';
import { fileResolveTxt, isLoopbackUrl, resolveTxt } from './lib/network.mjs';

const { env } = process;
const controller = new AbortController();
// `on`, not `once`: a second signal must not stop the deletion of the records.
for (const signal of /** @type {const} */ (['SIGINT', 'SIGTERM'])) {
  process.on(signal, () => controller.abort(new Error(`stopped by ${signal}`)));
}
// Fake DNS answers, read only for a PDS on this machine, for tests.
const fake = isLoopbackUrl(env['LEXICON_CHECK_PDS'] ?? '') ? env['LEXICON_TEST_DNS'] : undefined;

try {
  await checkRecords({
    root: resolve(import.meta.dirname, '..'),
    env,
    resolveTxt: fake ? fileResolveTxt(fake) : resolveTxt,
    signal: controller.signal,
  });
} catch (error) {
  console.error(/** @type {Error} */ (error).message);
  process.exitCode = 1;
}
