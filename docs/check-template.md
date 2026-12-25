# Writing a record check

A record check shows, with two real accounts, that the records of a stage work between services that share nothing but the network. [`check-records`](../scripts/lib/check-records.mjs) does this for the public records of stage 1. Write the check of a later stage the same way. How to run one is in [`publishing.md`](publishing.md#check-the-records-between-two-accounts).

## Files

| File | Content |
| --- | --- |
| `scripts/lib/check-<stage>.mjs` | The steps. A function that takes `root`, `env`, `log`, `resolveTxt`, `fetch` and `signal`, so that a test can replace each |
| `scripts/check-<stage>.mjs` | Reads the environment, turns `SIGINT` and `SIGTERM` into the signal, sets the exit code |
| `tests/check-<stage>.test.ts` | The check against a local PDS (`tests/network.ts`) |

Add a script to `package.json`.

## Configure

- Take the server, the accounts and their app passwords from environment variables named `LEXICON_CHECK_*`.
- Check every setting before the first request, and name the missing ones. Refuse one account given twice, also as handle and DID.
- While the namespace is the placeholder, refuse a server that is not on the local machine.
- Send passwords and tokens over `https:` only, except to the local machine. Never print them. `xrpc` in `scripts/lib/network.mjs` keeps them out of its errors.

## Verify

- Write with the session of the account. **Read back as a stranger would**: through the public API, without a token, on the PDS that the DID document names.
- Validate each record with the validator of the types package, and compare its CID with `recordCid`.
- Judge records with the rule functions of the package, not with rules written again in the check.
- When a step starts from one address, use only what that record leads to.
- Check that what must stop counting does stop, for example after a change.
- Import the package by module path or by group name (`license`, `layer`), never by the first part of the namespace, and take type names from `$type`, so that a new namespace changes nothing.

## Report

Print each step, each address written, and the `validationStatus` that the PDS returns. Say what was verified. A failure names what was expected.

## Clean up

- Choose the record key yourself and remember the address **before** the request, so that a lost answer leaves nothing behind. Forget it only when the server refused the write.
- Delete every remembered record in all cases: success, a failed step and an interrupt. Delete nothing else: never list a collection and empty it.
- If a deletion fails, go on with the others, name each record left behind and fail.

## Test

On the local PDS, show that:

1. the check passes and both accounts hold no record afterwards;
2. a failure in the middle also leaves none, and keeps a record that was there before;
3. a record that cannot be deleted is named;
4. an incomplete configuration sends no request;
5. the output holds no password.
