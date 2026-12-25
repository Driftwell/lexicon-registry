/**
 * Prints the problems of a check and makes the process fail if there is any.
 *
 * @param {string} title
 * @param {string[]} problems
 */
export function report(title, problems) {
  if (problems.length === 0) return;
  console.error(title);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exitCode = 1;
}
