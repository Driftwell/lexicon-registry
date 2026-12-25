# Tasks

## 1. Request

- [x] 1.1 Add `packages/lexicons/src/connect.ts` with the constants, types, `findConnectPage` and `connectUrl`, exported from `index.ts`; verify with tests in `test/connect.test.ts` that only a declaration with `service` gives an address, and that a wrong or non-HTTPS DID document gives none
- [x] 1.2 Add `createConnectRequest` (ES256K and ES256, rules and limits of design.md); verify with tests that a made token has the expected header and claims, and that each broken rule or limit throws
- [x] 1.3 Add `readConnectIssuer` and `checkConnectRequest` with the reasons, order, `returnTo` and `remember` of design.md; verify with tests of each reason, both algorithms, the boundaries (600 s, 60 s skew, 300, 512, 20, 8,000), an unknown permission, and that a refused request does not use up its ID

## 2. Response and flow

- [x] 2.1 Add `buildConnectResponse` and `readConnectResponse`; verify with tests for an existing query, a wrong `state` or layer, and repeated parameters
- [x] 2.2 Add `test/connect-flow.test.ts` with a mock service and mock layer (grants checked with `checkGrant`, owner permissions, a mock `listGrants`, an API token check that requires `lxm`); verify that approve, narrow, refuse, expire and asking again pass, that approving `inboxRead` and refusing `inboxDelete` gives exactly that, and that the API check refuses a connect request

## 3. Vectors

- [x] 3.1 Add `scripts/vectors/connect.mjs` and generate `packages/lexicons/vectors/connect/` (one valid request, one per failed check, including every case the task lists); verify with a test that runs every case and `node scripts/generate-vectors.mjs --check`

## 4. Documents and release

- [x] 4.1 Write `docs/connect.md` (finding the page, token, entries, permissions, checks and reasons, redirect rule, untrusted text, API tokens, response, asking again, disconnect, import; DIDs resolved without private network addresses); verify it matches the specs, design.md and the exported names
- [x] 4.2 Add `connect` to the served documents in `apps/registry/src/markdown.ts`, link it from `docs/layer-records.md` and the root README, and describe the functions in the package README (any `ts` block must run alone); verify with the registry tests and `bash scripts/test-install.sh`
- [x] 4.3 Move the `Unreleased` entries of `CHANGELOG.md` and the new ones under `## 0.6.0`, then run `corepack pnpm run release 0.6.0`; verify that the package version is 0.6.0, `dist/` holds the new exports and `lexicons-released/` is unchanged
- [x] 4.4 Run `corepack pnpm run format`, then verify `bash scripts/validate.sh` passes
