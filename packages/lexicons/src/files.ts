// Rules of the files of private items (`layer.getFile`, `layer.uploadFile` and
// the file rules of `layer.requestChange`). They are in docs/files.md. The
// functions take data and make no network calls. Storing and removing files is
// the server's work.
import { cidForRawBytes, ifCid } from '@atproto/lex';
import type { GrantTerms } from './layer-records.js';

/** Sizes are in bytes (1 MB is 1,000,000), times in seconds. */
export const FILE_LIMITS = Object.freeze({
  /** Every server accepts a file of at least this size. */
  minimumMaxSize: 10_000_000,
  /** The largest file that a server accepts, unless it is set otherwise. */
  defaultMaxSize: 50_000_000,
  /** Held and suggested files of one caller for one owner. */
  heldFiles: 100,
  heldBytes: 100_000_000,
  /** How long an upload is held, unless the server is set otherwise. */
  hold: 24 * 60 * 60,
  minimumHold: 60 * 60,
  /** Length of a content type. */
  typeMax: 255,
});

/** The headers of every file that `getFile` returns, beside type and length. */
export const FILE_RESPONSE_HEADERS = Object.freeze({
  'X-Content-Type-Options': 'nosniff',
  'Content-Disposition': 'attachment',
  'Content-Security-Policy': "default-src 'none'; sandbox",
  'Cache-Control': 'no-store',
});

/** A file as a record refers to it. */
export interface FileRef {
  cid: string;
  mimeType: string;
  size: number;
}

/** All headers of a successful answer of `getFile`. */
export function fileResponseHeaders(file: Pick<FileRef, 'mimeType' | 'size'>) {
  return {
    'Content-Type': file.mimeType,
    'Content-Length': String(file.size),
    ...FILE_RESPONSE_HEADERS,
  };
}

/** The CID of a file: CIDv1 of codec raw over the SHA-256 of its bytes. */
export async function fileCid(bytes: Uint8Array): Promise<string> {
  return (await cidForRawBytes(bytes)).toString();
}

// A token of RFC 9110, without `*`, which would name no single type.
const TOKEN = "[A-Za-z0-9!#$%&'+.^_`|~-]+";
const TYPE = new RegExp(`^${TOKEN}/${TOKEN}$`);

/**
 * A content type as it is stored: `type/subtype` in lowercase, without
 * parameters. `undefined` if there is none that can be used: refuse the upload
 * with `InvalidRequest`.
 */
export function normalizeFileType(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const type = (value.split(';', 1)[0] as string).trim().toLowerCase();
  return type.length <= FILE_LIMITS.typeMax && TYPE.test(type) ? type : undefined;
}

/**
 * Whether one grant lets its audience upload a file. Ask for each grant of the
 * caller, with `grantTerms`: one that allows it is enough. If none does, answer
 * `ChangeNotAllowed` and delete the files that the caller still holds.
 */
export function allowsUpload(terms: GrantTerms): boolean {
  return (
    (terms.access === 'write' || terms.access === 'suggest') &&
    (terms.operations.includes('create') || terms.operations.includes('update'))
  );
}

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
export function checkUploadSize(options: {
  received: number;
  declared?: number | undefined;
  maxSize?: number | undefined;
}): UploadSizeCheck {
  const { received, declared, maxSize = FILE_LIMITS.defaultMaxSize } = options;
  if (received > maxSize || (declared ?? 0) > maxSize) return 'FileTooLarge';
  if (received === 0 || (declared !== undefined && declared !== received)) return 'InvalidFile';
  return 'valid';
}

/**
 * Whether a caller may hold one more file for an owner; if not, answer
 * `UploadLimitReached`.
 *
 * @param counted The files that the caller holds for this owner, and those that
 *   its waiting suggestions keep. A file may be listed more than once.
 * @param file The uploaded file. One that counts already always fits.
 */
