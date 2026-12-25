# Publishing the Lexicons

The steps for a person who publishes our Lexicons to the AT Protocol network. **Publishing is public and hard to undo.** Read [Undo a mistake](#undo-a-mistake) before the first run.

In the commands, replace what stands in `<angle brackets>`:

| Placeholder | Meaning | Example |
| --- | --- | --- |
| `<namespace>` | The start of our type names: the domain, reversed | `net.sample` |
| `<domain>` | The domain that you control | `sample.net` |
| `<handle>` | The handle of the publishing account | `lexicons.sample.net` |
| `<did>` | The DID of that account | `did:plc:...` |
| `<group>` | `stage-1`, `vouch`, `registry`, `stage-4` or `stage-5` | `stage-1` |

## What you need

- A domain, and access to its DNS records.
- An AT Protocol account, on any PDS.
- A checkout of this repository on Linux (x86_64 or arm64) with Node.js 22.19 or later and git.

Set the checkout up once:

```sh
corepack pnpm install
node scripts/install-goat.mjs
```

`goat` is installed in `.tools/`; the publish script lints with it.

## 1. Choose the namespace

Do this once, before the first publication. **A name cannot change after a type is published.** The namespace is the reversed domain, optionally with more labels, and must not start with `test.`, which is for tests.

## 2. Change the namespace and release

Also once. Commit your work first, so that `git diff` shows what changed.

```sh
corepack pnpm run set-namespace <namespace>
```

Add the `Breaking:` lines that the command asks for. Then add a `## <version>` section to `CHANGELOG.md` and release it ([how](conventions.md#releasing-the-package)):

```sh
corepack pnpm run release <version>
bash scripts/validate.sh
```

Commit everything. Only released content can be published: after any later change to a Lexicon, release again.

## 3. Prepare the account

Use an account that you keep for this: DNS names it for every type. In the settings of the account, create an **app password**. Do not use the main password, and never put a password in a file of this repository.

```sh
export LEXICON_ACCOUNT=<handle>
```

`LEXICON_ACCOUNT` takes a handle or a DID. To see the DID of a handle:

```sh
.tools/goat-0.2.11/goat resolve <handle>
```

## 4. Add the DNS records

Each group of names needs a TXT record that names the account. The value is always:

```
did=<did>
```

| Group | TXT record names | Types covered |
| --- | --- | --- |
| `stage-1` | `_lexicon.license.<domain>`, `_lexicon.content.<domain>`, `_lexicon.layer.<domain>` | license, content and `layer.editor` |
| `vouch` | `_lexicon.vouch.<domain>` | vouches and their queries |
| `registry` | `_lexicon.registry.<domain>` | registry queries |
| `stage-4` | `_lexicon.layer.<domain>`, `_lexicon.<domain>` | layer records; `task` is directly under the namespace |
| `stage-5` | none yet | the group has no type |

Here `<domain>` is the whole namespace, reversed: for a namespace of three labels it has three labels too. A record covers only its own level, not the names below it. Each name must hold one `did=` value only.

Wait until the record answers:

```sh
dig +short TXT _lexicon.license.<domain>
```

## 5. Dry run

```sh
corepack pnpm run publish-lexicons <group>
```

Instead of a group you can name types. The command writes nothing and needs no password. It shows the account, what it would create or update, the drafts of a group that it leaves out, and warnings about references to unpublished types. At the end it prints the list to confirm: each type name with the CID of its content.

It refuses, and names every reason, when the namespace is the placeholder, a named type is a `draft`, a type fails lint or differs from the last release, a change breaks a published type, or a DNS record is missing or names another account.

## 6. Approve

Check the account, every name, and the content of each file in `lexicons/` at the commit you publish from. Whoever decides about publishing approves the list that the dry run printed. A CID stands for one exact content: after an edit the old list is refused.

## 7. Publish

Type the app password without it showing or staying in the shell history:

```sh
read -rs LEXICON_PASSWORD && export LEXICON_PASSWORD
corepack pnpm run publish-lexicons <group> --confirm <list>
unset LEXICON_PASSWORD
```

All records are written together, or none. A record that already has the same content is not written again, so it is safe to repeat a run that stopped: make a new dry run and confirm its list.

The command marks each type `published` in `lexicons/status.json`, with the `uri` and `cid` of its record. **Commit that file.** Then run `bash scripts/validate.sh`.

## 8. Check afterwards

From another machine, with its own checkout of the commit above (this needs `corepack pnpm install` only, and no account):

```sh
corepack pnpm run check-published
```

It resolves every `published` type through DNS and the account, fails if one differs from the repository, and changes nothing. Run it on a schedule too, for example daily from cron, with the checkout kept up to date:

```
17 6 * * * cd <checkout> && git pull --quiet && node scripts/check-published.mjs
```

A failed run ends with a non-zero exit code; make sure that somebody hears of it.

Check with other tools as well, for one type of each DNS name. `lex install` deletes files that its lock does not list, so give it an empty folder:

```sh
.tools/goat-0.2.11/goat lex resolve <namespace>.license.statement
dir="$(mktemp -d)"
corepack pnpm exec lex install <namespace>.license.statement --manifest "$dir/lexicons.json" --lexicons "$dir/lexicons"
```

## Check the records between two accounts

This end-to-end check writes test records with two accounts on a PDS, reads them back as any other service would, and deletes them. **The records are public while it runs.** Use accounts made for testing. While the namespace is the placeholder, only a PDS on your own machine is accepted.

```sh
export LEXICON_CHECK_PDS=https://<pds host>
export LEXICON_CHECK_A_ACCOUNT=<handle of account A>
export LEXICON_CHECK_B_ACCOUNT=<handle of account B>
read -rs LEXICON_CHECK_A_PASSWORD && export LEXICON_CHECK_A_PASSWORD
read -rs LEXICON_CHECK_B_PASSWORD && export LEXICON_CHECK_B_PASSWORD
corepack pnpm run check-records
unset LEXICON_CHECK_A_PASSWORD LEXICON_CHECK_B_PASSWORD
```

It prints the `validationStatus` of each write: `unknown` means that the PDS does not know the type, which is expected for ours before and often after publication. If it says that a record was left behind, or if the process was killed, delete the records that it printed:

```sh
GOAT_USERNAME=<handle> GOAT_PASSWORD=<app password> .tools/goat-0.2.11/goat account login
.tools/goat-0.2.11/goat record delete --collection <collection> --rkey <key>
.tools/goat-0.2.11/goat account logout
```

[`check-template.md`](check-template.md) explains how to write such a check for later stages.

## Undo a mistake

**What cannot be undone:** others may have read, copied or cached a published Lexicon, and records may exist that follow it. Deleting our record does not remove their copies. Treat a published name as used for ever.

- **A compatible mistake** (a description, a new optional field): fix the file, release, and publish the type again. The record is replaced.
- **A breaking mistake** (a wrong name, type, limit or required field): publish a new type with a new name, and say in the old description that it is replaced. The publish script refuses the breaking change.
- **A type that must not be public:** delete its record, as soon as you can.

```sh
export GOAT_USERNAME=<handle>
read -rs GOAT_PASSWORD && export GOAT_PASSWORD
.tools/goat-0.2.11/goat lex unpublish <type name>
unset GOAT_PASSWORD
```

Then set the entry of the type in `lexicons/status.json` back to `ready` (or `draft`), remove its `uri` and `cid`, and commit. If a release was made while the type was `published`, `lexicons-released/status.json` says so too, and the checks keep refusing breaking changes; leave it, and use a new name.

If the account or its password may be in other hands, revoke the app password at once, then run `check-published`.

## Checklist for each stage

- [ ] The types of the group are `ready`, and reviewed against [`conventions.md`](conventions.md)
- [ ] The namespace is the real one, and the content is released and committed
- [ ] `bash scripts/validate.sh` passes
- [ ] The record check passes with two test accounts on a real PDS
- [ ] The DNS records of the group answer with the DID of the publishing account
- [ ] The dry run shows the expected account, types and skipped drafts
- [ ] The printed list is approved
- [ ] Published with `--confirm`, and `lexicons/status.json` committed
- [ ] `check-published` passes from another machine, and runs on a schedule
- [ ] `goat lex resolve` and `lex install` find the types
- [ ] The app password is unset in the shell, or revoked

## Test mode

For work on the scripts. `--test` accepts only a namespace that starts with `test.`, and only a PDS and identity directory on the local machine (`LEXICON_PLC_URL`); without it, such a namespace is refused. In test mode, `LEXICON_TEST_ROOT` names another repository folder and `LEXICON_TEST_DNS` a JSON file of fake DNS answers. The tests in `tests/publish.test.ts` use them with a local PDS.
