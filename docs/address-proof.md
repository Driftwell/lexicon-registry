# Address proof

The blog service has no backups. The address proof lets it restore each blog's permanent address from public records after losing its database. The `url` of a publication proves nothing, because anyone can write it. The proof is the service's signature that it gave the address to this account and publication.

## Format

The extra property `addressProof` of `site.standard.publication`, which standard.site [allows](https://standard.site/docs/lexicons/publication/). The object is `org.example.content.addressProof` and always carries its `$type`, so another app's property with the same name is not mistaken for ours.

| Field | Content |
| --- | --- |
| `address` | Full address of the blog, such as `https://blog.example/ana` |
| `state` | `active` or `removed` |
| `issuedAt` | When the name was first given to this account. Never changes |
| `signedAt` | When this proof was signed |
| `sig` | `key`: the did:key of the service; `value`: the signature, base64url without padding |

`address` is an `https:` URL in normal form: lowercase host (punycode for other scripts), no default port, no `.` or `..` segments, and no trailing slash, query, fragment or user information. The root of a host is written `https://blog.example`.

## Signed bytes

The [DAG-CBOR](https://ipld.io/specs/codecs/dag-cbor/spec/) encoding of one map: every field of the stored object except `sig` (with `$type`, and with any added fields), plus `publication`, the `at://` address, with a DID, of the record that holds the object.

`publication` is signed but not stored: the checker takes it from where it found the record. So a proof copied to another account or record fails.

The signature is ECDSA over the SHA-256 of those bytes, as in AT Protocol: the 64-byte compact form with a low S. The key is P-256 or secp256k1.

## Checking

`checkAddressProof({ publication, uri, acceptedKeys })` does these steps, in this order. A failed step gives `{ valid: false, reason }`.

| Step | `reason` |
| --- | --- |
| The record has `addressProof` with our `$type` | `no-proof` |
| It matches the schema and has no field `publication` | `invalid-proof` |
| `address` is in normal form | `invalid-address` |
| `uri` is the `at://` address of a record, with a DID | `invalid-record-uri` |
| `sig.key` is in `acceptedKeys` | `unknown-key` |
| The signature verifies (`invalid-proof` if the fields cannot be encoded) | `bad-signature` |
| For `active`: `address` equals the publication's `url`, ignoring one trailing slash | `url-mismatch` |

`acceptedKeys` is the service's own list of current and old public keys. **A key found only in the record is never trusted.**

## States

A valid result has `serve` and `reserve`.

| `state` | `serve` | `reserve` | Meaning |
| --- | --- | --- | --- |
| `active` | yes | yes | Restore the address for this account and publication |
| `removed` | no | yes | The person asked to remove the blog's pages. Keep the name for this account |
| any other | no | yes | Never served |

The same account can become `active` again with a new signature and the same `issuedAt`.

Choosing between several proofs for one name is left to the service.

## Signing

`signAddressProof(fields, publicationUri, signer)` returns the object to store. An `@atproto/crypto` keypair is a `signer`. It refuses an address that is not in normal form, and a record address without a DID.

## Limits

The person controls the record. If they delete it or the property, the name is no longer protected after a lost database. They can also put back an older `active` proof of their own. So this mark records the person's wish; it cannot enforce a ban by the operator.

## Test vectors

`packages/lexicons/vectors/address-proof/cases.json` holds `acceptedKeys` and a list of `cases`. Each case has a `publication`, the `uri` where it was found and the `expected` result. An implementation must agree on `valid` and, for valid cases, on the other values; the names in `reason` are those of our function.

[`scripts/vectors/address-proof.mjs`](../scripts/vectors/address-proof.mjs) generates the file. Its P-256 private keys are the SHA-256 of `public test key: current`, `public test key: old` and `public test key: not in the list`. Anyone can derive them: never accept them in a service.
