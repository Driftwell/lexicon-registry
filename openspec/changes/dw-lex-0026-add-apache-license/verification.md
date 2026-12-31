Result: PASS

# Verification of dw-lex-0026-add-apache-license (DW-LEX-0026)

All 12 tasks in `tasks.md` are done, and every requirement and scenario of the `licensing` spec is met. The code follows the design.

## Checked

- `openspec validate dw-lex-0026-add-apache-license --strict`: passes.
- `LICENSE` and `packages/lexicons/LICENSE` are identical (`cmp`) to a fresh download of https://www.apache.org/licenses/LICENSE-2.0.txt.
- The three `package.json` files name `Apache-2.0` and stay private.
- `node scripts/check-license.mjs`: passes, 155 runtime dependencies. This is a superset of `pnpm licenses list --prod` (the walk also finds `undici@6.29.2` and `undici@7.30.5`).
- `tests/license.test.ts` and `tests/namespace-copy.test.ts`: 34 tests pass.
- `bash scripts/test-install.sh`: passes, with the new check for `LICENSE` and the notices.
- `prettier --check .`: passes.
- `docs/licenses.md`: its inventory holds exactly the 766 packages of `pnpm-lock.yaml`. For the packages that `pnpm licenses list` reports, the licenses match, apart from the two documented cases (`lande`, `toygrad`). The licenses of the other packages (from the npm registry) were not checked again.
- The copyright lines of the four third-party Lexicon sources and of OpenSpec match their upstream `LICENSE` files.
- README, package README, changelog, `Dockerfile` and `.dockerignore` read as the design says.

## Not run

- `bash scripts/validate.sh`: the manager runs it next.
- `scripts/test-docker.sh`: not part of the validator. The apply step reported that it failed because containers in that VM could not reach the npm registry. It was not run again here, so the full image build still needs a run where containers have network access.

## Minor, not blocking

- `docs/licenses.md`, "Development dependencies": the last bullet calls `CC0-1.0` (`disposable-email-domains-js`) a license "outside the list above", but `CC0-1.0` is on the allowed list. Only `MIT-0` and `Unlicense` are outside it.
- `packages/lexicons/README.md` still says "until the project has a domain", while the root README now names the decided domain. The design only asked to change the root sentence.
