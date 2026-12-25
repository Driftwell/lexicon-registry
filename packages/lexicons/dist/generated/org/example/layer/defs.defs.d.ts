import { l } from "@atproto/lex";
declare const $nsid = "org.example.layer.defs";
type $nsid = typeof $nsid;
export { $nsid };
/** One version of a private or public item. The uri is 'entity://<DID>/<type>/<key>' or 'at://<DID>/<type>/<key>', with no handle, query or fragment. The schema accepts other URIs, so a reader MUST also check the uri with the rule function isItemUri of the types package. A public record MUST NOT carry an 'entity://' address; public records use com.atproto.repo.strongRef. */
type ItemRef = {
    $type?: "org.example.layer.defs#itemRef";
    /**
     * Address of the item: 'entity://' for a private item, 'at://' for a public record, each with a DID, a type and a key.
     */
    "uri": l.UriString;
    /**
     * CID of the version of the item.
     */
    "cid": l.CidString;
};
export type { ItemRef };
/** One version of a private or public item. The uri is 'entity://<DID>/<type>/<key>' or 'at://<DID>/<type>/<key>', with no handle, query or fragment. The schema accepts other URIs, so a reader MUST also check the uri with the rule function isItemUri of the types package. A public record MUST NOT carry an 'entity://' address; public records use com.atproto.repo.strongRef. */
declare const itemRef: l.TypedObjectSchema<"org.example.layer.defs#itemRef", l.Validator<ItemRef, ItemRef>>;
export { itemRef };
/** The grant that a share request proposes. The item is the one that the request names. */
type ProposedGrant = {
    $type?: "org.example.layer.defs#proposedGrant";
    /**
     * Who would get the access.
     */
    "audience": l.DidString;
    /**
     * A proposed grant can give only read access.
     */
    "access": "read";
    /**
     * What the reader may keep. If missing, 'cached'.
     */
    "copy"?: "live" | "cached" | "delivered" | l.UnknownString;
    /**
     * When the access would end.
     */
    "expiresAt"?: l.DatetimeString;
};
export type { ProposedGrant };
/** The grant that a share request proposes. The item is the one that the request names. */
declare const proposedGrant: l.TypedObjectSchema<"org.example.layer.defs#proposedGrant", l.Validator<ProposedGrant, ProposedGrant>>;
export { proposedGrant };
/** A signature with a key of the signer. Of a change request: by its author, over a short summary of the request, never the patch or other content. Of a signed copy: by the owner’s layer key, over the copy without sig. */
type Signature = {
    $type?: "org.example.layer.defs#signature";
    /**
     * The did:key of the key that signed.
     */
    "key": l.DidString;
    /**
     * The signature, in base64url without padding.
     */
    "value": string;
};
export type { Signature };
/** A signature with a key of the signer. Of a change request: by its author, over a short summary of the request, never the patch or other content. Of a signed copy: by the owner’s layer key, over the copy without sig. */
declare const signature: l.TypedObjectSchema<"org.example.layer.defs#signature", l.Validator<Signature, Signature>>;
export { signature };
/** A version of a private item, signed for one recipient with the owner's layer key, so that the recipient can prove later what they received and from whom. The signature covers every field except sig. The schema cannot say all rules: check a copy with the rule function verifySignedCopy of the types package. */
type SignedCopy = {
    $type?: "org.example.layer.defs#signedCopy";
    /**
     * DID of the owner of the item, who sends the copy.
     */
    "owner": l.DidString;
    /**
     * DID of the one recipient of this copy.
     */
    "recipient": l.DidString;
    /**
     * The 'entity://' address of the item. Its owner MUST be owner.
     */
    "uri": l.UriString;
    /**
     * CID of record. It MUST match.
     */
    "cid": l.CidString;
    /**
     * The version of the item.
     */
    "record": l.LexMap;
    /**
     * When the copy was signed. This is a claim of the signer, not proof of time.
     */
    "deliveredAt": l.DatetimeString;
    "sig": Signature;
};
export type { SignedCopy };
/** A version of a private item, signed for one recipient with the owner's layer key, so that the recipient can prove later what they received and from whom. The signature covers every field except sig. The schema cannot say all rules: check a copy with the rule function verifySignedCopy of the types package. */
declare const signedCopy: l.TypedObjectSchema<"org.example.layer.defs#signedCopy", l.Validator<SignedCopy, SignedCopy>>;
export { signedCopy };
/** A signed copy with its evidence, which any app can check offline, also when the accounts and servers are gone. As a file it is this object as JSON. Check it with the rule function verifyCopyBundle of the types package. */
type CopyBundle = {
    $type?: "org.example.layer.defs#copyBundle";
    "copy": SignedCopy;
    /**
     * When the copy was received. A claim of whoever made the bundle.
     */
    "receivedAt": l.DatetimeString;
    "declaration": BundleDeclaration;
    /**
     * Missing if it could not be fetched. It SHOULD be added later. Without it, the account key is not checked.
     */
    "identity"?: BundleIdentity;
};
export type { CopyBundle };
/** A signed copy with its evidence, which any app can check offline, also when the accounts and servers are gone. As a file it is this object as JSON. Check it with the rule function verifyCopyBundle of the types package. */
declare const copyBundle: l.TypedObjectSchema<"org.example.layer.defs#copyBundle", l.Validator<CopyBundle, CopyBundle>>;
export { copyBundle };
/** The owner's layer declaration with its repository proof. */
type BundleDeclaration = {
    $type?: "org.example.layer.defs#bundleDeclaration";
    /**
     * The declaration, exactly as in the repository.
     */
    "record": l.LexMap;
    /**
     * The CAR file that com.atproto.sync.getRecord returns for the declaration.
     */
    "proof": Uint8Array;
    /**
     * When the declaration and proof were fetched.
     */
    "fetchedAt": l.DatetimeString;
};
export type { BundleDeclaration };
/** The owner's layer declaration with its repository proof. */
declare const bundleDeclaration: l.TypedObjectSchema<"org.example.layer.defs#bundleDeclaration", l.Validator<BundleDeclaration, BundleDeclaration>>;
export { bundleDeclaration };
/** The owner's identity data: operations for did:plc, document for did:web. It holds the account key that signed the repository. */
type BundleIdentity = {
    $type?: "org.example.layer.defs#bundleIdentity";
    /**
     * When the identity data was fetched.
     */
    "fetchedAt": l.DatetimeString;
    /**
     * For did:plc: the full operation log, as the directory's /<DID>/log returns it, oldest first.
     */
    "operations"?: (l.LexMap)[];
    /**
     * For did:web: the DID document as seen. It has no history.
     */
    "document"?: l.LexMap;
};
export type { BundleIdentity };
/** The owner's identity data: operations for did:plc, document for did:web. It holds the account key that signed the repository. */
declare const bundleIdentity: l.TypedObjectSchema<"org.example.layer.defs#bundleIdentity", l.Validator<BundleIdentity, BundleIdentity>>;
export { bundleIdentity };
