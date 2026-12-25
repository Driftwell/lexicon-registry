/**
 * Whether an address is allowed in an item reference (`layer.defs#itemRef`): an
 * entity address, or `at://` followed by a DID, a type and a key under the same
 * rules. The schema alone accepts other URIs.
 */
export declare function isItemUri(value: unknown): value is string;
