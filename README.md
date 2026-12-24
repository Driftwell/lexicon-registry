# lexicon-registry

Shared Lexicon definitions for the Entity Layer, and a registry to find and reuse them.

**`org.example.*` is a placeholder namespace until the project has a domain. Lexicons under it MUST NOT be published to the network.**

## What this repository owns

- Our Lexicons: the types that the other projects share.
- The types package, `@driftwell/lexicons` (a working name). It is private and not on npm: other projects install it from a commit of this repository, so its built files are committed.
- The registry site and API (not built yet).

## Layout

Other projects point to these paths, so do not rename them.

| Path | Content |
| --- | --- |
| `lexicons/` | Our Lexicon JSON, in the path of its type name (`lexicons/org/example/license/statement.json`). The only hand-written source of types |
| `packages/lexicons/` | The types package: generated TypeScript, validators and rule functions |
| `packages/lexicons/dist/` | The built package, committed to git |
| `packages/lexicons/examples/<type name>/valid` and `/invalid` | Example JSON for each Lexicon |
| `packages/lexicons/vectors/<topic>/` | Test vectors in JSON that any implementation can run |
| `third-party-lexicons/` | Lexicons we reference but do not own, locked in `lexicons.json` |
| `docs/` | Rules and formats that a Lexicon cannot hold |
| `apps/registry/` | The registry site and API (empty for now) |

## Run the checks

```sh
bash scripts/validate.sh
```

It needs Linux (x86_64 or arm64), Node.js 22.19 or later, git, tar and network access to the npm registry and GitHub. It needs no root, account or secret. It installs pnpm, the packages and [`goat`](https://github.com/bluesky-social/goat) (checked against a SHA-256 kept in `scripts/lib/goat.mjs`), then lints, type checks, tests and builds. It fails if a fresh build differs from the committed `dist/`.

Slow tests belong in separate scripts that `validate.sh` does not run. There are none yet.

## Add or change a Lexicon

1. Write the JSON in `lexicons/`, in the path of its type name. Reuse a published Lexicon before defining one; [`docs/reuse.md`](docs/reuse.md) records what was reviewed, and a new type gets a row there.
2. Install the packages and build, which generates the code and writes `dist/`:

   ```sh
   corepack pnpm install
   corepack pnpm run build
   ```

3. Record a change to published paths or types in `CHANGELOG.md`.
4. Run the checks, then commit the source together with `dist/`.

Never edit `dist/` or `packages/lexicons/src/generated/` by hand.

## Reference a third-party Lexicon

This fetches it into `third-party-lexicons/` and locks it in `lexicons.json`. Then build and commit as above.

```sh
corepack pnpm exec lex install com.atproto.repo.strongRef --manifest lexicons.json --lexicons third-party-lexicons
```

Replace the type name with the one you need. Always pass both options: `lex install` deletes JSON files that the lock does not list from the folder it is given.
