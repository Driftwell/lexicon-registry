export type PatchOperation = {
    op: 'add' | 'replace' | 'test';
    path: string;
    value: unknown;
} | {
    op: 'remove';
    path: string;
} | {
    op: 'move' | 'copy';
    from: string;
    path: string;
};
/** A patch that cannot be read, written or applied. */
export declare class InvalidPatchError extends Error {
    name: string;
}
/** Sizes are in bytes of JSON text in UTF-8. */
export declare const PATCH_LIMITS: Readonly<{
    /** Size of the patch text. */
    text: 1048576;
    operations: 10000;
    /** Size of the document at any step of applying a patch. */
    result: 8388608;
    /** Size of all values that the `copy` operations of one patch copy. */
    copied: 8388608;
    /** Levels of arrays and objects. */
    depth: 257;
}>;
/**
 * The operations in the text of a patch.
 *
 * @throws {InvalidPatchError} If the text is not a patch, has a key twice in one
 *   object or is over a limit.
 */
export declare function readPatch(text: string): PatchOperation[];
/**
 * The text of a patch, as `requestChange` takes it in `patch`.
 *
 * @throws {InvalidPatchError} If the operations are no patch or over a limit.
 */
export declare function writePatch(operations: readonly PatchOperation[]): string;
/**
 * The document after a patch. The document is in its JSON form (`$link` and
 * `$bytes`, not decoded values) and is not changed. Either every operation
 * applies or none does.
 *
 * @throws {InvalidPatchError} If an operation does not apply or a limit is
 *   passed.
 */
export declare function applyPatch(document: unknown, patch: readonly PatchOperation[]): unknown;
/**
 * Whether a patch of `document` changes only what the `fields` of a grant cover.
 * A pointer covers its field and everything below it. Both paths of `move` and
 * `copy` count, and `test` does not. Adding or removing an array entry needs the
 * whole array covered, because other entries change position. Without `fields`,
 * everything is covered.
 *
 * This does not say that the patch applies: use `applyPatch` on the same
 * document.
 *
 * @throws {InvalidPatchError} If the operations are no patch.
 */
export declare function patchAllowedByFields(patch: readonly PatchOperation[], fields: readonly string[] | undefined, document: unknown): boolean;
