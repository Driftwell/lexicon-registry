# Licenses

This repository is under [Apache-2.0](../LICENSE). This is the record of the check made before the license was added, on 2026-12-31 (DW-LEX-0026). It is not legal advice, and it is dated: the validator, not this page, guards later changes.

**Result: nothing distributed blocks Apache-2.0.**

## What is distributed

| Part | Content | Dependencies |
| --- | --- | --- |
| The types package, `packages/lexicons` | `dist/`, `vectors/`, `LICENSE`, `THIRD-PARTY-NOTICES.md` | Installed by the consumer, not bundled |
| The registry site, `apps/registry` | Its source, the files it reads, and `LICENSE` in its Docker image | Installed into the image, not bundled |

## Runtime dependencies

All have a known, permissive license. The check in `scripts/check-license.mjs`, part of `scripts/validate.sh`, walks the installed runtime dependencies of both parts and fails on a license outside this list, on a missing one and on a package that is not installed:

`MIT`, `Apache-2.0`, `ISC`, `BSD-2-Clause`, `BSD-3-Clause`, `0BSD`, `BlueOak-1.0.0`, `CC0-1.0`, `PSF-2.0`

A choice (`OR`) needs one license of the list, a combination (`AND`) all of them. Adding a license to the list is a deliberate decision. Three are less common:

- `BlueOak-1.0.0` (`minimatch`): permissive, with a patent grant.
- `CC0-1.0` (`spdx-license-ids`): a public domain dedication. It grants no patent rights; the package is only a list of license identifiers.
- `PSF-2.0` (`argparse`, used by `markdown-it`): permissive. It asks to keep its notice, which is in the installed package.

The check covers the versions of our lock file. A project that installs the types package may get newer versions of indirect dependencies.

## Third-party Lexicons

The files in `third-party-lexicons/`, and the published records they come from, state no license. Each comes from a source repository that has one, and we take that license to cover them. They keep it: Apache-2.0 does not apply to them. The types package is partly generated from them, so it carries their [notices](../packages/lexicons/THIRD-PARTY-NOTICES.md).

| Lexicons | Source | License |
| --- | --- | --- |
| `com.atproto.*` | <https://github.com/bluesky-social/atproto> (`LICENSE.txt`) | MIT or Apache-2.0 |
| `community.lexicon.app.*` | <https://github.com/lexicon-community/lexicon> (`LICENSE`) | MIT |
| `site.standard.*` | <https://tangled.org/standard.site/lexicons> (`LICENSE`) | MIT |
| `at.markpub.*` | <https://github.com/AramZS/markpub.at> (`LICENSE`) | MIT |

The `at.markpub`, `com.atproto` and `community.lexicon.app.defs` files had the same definitions as the main branch of their repository. `community.lexicon.app.entry` and `profile` differed, because we lock the published record. `site.standard` keeps TypeScript sources, so its files were not compared.

## Other committed material

- **Recorded answers of Lexicon Garden**, in `apps/registry/test/fixtures/`. They quote Lexicons of many authors, one of them in full (`fm.freemix.license.grant`). **Their license is unknown.** They are used by tests and by the local stand-in for that service, and are in neither the package nor the site. Apache-2.0 does not cover them.
- **OpenSpec skills**, in `.agents/` and `.claude/`, from <https://github.com/Fission-AI/OpenSpec>, under this license:

