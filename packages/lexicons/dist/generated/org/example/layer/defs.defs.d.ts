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
/** The signature of a change request by its author. It signs a short summary of the request, never the patch or other content. */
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
/** The signature of a change request by its author. It signs a short summary of the request, never the patch or other content. */
declare const signature: l.TypedObjectSchema<"org.example.layer.defs#signature", l.Validator<Signature, Signature>>;
export { signature };
