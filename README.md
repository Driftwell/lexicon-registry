# lexicon-registry

Shared Lexicon definitions for Jaima, and a registry to find and reuse them.

**Our types still use a placeholder namespace, kept in `namespace.json`. Lexicons under it MUST NOT be published to the network.**

Decided, and not yet applied here (DW-LEX-0002):

- Namespace: `app.jaima`
- Domain: `jaima.app`
- Registry site and publishing account: `lexicon.jaima.app`

## What this repository owns

- Our Lexicons: the types that the other projects share.
- The types package, `@driftwell/lexicons` (a working name). It is private and not on npm: other projects install it from a commit of this repository, so its built files are committed.
- The registry site and API (not online yet).

## Layout

Other projects point to these paths, so do not rename them.

| Path | Content |
| --- | --- |
| `lexicons/` | Our Lexicon JSON, in the path of its type name (`lexicons/org/example/license/statement.json`). The only hand-written source of types. `status.json` in it records the group and state of each type |
| `lexicons-released/` | A copy of `lexicons/` from the last package release, to find breaking changes. Written by the release command; never edit it |
| `namespace.json` | The namespace of our types |
| `lint-exceptions.json` | Lint warnings that are accepted, each with a reason |
| `packages/lexicons/` | The types package: generated TypeScript, validators and rule functions. Its [README](packages/lexicons/README.md) is for consumers |
| `packages/lexicons/dist/` | The built package, committed to git |
| `packages/lexicons/examples/<type name>/valid` and `/invalid` | Example JSON for each Lexicon |
| `packages/lexicons/vectors/<topic>/` | Test vectors in JSON that any implementation can run |
| `third-party-lexicons/` | Lexicons we reference but do not own, locked in `lexicons.json` |
| `docs/` | Rules and formats that a Lexicon cannot hold: [public records](docs/public-records.md), [images](docs/images.md), [address proof](docs/address-proof.md), [private item addresses and versions](docs/entity-uri.md), [registry queries](docs/registry-queries.md), [service listing](docs/service-listing.md), [vouches](docs/vouches.md), [layer records](docs/layer-records.md), [layer methods](docs/layer-methods.md), [files of private items](docs/files.md), [planned moves](docs/move.md), [connect requests](docs/connect.md), [signed copies and notices](docs/signed-copies.md), [mail records](docs/mail-records.md), [the inbox](docs/inbox.md). How to [publish the Lexicons](docs/publishing.md) and to [write a record check](docs/check-template.md). Also how to run the [registry site](docs/registry-site.md). The [license check](docs/licenses.md) |
| `scripts/` | The checks and commands; `scripts/vectors/` holds the generators of test vectors |
| `apps/registry/` | The registry site and API ([how to run it](docs/registry-site.md)) |

## Run the checks

```sh
bash scripts/validate.sh
```

It needs Linux (x86_64 or arm64), Node.js 22.19 or later, git, tar and network access to the npm registry, GitHub and Playwright's download server. It needs no root, account or secret. It installs pnpm, the packages and [`goat`](https://github.com/bluesky-social/goat) (checked against a SHA-256 kept in `scripts/lib/goat.mjs`), and a headless Chromium for the browser tests. System libraries that the browser lacks are unpacked into `.tools/` with `apt-get download`, which needs apt and current package lists; on other systems, install them first. Then it runs `scripts/checks.sh`: the Lexicon checks ([`docs/conventions.md`](docs/conventions.md) explains them), lint, type checks, tests (browser tests included) and the build. It fails if a fresh build differs from the committed `dist/`. Last, `scripts/test-install.sh` installs the package from a commit into an empty project.

Slow tests belong in separate scripts that `validate.sh` does not run:

- `bash scripts/test-docker.sh` builds the image of the registry site and sends it a request. Needs Docker.

## Add or change a Lexicon

The modelling rules and what each check requires are in [`docs/conventions.md`](docs/conventions.md).

1. Write the JSON in `lexicons/`, in the path of its type name. Reuse a published Lexicon before defining one; [`docs/reuse.md`](docs/reuse.md) records what was reviewed, and a new type gets a row there, and an entry in the rules map of the [registry site](docs/conventions.md#add-a-type). Give each type an entry in `lexicons/status.json`, and valid and invalid examples.
2. Install the packages and build, which generates the code and writes `dist/`:

   ```sh
   corepack pnpm install
   corepack pnpm run build
   ```

3. Record a change to published paths or types in `CHANGELOG.md`.
4. Run the checks, then commit the source together with `dist/`.

Never edit `dist/` or `packages/lexicons/src/generated/` by hand.

## Release the package

Add a `## <version>` section to `CHANGELOG.md`, then:

```sh
corepack pnpm run release <version>
```

It sets the version, builds `dist/` and copies `lexicons/` to `lexicons-released/`. It does not commit, push, tag or publish. See [`docs/conventions.md`](docs/conventions.md#releasing-the-package) for the version rules.

## Publish

Publishing is public and hard to undo, and is done by a person. Follow [`docs/publishing.md`](docs/publishing.md).

| Command | What it does |
| --- | --- |
| `corepack pnpm run publish-lexicons <group>` | Shows what publishing would do. It writes only with `--confirm` and the list that it printed |
| `corepack pnpm run check-published` | Checks that published types resolve and match the repository. Changes nothing |
| `corepack pnpm run check-records` | Checks our public records with two accounts, and deletes them again |

## Change the namespace

```sh
corepack pnpm run set-namespace <new namespace>
```

It renames the namespace everywhere except `docs/spec.md` and `CHANGELOG.md`, and rebuilds what is generated. See [`docs/conventions.md`](docs/conventions.md#the-namespace).

## Reference a third-party Lexicon

This fetches it into `third-party-lexicons/` and locks it in `lexicons.json`. Then build and commit as above.

```sh
corepack pnpm exec lex install com.atproto.repo.strongRef --manifest lexicons.json --lexicons third-party-lexicons
```

Replace the type name with the one you need. Always pass both options: `lex install` deletes JSON files that the lock does not list from the folder it is given.

## License

[Apache-2.0](LICENSE). Copyright 2026 The Driftwell authors.

Apache-2.0 does not cover the third-party material in this repository, which keeps its own licenses:

- The Lexicons in `third-party-lexicons/`. Their [notices](packages/lexicons/THIRD-PARTY-NOTICES.md) are also in the types package.
- The recorded answers of another service in `apps/registry/test/fixtures/`, which quote Lexicons of other authors under unknown licenses.
- The OpenSpec skills in `.agents/` and `.claude/` (MIT).

[`docs/licenses.md`](docs/licenses.md) records what was checked.
