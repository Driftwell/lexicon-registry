import type { GrantTerms } from './layer-records.js';
/** Sizes are in bytes (1 MB is 1,000,000), times in seconds. */
export declare const FILE_LIMITS: Readonly<{
    /** Every server accepts a file of at least this size. */
    minimumMaxSize: 10000000;
    /** The largest file that a server accepts, unless it is set otherwise. */
    defaultMaxSize: 50000000;
    /** Held and suggested files of one caller for one owner. */
    heldFiles: 100;
    heldBytes: 100000000;
    /** How long an upload is held, unless the server is set otherwise. */
    hold: number;
    minimumHold: number;
    /** Length of a content type. */
    typeMax: 255;
}>;
/** The headers of every file that `getFile` returns, beside type and length. */
export declare const FILE_RESPONSE_HEADERS: Readonly<{
    'X-Content-Type-Options': "nosniff";
    'Content-Disposition': "attachment";
    'Content-Security-Policy': "default-src 'none'; sandbox";
    'Cache-Control': "no-store";
}>;
/** A file as a record refers to it. */
export interface FileRef {
    cid: string;
    mimeType: string;
    size: number;
}
/** All headers of a successful answer of `getFile`. */
export declare function fileResponseHeaders(file: Pick<FileRef, 'mimeType' | 'size'>): {
    'X-Content-Type-Options': "nosniff";
    'Content-Disposition': "attachment";
    'Content-Security-Policy': "default-src 'none'; sandbox";
    'Cache-Control': "no-store";
    'Content-Type': string;
    'Content-Length': string;
};
/** The CID of a file: CIDv1 of codec raw over the SHA-256 of its bytes. */
export declare function fileCid(bytes: Uint8Array): Promise<string>;
/**
 * A content type as it is stored: `type/subtype` in lowercase, without
 * parameters. `undefined` if there is none that can be used: refuse the upload
 * with `InvalidRequest`.
 */
export declare function normalizeFileType(value: unknown): string | undefined;
/**
 * Whether one grant lets its audience upload a file. Ask for each grant of the
 * caller, with `grantTerms`: one that allows it is enough. If none does, answer
 * `ChangeNotAllowed` and delete the files that the caller still holds.
 */
export declare function allowsUpload(terms: GrantTerms): boolean;
export type UploadSizeCheck = 'valid' | 'FileTooLarge' | 'InvalidFile';
/**
 * Checks the size of an upload, or gives the error to answer with. A server
 * refuses a `declared` length over its limit before it reads, and stops reading
 * when `received` passes the limit.
 *
 * @param options.received The number of bytes of the body.
 * @param options.declared The length that the request declared, if it did.
 * @param options.maxSize The server's limit.
 */
export declare function checkUploadSize(options: {
    received: number;
    declared?: number | undefined;
    maxSize?: number | undefined;
}): UploadSizeCheck;
/**
 * Whether a caller may hold one more file for an owner; if not, answer
 * `UploadLimitReached`.
 *
 * @param counted The files that the caller holds for this owner, and those that
 *   its waiting suggestions keep. A file may be listed more than once.
 * @param file The uploaded file. One that counts already always fits.
 */
export declare function fitsUploadLimit(counted: readonly Pick<FileRef, 'cid' | 'size'>[], file: Pick<FileRef, 'cid' | 'size'>, limits?: {
    heldFiles: number;
    heldBytes: number;
}): boolean;
/**
 * When the hold of an upload ends.
 *
 * @param now The time of the upload.
 * @param current The end of the hold that the caller already has on the same
 *   bytes for this owner. It is never made shorter.
 * @param seconds How long the server holds a file; at least `minimumHold`.
 * @throws {TypeError} When a value is not a time.
 */
export declare function holdExpiry(now: Date, current?: Date, seconds?: number): Date;
/**
 * Every blob reference of a record, at any depth, in an order that does not
 * depend on the order of its keys. The record is in its JSON form or holds
 * decoded links. A reference that is incomplete has an empty `cid` or
 * `mimeType`, or the `size` -1, so that it matches no stored file.
 */
export declare function findFileRefs(record: unknown): FileRef[];
/**
 * The references of the record after a change that the current version does not
 * have with the same CID, type and size, each once. Pass `undefined` as
 * `current` for a `create`, and as `next` for a `delete`.
 */
export declare function newFileRefs(current: unknown, next: unknown): FileRef[];
export type NewFilesCheck = 'valid' | 'ChangeNotAllowed' | 'FileNotFound' | 'InvalidRecord';
/**
 * Checks the file references that a change adds, or gives the error to answer
 * with. Call it after the grant and the record have been checked: the record
 * type's own `accept` and `maxSize` are part of the record check.
 *
 * @param options.current The current version, which the caller can read; none
 *   for a `create`.
 * @param options.next The record after the change; none for a `delete`.
 * @param options.isPublic Whether the record is public (`at://`).
 * @param options.usable The files that the caller holds for this owner, and
 *   those of current private items of this owner that it can read now. When a
 *   waiting suggestion is accepted, also the files that it keeps.
 */
export declare function checkNewFiles(options: {
    current?: unknown;
    next?: unknown;
    isPublic: boolean;
    usable: readonly FileRef[];
}): NewFilesCheck;
