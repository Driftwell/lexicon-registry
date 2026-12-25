export interface EntityUriParts {
    /** The owner of the item. */
    did: string;
    /** The type of the item, an NSID. */
    type: string;
    /** The record key. */
    key: string;
}
export declare class InvalidEntityUriError extends Error {
    name: string;
}
/** Whether a DID is one of an owner, in normal form. The package does not export it. */
export declare function isOwner(did: string): boolean;
/**
 * Why the three parts are not those of an item, or nothing if they are. Shared
 * with `isItemUri`; the package does not export it.
 */
export declare function partProblem(did: unknown, type: unknown, key: unknown): string | undefined;
/**
 * The parts of an entity address.
 *
 * @throws {InvalidEntityUriError} If the text is not an address in normal form.
 */
export declare function parseEntityUri(uri: string): EntityUriParts;
/** Whether a value is an entity address in normal form. */
export declare function isEntityUri(value: unknown): value is string;
/**
 * The entity address of an item.
 *
 * @throws {InvalidEntityUriError} If a part is not in normal form.
 */
export declare function formatEntityUri({ did, type, key }: EntityUriParts): string;
