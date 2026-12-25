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
