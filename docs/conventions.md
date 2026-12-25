# Lexicon conventions

How to model a type, and what the checks require of it. A published field cannot be taken back, so read this before adding one.

## Modelling rules

From the [Lexicon Style Guide](https://atproto.com/guides/lexinomicon). The checks enforce only part of them, so review each new type against this list.

- **Names:** a record is a singular noun (`statement`, not `statements`). A query, procedure or subscription is a verb and a noun (`getStatement`).
- **Open sets:** list suggested strings in `knownValues`, not `enum`. An `enum` closes the set.
- **Unions:** keep them open (no `closed: true`), so that a later version can add a type.
- **Descriptions:** every `main` definition has a `description`.
- **Strings:** give free strings a length limit (`maxLength`, and `maxGraphemes` for text that people read). Limits cannot be made stricter later.
- **Required fields:** put a field in `required` only when the value is useless without it. A required field can never be removed or become optional.
- **Accounts:** name them by DID, not by handle.
- **Numbers:** there are no floats, because the atproto data model has none. Use integers.

## Add a type

For a type named `<namespace>.group.name`, where the namespace is the value in `namespace.json`:

1. Write `lexicons/<namespace as folders>/group/name.json`. The path must match the `id`.
2. Add its entry to `lexicons/status.json`.
3. Add at least one valid and one invalid example.
4. Add a row to [`reuse.md`](reuse.md).
5. Write its rules in a document in `docs/`, and say where they are in the `RULES` map of `apps/registry/src/content.ts`, so that the registry site shows them. A test fails without the entry.
6. Run `corepack pnpm run build`, record the change in `CHANGELOG.md`, then run `bash scripts/validate.sh`.

## Checks

`bash scripts/validate.sh` installs what is needed, then runs `scripts/checks.sh`, which holds every check. Once installed, `bash scripts/checks.sh` repeats them without the installs. Each check below can also run alone.

### Type names and status

`node scripts/check-status.mjs`

Every Lexicon is inside the namespace, its path matches its `id`, and `lexicons/status.json` lists exactly our types:

```json
{
  "<namespace>.group.name": { "group": "stage-1", "state": "draft" }
}
```

| Field | Values |
| --- | --- |
| `group` | `stage-1`, `vouch`, `registry`, `stage-4` or `stage-5`: the publishing group |
| `state` | `draft`: may change or disappear, and must not be published to the network. `ready`: complete, waiting for publication. `published`: resolves from the network |
| `uri`, `cid` | Required when `published`: the record that publishes the type |

### Lint

`node scripts/lint-lexicons.mjs` (needs `goat`, which `node scripts/install-goat.mjs` installs)

`goat lex lint` must report nothing. Fix a warning if you can. If it has to stay, list it in `lint-exceptions.json` with a reason:

```json
[{ "nsid": "<namespace>.group.name", "rule": "missing-primary-description", "reason": "Why" }]
```

An exception without a reason, or one that no longer matches a warning, fails. Errors cannot be excused.

### Examples

`corepack pnpm run build`, then `corepack pnpm run test`

Each Lexicon needs both kinds under `packages/lexicons/examples/<type name>/`. The generated validators must accept every valid one and reject every invalid one. No defaults are filled in and no types are converted. Blobs and links are written in their JSON form (`{"$type": "blob", ...}`, `{"$link": "..."}`).

| File | Content |
| --- | --- |
| `valid/<name>.json`, `invalid/<name>.json` | A value of `main`. A record includes its `$type` |
| `valid/<def>/<name>.json`, `invalid/<def>/<name>.json` | A value of another definition |

For a query, procedure or subscription, a `main` example is an object with one or more of `params`, `input`, `output`, `message` and `error`. An invalid one should be wrong in the way its file name says, and right otherwise, or it proves little. `bash scripts/test-install.sh` expects every part of an invalid example to be refused, so give an invalid example only the wrong part.

An `error` part shows an error response, `{"error": <name>, "message"?: <text>}`. It is accepted only when the Lexicon declares that error name.

A permission set has no value to validate, so the check fails on one. The first task that adds one has to decide how to check it.

The JSON examples in [`spec.md`](spec.md) become valid examples when their types are added. Replace shortened values such as `bafyrei...` with real ones.

### Breaking changes

`node scripts/check-evolution.mjs`

`lexicons/` is compared with `lexicons-released/`, the copy made at the last package release. Git tags are not used. Without that folder there is nothing to compare, but a `published` type then fails.

Only these changes are compatible:

- a changed `description` or `knownValues`;
- a new definition, optional field, optional parameter or method error;
- a looser or removed limit;
- more values in an `enum`;
- another type in an open union.

Everything else is breaking: a new or removed required field, a field that becomes required, optional or nullable, a changed type, a removed or renamed field, a changed closed union, a new or stricter limit, a removed type, and any change that the check does not know. If it refuses a change that is safe by the [Lexicon rules](https://atproto.com/specs/lexicon), add that case to `scripts/lib/compare.mjs` with a test.

- A type that is `published`, now or in the released status, never breaks. Give the new version a new name.
- Any other type may break if the `## Unreleased` section of `CHANGELOG.md` (or, for the release command, the section of the version being released) has a line that starts with `Breaking:` (a list marker may come first) and gives the full type name:

  ```md
  - Breaking: <namespace>.group.name drops the field `title`.
  ```

### Test vectors

`node scripts/generate-vectors.mjs --check`

Vectors that hold signatures or hashes are never written by hand. Add `scripts/vectors/<topic>.mjs`, which exports `generate()` and returns the content of each file of `packages/lexicons/vectors/<topic>/`:

```js
export function generate() {
  return { 'cases.json': `${JSON.stringify([], null, 2)}\n` };
}
```

Use fixed test keys, fixed times and a deterministic signature scheme, so that every run gives the same bytes. Then run `node scripts/generate-vectors.mjs`. The check fails when a file of a generated topic was edited, added or removed. Topics without a generator are written by hand and are not compared.

## Releasing the package

Consumers install `@driftwell/lexicons` from a commit, so a release is a change in this repository. Every task that adds Lexicons ends with one.

1. In `CHANGELOG.md`, move the entries under a heading `## <version>` (a date may follow: `## 0.2.0 - 2027-01-31`) and keep an empty `## Unreleased` above it.
2. Run:

   ```sh
   corepack pnpm run release <version>
   ```

3. Run `bash scripts/validate.sh`, then commit everything.

The command sets the `version` of the package, builds `dist/` and replaces `lexicons-released/` with a copy of `lexicons/`. It does not commit, push, tag or publish. If the build fails, the version and `lexicons-released/` stay as they were.

Versions are semantic. Stay on `0.x` while the namespace is a placeholder. A new Lexicon or optional field raises the middle number (the command does not check this). So does a breaking change, which also needs its `Breaking:` line.

It refuses, and changes nothing, when:

- the version is not of the form `0.1.0`, or is not `0.x` under the placeholder namespace;
- the version is lower than the present one, or is the present one while `lexicons/` differs from `lexicons-released/`;
- `CHANGELOG.md` has no list entry under a heading for the version;
- a breaking change has no `Breaking:` line, changes a `published` type, or does not raise the middle number.

`bash scripts/test-install.sh`, part of `validate.sh`, installs the package from a commit of the present files into an empty project. It validates the `main` examples of every type and runs the `ts` code blocks of `packages/lexicons/README.md`, so each block must run on its own. With a full commit hash it installs from GitHub instead; add `--load-only` for a commit that does not match your checkout.

## Publishing

`assertPublishable` in `scripts/lib/publish-guard.mjs` refuses while the namespace is the placeholder, and refuses a type that is `draft`, has no status entry or is outside the namespace. Every publishing command must call it first.

`scripts/publish-lexicons.mjs` publishes; it also refuses content that fails lint, differs from the last release or breaks a published record, and DNS that does not name the account. `scripts/check-published.mjs` checks the result. The steps for a person are in [`publishing.md`](publishing.md).

## The namespace

The namespace is a placeholder until the project has a domain. `namespace.json` holds it, and one command changes it:

```sh
corepack pnpm run set-namespace <new namespace>
```

It needs installed packages. It renames file paths, type names, references, released copies, examples, settings and documents, then regenerates the code, `dist/` and the vectors. `docs/spec.md` and `CHANGELOG.md` stay as they are. It refuses, and changes nothing, if the new value is not a valid namespace, contains the old one or collides with a third-party Lexicon, if a file is in the way, or if any type is `published`. Review the result with `git diff`, add the `Breaking:` lines it asks for, and run the checks.

To keep it working:

- Write the namespace in one piece, dotted or as a path. Text that splits or escapes it is not renamed.
- In prose that must stay true after a change, say "the placeholder namespace" instead of spelling it.
- In hand-written code, import generated types by module path, not through the top-level export named after the first part of the namespace.
- In tests of the tools, use made-up namespaces such as `net.sample`.