```text
MIT License

Copyright (c) 2025 FISSION AI INC

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Development dependencies

They are not distributed. The unusual cases:

- **LGPL-3.0-or-later**: `@img/sharp-libvips-*`, also inside `@img/sharp-wasm32` and `@img/sharp-win32-*`. They come with `@atproto/dev-env`, the local test network.
- **MPL-2.0**: `axe-core`, `@axe-core/playwright` (accessibility tests) and `lightningcss` (used by the test tools).
- **No license field**: `lande@1.0.10` and `toygrad@2.6.0`. pnpm reports them as unknown; their license files are MIT.
- **Other permissive ones outside the list above**: `MIT-0` (`nodemailer`), `Unlicense` (`big-integer`) and `CC0-1.0` (`disposable-email-domains-js`).

## All packages of the lock file

The 766 packages of `pnpm-lock.yaml`, by license. The licenses are those of `pnpm licenses list`. For the packages that it does not list (mostly builds for other platforms, which are not installed on Linux x64) they are from the npm registry.

### MIT (509)

`@atproto-labs/did-resolver@0.4.1`, `@atproto-labs/did-resolver@0.5.0`, `@atproto-labs/fetch-node@0.6.1`, `@atproto-labs/fetch-node@0.7.0`, `@atproto-labs/fetch@0.5.1`, `@atproto-labs/fetch@0.6.0`, `@atproto-labs/handle-resolver-node@0.2.22`, `@atproto-labs/handle-resolver-node@0.3.0`, `@atproto-labs/handle-resolver@0.4.12`, `@atproto-labs/handle-resolver@0.5.0`, `@atproto-labs/identity-resolver@0.5.1`, `@atproto-labs/opentelemetry-node@0.7.0`, `@atproto-labs/pipe@0.2.5`, `@atproto-labs/simple-store-memory@0.2.7`, `@atproto-labs/simple-store-redis@0.1.8`, `@atproto-labs/simple-store@0.5.2`, `@atproto-labs/xrpc-utils@0.1.46`, `@atproto/api@0.32.11`, `@atproto/api@0.34.3`, `@atproto/aws@0.4.3`, `@atproto/bsky@0.5.39`, `@atproto/bsync@0.1.19`, `@atproto/car@0.1.2`, `@atproto/common-web@0.5.23`, `@atproto/common@0.1.0`, `@atproto/common@0.8.1`, `@atproto/common@0.8.17`, `@atproto/crypto@0.1.0`, `@atproto/crypto@0.5.4`, `@atproto/crypto@0.5.9`, `@atproto/dev-env@0.7.28`, `@atproto/did@0.5.7`, `@atproto/identity@0.5.32`, `@atproto/identity@0.6.0`, `@atproto/jwk-jose@0.2.5`, `@atproto/jwk@0.8.0`, `@atproto/jwk@0.9.0`, `@atproto/lex-builder@0.1.27`, `@atproto/lex-cbor@0.1.13`, `@atproto/lex-client@0.7.6`, `@atproto/lex-data@0.1.13`, `@atproto/lex-document@0.2.3`, `@atproto/lex-installer@0.3.0`, `@atproto/lex-json@0.2.1`, `@atproto/lex-password-session@0.4.2`, `@atproto/lex-resolver@0.4.16`, `@atproto/lex-resolver@0.5.0`, `@atproto/lex-rpc@0.3.6`, `@atproto/lex-schema@0.4.3`, `@atproto/lex@0.8.5`, `@atproto/lexicon@0.7.25`, `@atproto/oauth-provider-api@0.12.4`, `@atproto/oauth-provider-ui@0.11.6`, `@atproto/oauth-provider@0.29.2`, `@atproto/oauth-resolver@0.0.7`, `@atproto/oauth-scopes@0.6.0`, `@atproto/oauth-types@0.9.1`, `@atproto/ozone@0.16.19`, `@atproto/pds@0.6.6`, `@atproto/repo@0.12.2`, `@atproto/repo@0.13.0`, `@atproto/space@0.1.3`, `@atproto/star@0.1.2`, `@atproto/sync@0.4.40`, `@atproto/syntax@0.8.0`, `@atproto/ws-client@0.2.4`, `@atproto/xrpc-server@0.13.25`, `@atproto/xrpc@0.8.23`, `@atproto/xrpc@0.9.1`, `@borewit/text-codec@0.2.3`, `@cacheable/memory@2.2.2`, `@cacheable/utils@2.5.2`, `@did-plc/lib@0.0.1`, `@did-plc/lib@1.0.0`, `@did-plc/server@0.0.1`, `@emnapi/runtime@1.11.3`, `@eslint-community/eslint-utils@4.10.1`, `@eslint-community/regexpp@4.12.4`, `@eslint/js@10.0.1`, `@fastify/busboy@2.1.1`, `@growthbook/growthbook@1.8.0`, `@hono/node-server@2.2.0`, `@ioredis/commands@2.4.0`, `@jridgewell/resolve-uri@3.1.3`, `@jridgewell/sourcemap-codec@1.6.0`, `@jridgewell/trace-mapping@0.3.31`, `@js-sdsl/ordered-map@4.4.2`, `@keyv/bigmap@1.3.1`, `@keyv/serialize@1.1.1`, `@noble/curves@1.9.8`, `@noble/hashes@1.8.2`, `@noble/secp256k1@1.7.2`, `@oxc-project/types@0.164.0`, `@pinojs/redact@0.4.0`, `@rolldown/binding-android-arm-eabi@1.6.0`, `@rolldown/binding-android-arm64@1.6.0`, `@rolldown/binding-darwin-arm64@1.6.0`, `@rolldown/binding-darwin-x64@1.6.0`, `@rolldown/binding-freebsd-x64@1.6.0`, `@rolldown/binding-linux-arm-gnueabihf@1.6.0`, `@rolldown/binding-linux-arm64-gnu@1.6.0`, `@rolldown/binding-linux-arm64-musl@1.6.0`, `@rolldown/binding-linux-ppc64-gnu@1.6.0`, `@rolldown/binding-linux-s390x-gnu@1.6.0`, `@rolldown/binding-linux-x64-gnu@1.6.0`, `@rolldown/binding-linux-x64-musl@1.6.0`, `@rolldown/binding-openharmony-arm64@1.6.0`, `@rolldown/binding-wasm32-wasi@1.6.0`, `@rolldown/binding-win32-arm64-msvc@1.6.0`, `@rolldown/binding-win32-x64-msvc@1.6.0`, `@rolldown/pluginutils@1.1.2`, `@standard-schema/spec@1.1.0`, `@tokenizer/inflate@0.6.1`, `@tokenizer/token@1.0.0`, `@ts-morph/common@0.28.1`, `@types/chai@5.2.3`, `@types/debug@4.1.13`, `@types/deep-eql@4.0.2`, `@types/estree@1.0.11`, `@types/http-errors@2.0.5`, `@types/json-schema@7.0.15`, `@types/mdast@4.0.4`, `@types/ms@2.1.0`, `@types/node@22.20.8`, `@types/pg-pool@2.0.7`, `@types/pg@8.15.6`, `@types/unist@3.0.3`, `@typescript-eslint/eslint-plugin@8.77.0`, `@typescript-eslint/parser@8.77.0`, `@typescript-eslint/project-service@8.77.0`, `@typescript-eslint/scope-manager@8.77.0`, `@typescript-eslint/tsconfig-utils@8.77.0`, `@typescript-eslint/type-utils@8.77.0`, `@typescript-eslint/types@8.77.0`, `@typescript-eslint/typescript-estree@8.77.0`, `@typescript-eslint/utils@8.77.0`, `@typescript-eslint/visitor-keys@8.77.0`, `@vitest/mocker@5.1.2`, `@vitest/spy@5.1.2`, `abort-controller@3.0.0`, `accepts@1.3.9`, `acorn-jsx@5.3.2`, `acorn@8.19.2`, `agent-base@6.0.2`, `ajv@6.15.0`, `ansi-regex@5.0.1`, `ansi-regex@6.6.0`, `ansi-styles@4.3.0`, `ansi-styles@6.2.3`, `anynum@1.0.1`, `array-flatten@1.1.1`, `assertion-error@2.0.1`, `asynckit@0.4.0`, `atomic-sleep@1.0.0`, `await-lock@3.0.0`, `axios@1.23.0`, `balanced-match@4.0.4`, `base64-js@1.5.1`, `better-sqlite3@12.11.1`, `bignumber.js@9.3.1`, `bindings@1.5.0`, `bintrees@1.0.2`, `bl@4.1.0`, `body-parser@1.20.9`, `bowser@2.15.1`, `brace-expansion@5.1.6`, `buffer@5.6.0`, `buffer@5.7.1`, `buffer@6.0.3`, `bytes@3.1.2`, `cacheable@2.6.0`, `call-bind-apply-helpers@1.0.2`, `call-bound@1.0.4`, `ccount@2.0.1`, `chai@6.3.0`, `character-entities@2.0.2`, `cjs-module-lexer@2.3.0`, `cockatiel@3.2.1`, `code-block-writer@13.0.3`, `color-convert@2.0.1`, `color-name@1.1.4`, `color-string@1.9.1`, `color@4.2.3`, `combined-stream@1.0.8`, `compressible@2.0.18`, `compression@1.8.2`, `content-disposition@0.5.4`, `content-type@1.0.5`, `cookie-signature@1.0.7`, `cookie@0.7.2`, `core-js@3.52.0`, `cors@2.8.6`, `cross-spawn@7.1.2`, `debug@2.6.9`, `debug@4.4.3`, `decode-named-character-reference@1.3.0`, `decompress-response@6.0.0`, `deep-extend@0.6.0`, `deep-is@0.1.4`, `deepmerge@4.3.1`, `delay@5.0.0`, `delayed-stream@1.0.0`, `depd@2.0.0`, `dequal@2.0.3`, `destroy@1.2.0`, `devlop@1.1.0`, `dom-mutator@0.6.0`, `dom-serializer@1.4.1`, `dunder-proto@1.0.1`, `ee-first@1.1.1`, `emoji-regex@10.6.0`, `emoji-regex@8.0.0`, `encodeurl@2.0.3`, `end-of-stream@1.4.5`, `es-define-property@1.0.1`, `es-errors@1.3.0`, `es-module-lexer@2.3.2`, `es-module-lexer@3.0.6`, `es-object-atoms@1.1.2`, `es-set-tostringtag@2.1.0`, `escalade@3.2.0`, `escape-html@1.0.3`, `escape-string-regexp@4.0.0`, `escape-string-regexp@5.0.0`, `eslint@10.17.0`, `estree-walker@3.0.3`, `etag@1.8.1`, `etcd3@1.1.2`, `event-target-shim@5.0.1`, `eventemitter3@5.0.4`, `events@3.3.0`, `express@4.22.3`, `fast-deep-equal@3.1.3`, `fast-json-stable-stringify@2.1.0`, `fast-levenshtein@2.0.6`, `fast-redact@3.5.0`, `fast-xml-parser@5.2.5`, `fdir@6.5.0`, `file-entry-cache@11.1.7`, `file-type@22.4.0`, `file-uri-to-path@1.0.0`, `finalhandler@1.3.2`, `find-up@5.0.0`, `flat-cache@6.1.25`, `follow-redirects@1.16.3`, `form-data@4.0.7`, `forwarded-parse@2.2.0`, `forwarded@0.2.0`, `french-badwords-list@1.0.7`, `fresh@0.5.2`, `fs-constants@1.0.0`, `fsevents@2.3.3`, `function-bind@1.1.2`, `get-east-asian-width@1.7.0`, `get-intrinsic@1.3.0`, `get-port@5.1.1`, `get-proto@1.0.1`, `github-from-package@0.0.0`, `gopd@1.2.0`, `handlebars@4.7.10`, `has-symbols@1.1.0`, `has-tostringtag@1.0.2`, `hashery@1.5.1`, `hashery@3.0.6`, `hasown@2.0.4`, `he@1.2.0`, `hono@5.0.5`, `hookified@1.15.1`, `hookified@3.3.1`, `html-to-text@7.1.1`, `htmlparser2@6.1.0`, `http-errors@2.0.1`, `https-proxy-agent@5.0.1`, `iconv-lite@0.4.24`, `ignore@5.3.2`, `ignore@7.0.18`, `imurmurhash@0.1.4`, `ioredis@6.2.0`, `ipaddr.js@1.9.1`, `ipaddr.js@2.5.0`, `is-arrayish@0.3.4`, `is-extglob@2.1.1`, `is-fullwidth-code-point@3.0.0`, `is-glob@4.0.3`, `iso-datestring-validator@2.2.2`, `jose@5.10.0`, `json-schema-traverse@0.4.1`, `json-stable-stringify-without-jsonify@1.0.1`, `keyv@5.6.0`, `kysely@0.23.5`, `kysely@0.29.10`, `leo-profanity@1.9.0`, `levn@0.4.1`, `linkify-it@6.1.2`, `locate-path@6.0.0`, `lodash.camelcase@4.3.0`, `longest-streak@3.1.0`, `magic-string@1.5.3`, `markdown-it@15.2.1`, `markdown-table@3.1.0`, `math-intrinsics@1.1.0`, `mdast-util-find-and-replace@3.0.5`, `mdast-util-from-markdown@2.1.0`, `mdast-util-gfm-autolink-literal@2.1.2`, `mdast-util-gfm-footnote@2.1.0`, `mdast-util-gfm-strikethrough@2.0.1`, `mdast-util-gfm-table@2.0.1`, `mdast-util-gfm-task-list-item@2.0.1`, `mdast-util-gfm@3.1.0`, `mdast-util-phrasing@4.1.0`, `mdast-util-to-markdown@2.2.6`, `mdast-util-to-string@4.0.0`, `mdurl@2.1.0`, `media-typer@0.3.0`, `merge-descriptors@1.0.3`, `methods@1.1.2`, `micromark-core-commonmark@2.0.4`, `micromark-extension-gfm-autolink-literal@2.1.0`, `micromark-extension-gfm-footnote@2.1.0`, `micromark-extension-gfm-strikethrough@2.1.0`, `micromark-extension-gfm-table@2.1.2`, `micromark-extension-gfm-tagfilter@2.0.0`, `micromark-extension-gfm-task-list-item@2.1.0`, `micromark-extension-gfm@3.0.0`, `micromark-factory-destination@2.0.1`, `micromark-factory-label@2.0.1`, `micromark-factory-space@2.1.0`, `micromark-factory-title@2.0.1`, `micromark-factory-whitespace@2.0.1`, `micromark-util-character@2.1.1`, `micromark-util-chunked@2.0.1`, `micromark-util-classify-character@2.0.1`, `micromark-util-combine-extensions@2.0.1`, `micromark-util-decode-numeric-character-reference@2.0.2`, `micromark-util-decode-string@2.0.1`, `micromark-util-edit-map@1.0.0`, `micromark-util-encode@2.0.1`, `micromark-util-html-tag-name@2.0.1`, `micromark-util-normalize-identifier@2.0.1`, `micromark-util-resolve-all@2.0.1`, `micromark-util-sanitize-uri@2.0.1`, `micromark-util-subtokenize@2.1.0`, `micromark-util-symbol@2.0.1`, `micromark-util-types@2.0.3`, `micromark@4.0.3`, `mime-db@1.52.0`, `mime-db@1.54.0`, `mime-types@2.1.35`, `mime-types@3.0.2`, `mime@1.6.0`, `mimic-response@3.1.0`, `minimist@1.2.8`, `mkdirp-classic@0.5.3`, `module-details-from-path@1.0.4`, `ms@2.0.0`, `ms@2.1.3`, `murmurhash@2.0.1`, `nanoid@3.3.20`, `napi-build-utils@2.0.0`, `napi-windows-process-start-time@0.1.0`, `natural-compare@1.4.0`, `negotiator@0.6.5`, `neo-async@2.6.2`, `node-abi@3.107.0`, `nodemailer-html-to-text@3.2.0`, `object-assign@4.1.1`, `object-inspect@1.14.0`, `obug@3.0.0`, `on-exit-leak-free@2.1.2`, `on-finished@2.4.2`, `on-headers@1.1.0`, `one-webcrypto@1.0.3`, `optionator@0.9.4`, `p-finally@1.0.0`, `p-limit@3.1.0`, `p-locate@5.0.0`, `p-queue@8.1.1`, `p-timeout@3.2.0`, `p-timeout@6.1.4`, `p-wait-for@3.2.0`, `parseurl@1.3.3`, `path-browserify@1.0.1`, `path-exists@4.0.0`, `path-key@3.1.1`, `path-to-regexp@0.1.13`, `pg-cloudflare@1.4.1`, `pg-connection-string@2.14.1`, `pg-pool@3.14.0`, `pg-protocol@1.16.1`, `pg-types@2.2.0`, `pg@8.23.1`, `pgpass@1.0.5`, `picomatch@4.0.7`, `pino-abstract-transport@1.2.0`, `pino-abstract-transport@3.0.0`, `pino-http@11.0.0`, `pino-http@8.6.1`, `pino-std-serializers@6.2.2`, `pino-std-serializers@7.1.0`, `pino@10.4.0`, `pino@8.21.0`, `postcss@8.5.35`, `postgres-array@2.0.0`, `postgres-bytea@1.0.1`, `postgres-date@1.0.7`, `postgres-interval@1.2.0`, `prebuild-install@7.1.3`, `prelude-ls@1.2.1`, `prettier@3.10.3`, `process-warning@3.0.0`, `process-warning@5.1.1`, `process@0.11.10`, `proxy-addr@2.0.8`, `pump@3.0.4`, `punycode.js@2.3.1`, `punycode@2.3.1`, `qified@0.13.4`, `quick-format-unescaped@4.0.4`, `range-parser@1.2.1`, `raw-body@2.5.3`, `readable-stream@3.6.2`, `readable-stream@4.8.0`, `real-require@0.2.0`, `real-require@1.0.0`, `redis-errors@1.2.0`, `require-directory@2.1.1`, `require-in-the-middle@8.0.1`, `rolldown@1.6.0`, `russian-bad-words@0.5.0`, `safe-buffer@5.2.1`, `safe-stable-stringify@2.5.0`, `safer-buffer@2.1.2`, `semver-compare@1.0.0`, `send@0.19.2`, `serve-static@1.16.3`, `shebang-command@2.0.0`, `shebang-regex@3.0.0`, `side-channel-list@1.0.1`, `side-channel-map@1.0.1`, `side-channel-weakmap@1.0.2`, `side-channel@1.1.1`, `simple-concat@1.0.1`, `simple-get@4.0.1`, `simple-swizzle@0.2.4`, `sonic-boom@3.8.1`, `sonic-boom@4.2.1`, `standard-as-callback@2.1.0`, `statuses@2.0.2`, `std-env@4.3.0`, `stream-browserify@3.0.0`, `string-width@4.2.3`, `string-width@7.2.0`, `string-width@8.3.0`, `string_decoder@1.4.0`, `strip-ansi@6.0.1`, `strip-ansi@7.2.0`, `strip-json-comments@2.0.1`, `strnum@2.5.1`, `strtok3@10.11.0`, `structured-headers@1.0.1`, `tar-fs@2.1.6`, `tar-stream@2.2.0`, `tdigest@0.1.3`, `thread-stream@2.7.0`, `thread-stream@4.2.1`, `tinybench@6.2.6`, `tinyexec@1.6.0`, `tinyglobby@0.2.17`, `tlds@1.261.0`, `toidentifier@1.0.1`, `token-types@6.2.1`, `ts-api-utils@2.5.0`, `ts-morph@27.0.2`, `type-check@0.4.0`, `type-is@1.6.18`, `typescript-eslint@8.77.0`, `uc.micro@3.0.0`, `uint8array-extras@1.6.0`, `uint8arrays@3.0.0`, `undici-types@6.21.0`, `undici@5.29.0`, `undici@6.29.2`, `undici@7.30.5`, `undici@8.14.1`, `unicode-segmenter@0.17.3`, `unist-util-is@6.0.1`, `unist-util-stringify-position@4.0.0`, `unist-util-visit-parents@6.1.0`, `unist-util-visit@5.2.0`, `unpipe@1.0.0`, `util-deprecate@1.0.2`, `utils-merge@1.0.1`, `varint@6.0.0`, `vary@1.1.2`, `vite@8.4.6`, `vitest@5.1.2`, `why-is-node-running@3.2.1`, `word-wrap@1.2.5`, `wordwrap@1.0.0`, `wrap-ansi@7.0.0`, `wrap-ansi@9.0.2`, `ws@8.23.4`, `xtend@4.0.2`, `yargs@17.7.3`, `yargs@18.2.1`, `yocto-queue@0.1.0`, `zod@3.23.8`, `zod@3.25.76`, `zwitch@2.0.4`

### Apache-2.0 (153)

`@aws-sdk/checksums@3.1003.0`, `@aws-sdk/client-cloudfront@3.1197.0`, `@aws-sdk/client-kms@3.1197.0`, `@aws-sdk/client-s3@3.1197.0`, `@aws-sdk/core@3.879.0`, `@aws-sdk/core@3.982.2`, `@aws-sdk/credential-provider-cognito-identity@3.973.2`, `@aws-sdk/credential-provider-env@3.972.91`, `@aws-sdk/credential-provider-http@3.973.2`, `@aws-sdk/credential-provider-ini@3.974.2`, `@aws-sdk/credential-provider-login@3.973.2`, `@aws-sdk/credential-provider-node@3.973.2`, `@aws-sdk/credential-provider-process@3.972.91`, `@aws-sdk/credential-provider-sso@3.974.2`, `@aws-sdk/credential-provider-web-identity@3.973.2`, `@aws-sdk/credential-providers@3.1197.0`, `@aws-sdk/lib-storage@3.879.0`, `@aws-sdk/middleware-sdk-s3@3.879.0`, `@aws-sdk/middleware-sdk-s3@3.972.99`, `@aws-sdk/nested-clients@3.998.10`, `@aws-sdk/rds-signer@3.1197.0`, `@aws-sdk/s3-request-presigner@3.879.0`, `@aws-sdk/signature-v4-multi-region@3.879.0`, `@aws-sdk/signature-v4-multi-region@3.996.53`, `@aws-sdk/token-providers@3.1197.0`, `@aws-sdk/types@3.862.0`, `@aws-sdk/types@3.975.2`, `@aws-sdk/util-arn-parser@3.873.0`, `@aws-sdk/util-format-url@3.873.0`, `@aws-sdk/xml-builder@3.873.0`, `@aws-sdk/xml-builder@3.972.45`, `@aws/lambda-invoke-store@0.3.0`, `@connectrpc/connect-express@1.7.0`, `@connectrpc/connect-node@1.7.0`, `@connectrpc/connect@1.7.0`, `@eslint/config-array@0.23.7`, `@eslint/config-helpers@0.7.0`, `@eslint/core@1.2.1`, `@eslint/object-schema@3.0.5`, `@eslint/plugin-kit@0.7.3`, `@grpc/grpc-js@1.14.7`, `@grpc/proto-loader@0.7.15`, `@grpc/proto-loader@0.8.1`, `@humanfs/core@0.19.2`, `@humanfs/node@0.16.8`, `@humanfs/types@0.15.0`, `@humanwhocodes/module-importer@1.0.1`, `@humanwhocodes/retry@0.4.3`, `@img/sharp-darwin-arm64@0.33.5`, `@img/sharp-darwin-x64@0.33.5`, `@img/sharp-linux-arm64@0.33.5`, `@img/sharp-linux-arm@0.33.5`, `@img/sharp-linux-s390x@0.33.5`, `@img/sharp-linux-x64@0.33.5`, `@img/sharp-linuxmusl-arm64@0.33.5`, `@img/sharp-linuxmusl-x64@0.33.5`, `@opentelemetry/api@1.10.0`, `@opentelemetry/configuration@0.301.2`, `@opentelemetry/context-async-hooks@3.1.1`, `@opentelemetry/core@3.1.1`, `@opentelemetry/core@3.2.0`, `@opentelemetry/exporter-logs-otlp-grpc@0.301.2`, `@opentelemetry/exporter-logs-otlp-http@0.301.2`, `@opentelemetry/exporter-logs-otlp-proto@0.301.2`, `@opentelemetry/exporter-metrics-otlp-grpc@0.301.2`, `@opentelemetry/exporter-metrics-otlp-http@0.301.2`, `@opentelemetry/exporter-metrics-otlp-proto@0.301.2`, `@opentelemetry/exporter-prometheus@0.301.2`, `@opentelemetry/exporter-trace-otlp-grpc@0.301.2`, `@opentelemetry/exporter-trace-otlp-http@0.301.2`, `@opentelemetry/exporter-trace-otlp-proto@0.301.2`, `@opentelemetry/exporter-zipkin@3.1.1`, `@opentelemetry/instrumentation-aws-sdk@0.80.0`, `@opentelemetry/instrumentation-express@0.73.0`, `@opentelemetry/instrumentation-http@0.301.2`, `@opentelemetry/instrumentation-ioredis@0.73.0`, `@opentelemetry/instrumentation-pg@0.78.0`, `@opentelemetry/instrumentation-pino@0.71.0`, `@opentelemetry/instrumentation-runtime-node@0.38.0`, `@opentelemetry/instrumentation-undici@0.35.1`, `@opentelemetry/instrumentation@0.301.2`, `@opentelemetry/otlp-exporter-base@0.301.2`, `@opentelemetry/otlp-grpc-exporter-base@0.301.2`, `@opentelemetry/otlp-transformer@0.301.2`, `@opentelemetry/propagator-b3@3.1.1`, `@opentelemetry/redis-common@0.39.0`, `@opentelemetry/resource-detector-container@0.9.4`, `@opentelemetry/resources@3.1.1`, `@opentelemetry/resources@3.2.0`, `@opentelemetry/sdk-logs@3.1.1`, `@opentelemetry/sdk-metrics@3.1.1`, `@opentelemetry/sdk-node@0.301.2`, `@opentelemetry/sdk-trace@3.1.1`, `@opentelemetry/semantic-conventions@1.45.0`, `@opentelemetry/sql-common@0.43.2`, `@playwright/test@1.66.1`, `@smithy/abort-controller@4.4.2`, `@smithy/core@3.43.3`, `@smithy/credential-provider-imds@4.6.0`, `@smithy/fetch-http-handler@5.8.1`, `@smithy/middleware-endpoint@4.7.2`, `@smithy/node-config-provider@4.6.2`, `@smithy/node-http-handler@4.14.2`, `@smithy/property-provider@4.5.2`, `@smithy/protocol-http@5.6.2`, `@smithy/querystring-builder@4.5.2`, `@smithy/signature-v4@5.7.6`, `@smithy/smithy-client@4.15.2`, `@smithy/types@4.21.0`, `@smithy/util-base64@4.6.2`, `@smithy/util-body-length-browser@4.5.2`, `@smithy/util-config-provider@4.5.2`, `@smithy/util-middleware@4.5.2`, `@smithy/util-stream@4.8.2`, `@smithy/util-utf8@4.5.2`, `@typescript/typescript-aix-ppc64@7.1.2`, `@typescript/typescript-android-arm64@7.1.2`, `@typescript/typescript-darwin-arm64@7.1.2`, `@typescript/typescript-darwin-x64@7.1.2`, `@typescript/typescript-freebsd-arm64@7.1.2`, `@typescript/typescript-freebsd-x64@7.1.2`, `@typescript/typescript-linux-arm64@7.1.2`, `@typescript/typescript-linux-arm@7.1.2`, `@typescript/typescript-linux-loong64@7.1.2`, `@typescript/typescript-linux-mips64el@7.1.2`, `@typescript/typescript-linux-ppc64@7.1.2`, `@typescript/typescript-linux-riscv64@7.1.2`, `@typescript/typescript-linux-s390x@7.1.2`, `@typescript/typescript-linux-x64@7.1.2`, `@typescript/typescript-netbsd-arm64@7.1.2`, `@typescript/typescript-netbsd-x64@7.1.2`, `@typescript/typescript-openbsd-arm64@7.1.2`, `@typescript/typescript-openbsd-x64@7.1.2`, `@typescript/typescript-sunos-x64@7.1.2`, `@typescript/typescript-win32-arm64@7.1.2`, `@typescript/typescript-win32-x64@7.1.2`, `cborg@1.10.2`, `cborg@4.5.8`, `cborg@5.1.11`, `denque@2.1.0`, `detect-libc@2.1.2`, `eslint-visitor-keys@3.4.3`, `eslint-visitor-keys@5.0.1`, `expect-type@1.4.0`, `import-in-the-middle@3.7.2`, `long@5.3.2`, `playwright-core@1.66.1`, `playwright@1.66.1`, `prom-client@15.1.3`, `sharp@0.33.5`, `tunnel-agent@0.6.0`, `typescript@6.0.3`, `typescript@7.1.2`

### BSD-3-Clause (24)

`@hapi/accept@6.0.3`, `@hapi/address@5.1.1`, `@hapi/boom@10.0.1`, `@hapi/bourne@3.0.0`, `@hapi/content@6.0.4`, `@hapi/hoek@11.0.8`, `@protobufjs/aspromise@1.1.2`, `@protobufjs/base64@1.1.2`, `@protobufjs/codegen@2.0.5`, `@protobufjs/eventemitter@1.1.1`, `@protobufjs/fetch@1.1.1`, `@protobufjs/float@1.0.2`, `@protobufjs/path@1.1.2`, `@protobufjs/pool@1.1.0`, `@protobufjs/utf8@1.1.2`, `esquery@1.7.0`, `fast-printf@1.6.10`, `http-terminator@3.2.0`, `ieee754@1.2.1`, `protobufjs@7.6.6`, `qs@6.16.3`, `roarr@7.21.7`, `source-map-js@1.3.0`, `source-map@0.6.1`

### ISC (24)

`chownr@1.1.4`, `cliui@8.0.1`, `cliui@9.0.1`, `express-async-errors@3.1.1`, `flatted@3.6.1`, `get-caller-file@2.0.5`, `glob-parent@6.0.2`, `inherits@2.0.4`, `ini@1.3.8`, `isexe@2.0.0`, `lru-cache@10.4.3`, `once@1.4.0`, `pg-int8@1.0.1`, `picocolors@1.1.1`, `rate-limiter-flexible@2.4.2`, `semver@7.8.6`, `setprototypeof@1.2.0`, `split2@4.2.0`, `which@2.0.2`, `wrappy@1.0.2`, `y18n@5.0.8`, `yaml@2.9.1`, `yargs-parser@21.1.1`, `yargs-parser@22.0.1`

### MPL-2.0 (14)

`@axe-core/playwright@4.14.1`, `axe-core@4.14.1`, `lightningcss-android-arm64@1.33.0`, `lightningcss-darwin-arm64@1.33.0`, `lightningcss-darwin-x64@1.33.0`, `lightningcss-freebsd-x64@1.33.0`, `lightningcss-linux-arm-gnueabihf@1.33.0`, `lightningcss-linux-arm64-gnu@1.33.0`, `lightningcss-linux-arm64-musl@1.33.0`, `lightningcss-linux-x64-gnu@1.33.0`, `lightningcss-linux-x64-musl@1.33.0`, `lightningcss-win32-arm64-msvc@1.33.0`, `lightningcss-win32-x64-msvc@1.33.0`, `lightningcss@1.33.0`

### BSD-2-Clause (11)

`domelementtype@2.3.0`, `domhandler@4.3.1`, `domutils@2.8.0`, `entities@2.2.0`, `entities@8.1.0`, `eslint-scope@9.1.3`, `espree@11.2.0`, `estraverse@5.3.0`, `esutils@2.0.3`, `uglify-js@3.19.3`, `uri-js@4.4.1`

### LGPL-3.0-or-later (8)

`@img/sharp-libvips-darwin-arm64@1.0.4`, `@img/sharp-libvips-darwin-x64@1.0.4`, `@img/sharp-libvips-linux-arm64@1.0.4`, `@img/sharp-libvips-linux-arm@1.0.5`, `@img/sharp-libvips-linux-s390x@1.0.4`, `@img/sharp-libvips-linux-x64@1.0.4`, `@img/sharp-libvips-linuxmusl-arm64@1.0.4`, `@img/sharp-libvips-linuxmusl-x64@1.0.4`

### Apache-2.0 OR MIT (3)

`@ipld/dag-cbor@9.2.7`, `multiformats@13.4.2`, `uint8arrays@5.1.1`

### BlueOak-1.0.0 (3)

`@isaacs/nonrecursive-glob-match@1.1.10`, `minimatch@10.2.6`, `minimatch@11.0.22`

### (Apache-2.0 AND MIT) (2)

`@ipld/dag-cbor@7.0.3`, `multiformats@9.9.0`

### Apache-2.0 AND LGPL-3.0-or-later (2)

`@img/sharp-win32-ia32@0.33.5`, `@img/sharp-win32-x64@0.33.5`

### CC0-1.0 (2)

`disposable-email-domains-js@1.27.0`, `spdx-license-ids@3.0.24`

### MIT (from the license file, see above) (2)

`lande@1.0.10`, `toygrad@2.6.0`

### (Apache-2.0 AND BSD-3-Clause) (1)

`@bufbuild/protobuf@1.10.1`

### (BSD-2-Clause OR MIT OR Apache-2.0) (1)

`rc@1.2.8`

### (MIT OR CC0-1.0) (1)

`type-fest@2.19.0`

### (MIT OR WTFPL) (1)

`expand-template@2.0.3`

### 0BSD (1)

`tslib@2.9.1`

### Apache-2.0 AND LGPL-3.0-or-later AND MIT (1)

`@img/sharp-wasm32@0.33.5`

### MIT-0 (1)

`nodemailer@6.10.1`

### PSF-2.0 (1)

`argparse@3.0.5`

### Unlicense (1)

`big-integer@1.6.52`