export function fitsUploadLimit(
  counted: readonly Pick<FileRef, 'cid' | 'size'>[],
  file: Pick<FileRef, 'cid' | 'size'>,
  limits: { heldFiles: number; heldBytes: number } = FILE_LIMITS,
): boolean {
  const sizes = new Map(counted.map(({ cid, size }) => [cid, size]));
  if (sizes.has(file.cid)) return true;
  const bytes = [...sizes.values()].reduce((sum, size) => sum + size, file.size);
  return sizes.size + 1 <= limits.heldFiles && bytes <= limits.heldBytes;
}

/**
 * When the hold of an upload ends.
 *
 * @param now The time of the upload.
 * @param current The end of the hold that the caller already has on the same
 *   bytes for this owner. It is never made shorter.
 * @param seconds How long the server holds a file; at least `minimumHold`.
 * @throws {TypeError} When a value is not a time.
 */
export function holdExpiry(now: Date, current?: Date, seconds: number = FILE_LIMITS.hold): Date {
  const end = now.getTime() + Math.max(seconds, FILE_LIMITS.minimumHold) * 1000;
  const time = Math.max(end, current?.getTime() ?? end);
  if (Number.isNaN(time)) throw new TypeError('not a time');
  return new Date(time);
}

/** The CID of a blob reference, decoded or as `$link`; empty if it has none. */
function linkText(ref: unknown): string {
  const cid = ifCid(ref);
  if (cid) return cid.toString();
  const link = (ref as { $link?: unknown } | null | undefined)?.$link;
  return typeof link === 'string' ? link : '';
}

/**
 * Every blob reference of a record, at any depth, in an order that does not
 * depend on the order of its keys. The record is in its JSON form or holds
 * decoded links. A reference that is incomplete has an empty `cid` or
 * `mimeType`, or the `size` -1, so that it matches no stored file.
 */
export function findFileRefs(record: unknown): FileRef[] {
  const found: FileRef[] = [];
  const seen = new Set<object>();
  const stack: unknown[] = [record];
  while (stack.length > 0) {
    const value = stack.pop();
    if (typeof value !== 'object' || value === null || value instanceof Uint8Array) continue;
    if (seen.has(value) || ifCid(value)) continue;
    seen.add(value);
    const object = value as Record<string, unknown>;
    if (object['$type'] === 'blob') {
      const { ref, mimeType, size } = object;
      found.push({
        cid: linkText(ref),
        mimeType: typeof mimeType === 'string' ? mimeType : '',
        size: Number.isSafeInteger(size) ? (size as number) : -1,
      });
      continue;
    }
    // The last one pushed is read first.
    for (const key of Object.keys(object).sort().reverse()) stack.push(object[key]);
  }
  return found;
}

const sameFile = (a: FileRef, b: FileRef): boolean =>
  a.cid === b.cid && a.mimeType === b.mimeType && a.size === b.size;

/**
 * The references of the record after a change that the current version does not
 * have with the same CID, type and size, each once. Pass `undefined` as
 * `current` for a `create`, and as `next` for a `delete`.
 */
export function newFileRefs(current: unknown, next: unknown): FileRef[] {
  const old = findFileRefs(current);
  return findFileRefs(next).filter(
    (ref, index, all) =>
      !old.some((other) => sameFile(other, ref)) &&
      all.findIndex((other) => sameFile(other, ref)) === index,
  );
}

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
export function checkNewFiles(options: {
  current?: unknown;
  next?: unknown;
  isPublic: boolean;
  usable: readonly FileRef[];
}): NewFilesCheck {
  const { current, next, isPublic, usable } = options;
  const added = newFileRefs(current, next);
  if (added.length === 0) return 'valid';
  if (isPublic) return 'ChangeNotAllowed';
  const files = [...usable, ...findFileRefs(current)];
  if (!added.every((ref) => files.some((file) => file.cid === ref.cid))) return 'FileNotFound';
  return added.every((ref) => files.some((file) => sameFile(file, ref)))
    ? 'valid'
    : 'InvalidRecord';
}
