# Design

## Context

Three manifests: the root, `apps/registry`, `packages/lexicons`. Distributed: the package (`files`: `dist`, `vectors`; dependencies installed by the consumer) and the registry site (`apps/registry/src` plus production dependencies, per its Dockerfile). Nothing is bundled from a dependency.

### Result of the license check (2026-12-31, done while planning)

**Runtime dependencies** (`pnpm licenses list --prod`): MIT, ISC, Apache-2.0, `Apache-2.0 OR MIT`, BSD-2-Clause, 0BSD, BlueOak-1.0.0 (`minimatch`), CC0-1.0 (`spdx-license-ids`), PSF-2.0 (`argparse`, via `markdown-it`). None is missing or unknown.

**Third-party Lexicons.** The files and published records state no license; each comes from a repository with one:

| Types | Source | License and notice |
| --- | --- | --- |
| `com.atproto.*` | github.com/bluesky-social/atproto (`LICENSE.txt`) | MIT or Apache-2.0; Copyright (c) 2022-2026 Bluesky Social PBC, and Contributors |
| `community.lexicon.app.*` | github.com/lexicon-community/lexicon (`LICENSE`) | MIT; Copyright (c) 2024 Lexicon Community |
| `site.standard.*` | tangled.org/standard.site/lexicons (`LICENSE`), linked from standard.site | MIT; Copyright (c) 2025 Standard.site |
| `at.markpub.*` | github.com/AramZS/markpub.at (`LICENSE`), linked from markpub.at | MIT; Copyright (c) 2026 Aram Zucker-Scharff |

The `at.markpub`, `com.atproto` and `community.lexicon.app.defs` files have the same `defs` as upstream's main branch. `community.lexicon.app.entry` and `profile` differ from it (we lock the published CID). `site.standard` keeps TypeScript sources upstream, so its files were not compared.

**Development only** (not distributed), worth listing: LGPL-3.0-or-later (`@img/sharp-libvips-*`, also inside `@img/sharp-wasm32` and `-win32-*`, via `@atproto/dev-env`); MPL-2.0 (`axe-core`, `@axe-core/playwright`, `lightningcss*`); `lande@1.0.10` and `toygrad@2.6.0`, which pnpm reports as Unknown because `package.json` has no field, but whose `license` files are MIT. 66 lockfile entries are not installed on Linux x64; their npm registry metadata shows MIT, Apache-2.0, MPL-2.0 or the LGPL combinations above.

**Other committed third-party material:** the OpenSpec skills in `.agents/` and `.claude/` (frontmatter: MIT). `apps/registry/test/fixtures/*.json` are recorded answers of Lexicon Garden that quote Lexicons of many authors, one in full (`fm.freemix.license.grant`); **their license is unknown**.

## Goals / Non-Goals

**Goals:** the license, its record, and offline checks that keep both true.

**Non-Goals:** legal review; license headers in source files; a license notice on the site's pages; the Docker base image; editing `CLAUDE.md`.

## Decisions

**Fixtures do not block.** The task blocks on what is distributed, and names the package and the site; the fixtures are in neither (tests and the local fake source only). They are not relicensed: the README and `docs/licenses.md` say Apache-2.0 does not cover them. Replacing them with made-up samples is a possible follow-up for a person to decide.

**Allowed list:** `MIT`, `Apache-2.0`, `ISC`, `BSD-2-Clause`, `BSD-3-Clause`, `0BSD`, `BlueOak-1.0.0`, `CC0-1.0`, `PSF-2.0`. All are permissive and let a work that uses them be under Apache-2.0. BlueOak is permissive with a patent grant; CC0 is a public domain dedication (no patent grant, here only on a list of license IDs); PSF-2.0 is permissive and asks to keep its notice, which travels in the installed package. `BSD-3-Clause` is in no runtime dependency today but is as common as BSD-2. Anything else needs a deliberate edit of the list.

**Walk `node_modules`, not `pnpm licenses`.** The check starts at the `dependencies` of `apps/registry` and `packages/lexicons`, resolves each name as Node does from the real path of its parent, and follows `dependencies`, `optionalDependencies` and installed `peerDependencies`, reading each `package.json`. It runs offline, needs no pnpm on `PATH` (checks.sh has none when corepack is missing) and works in the symlinked copy of `tests/namespace-copy.test.ts`. A missing dependency or optional dependency fails, so a platform package cannot pass unseen; a missing peer marked optional is skipped. Alternative, parsing the lockfile: needs a YAML parser and still needs the installed manifests.

**License expressions:** a small evaluator for identifiers, `AND`, `OR` and parentheses. `OR` needs one allowed side, `AND` both. Anything else (`WITH`, `SEE LICENSE IN`, the old `licenses` array) fails.

**License text:** download from https://www.apache.org/licenses/LICENSE-2.0.txt in apply, copy unchanged (the appendix placeholders stay). The check compares both files with the SHA-256 of that download, kept in the script.

**Notices** go in `packages/lexicons/THIRD-PARTY-NOTICES.md`, added to `files`, with each copyright line and the MIT text. A file inside `third-party-lexicons/` would fail the lock check. The OpenSpec notice goes in `docs/licenses.md`, taken from its upstream `LICENSE`. The copyright line `Copyright 2026 The Driftwell authors` goes in the README.

**Inventory:** `docs/licenses.md` lists every package of the lock file grouped by license (from `pnpm licenses list --json`, plus the uninstalled ones). It is a dated record; the validator, not the list, guards later changes.

**Docker:** copy `LICENSE` into the image and allow it in `.dockerignore`, so a distributed image carries it.

**Changelog:** an `## Unreleased` section; no version bump or release.

**README and the namespace:** state `app.jaima`, `jaima.app` and `lexicon.jaima.app` as decisions not yet applied, and update the sentence "Until the project has a domain". No current check is expected to react; if one does, reword the text and leave the check alone. `CLAUDE.md` still says the Lexicons get a neutral domain; the task records the later decision, so follow the task and mention this in the final reply.

## Risks / Trade-offs

- [A repository license is taken to cover the published schema records] → the sources are recorded in `docs/licenses.md`, so a person can revisit it.
- [Consumers may resolve newer transitive versions than our lock file] → the check covers our lock only; say so in the doc.
- [A new third-party Lexicon gets no notice] → a test requires every locked type's namespace to be named in the notices file.
