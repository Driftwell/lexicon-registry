import { cidForRawBytes } from '@atproto/lex';
import { describe, expect, it } from 'vitest';
import {
  allowsUpload,
  checkNewFiles,
  checkUploadSize,
  FILE_LIMITS,
  fileCid,
  fileResponseHeaders,
  findFileRefs,
  fitsUploadLimit,
  holdExpiry,
  newFileRefs,
  normalizeFileType,
  type FileRef,
} from '../src/files.js';
import { grantTerms } from '../src/layer-records.js';

const bytes = new TextEncoder().encode('hello');
// The raw CIDv1 of the SHA-256 of "hello".
const HELLO = 'bafkreibm6jg3ux5qumhcn2b3flc3tyu6dmlb4xa7u5bf44yegnrjhc4yeq';
const OTHER = 'bafkreifzjut3te2nhyekklss27nh3k72ysco7y32koao5eei66wof36n5e';
const file: FileRef = { cid: HELLO, mimeType: 'text/plain', size: 5 };

const blob = ({ cid, mimeType, size }: FileRef) => ({
  $type: 'blob',
  ref: { $link: cid },
  mimeType,
  size,
});

describe('a file', () => {
  it('is named by the raw CIDv1 of its bytes', async () => {
    expect(await fileCid(bytes)).toBe(HELLO);
  });

  it('is served as a download', () => {
    expect(fileResponseHeaders({ mimeType: 'text/html', size: 5 })).toEqual({
      'Content-Type': 'text/html',
      'Content-Length': '5',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'attachment',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': 'no-store',
    });
  });

  it.each([
    ['Text/Plain; charset=utf-8', 'text/plain'],
    ['application/vnd.api+json', 'application/vnd.api+json'],
    ['text', undefined],
    ['text/', undefined],
    ['*/*', undefined],
    ['text/pl ain', undefined],
    [`a/${'b'.repeat(254)}`, undefined],
    [undefined, undefined],
  ])('has the stored type of %s', (value, expected) => {
    expect(normalizeFileType(value)).toBe(expected);
  });
});

describe('uploading', () => {
  const terms = (access: string, operations?: string[]) =>
    grantTerms(
      {
        $type: 'org.example.layer.grant',
        audience: 'did:web:app.example',
        collections: ['org.example.task'],
        access,
        ...(operations ? { operations } : {}),
        createdAt: '2026-12-25T10:00:00Z',
      },
      'did:plc:ana',
      new Date('2026-12-26T10:00:00Z'),
    );

  it.each([
    ['write', undefined, true],
    ['suggest', ['create'], true],
    ['write', ['delete', 'update'], true],
    ['write', ['delete'], false],
    ['write', ['share'], false],
    ['read', ['create'], false],
  ])('needs a grant that can add a file: %s %s', (access, operations, expected) => {
    expect(allowsUpload(terms(access, operations))).toBe(expected);
  });

  const max = FILE_LIMITS.defaultMaxSize;
  it.each([
    [{ received: 1 }, 'valid'],
    [{ received: max, declared: max }, 'valid'],
    [{ received: max + 1 }, 'FileTooLarge'],
    [{ received: 0, declared: max + 1 }, 'FileTooLarge'],
    [{ received: 0 }, 'InvalidFile'],
    [{ received: 4, declared: 5 }, 'InvalidFile'],
    [{ received: 11, maxSize: 10 }, 'FileTooLarge'],
  ])('has a size limit: %o', (size, expected) => {
    expect(checkUploadSize(size)).toBe(expected);
  });

  it('counts each file once against both limits', () => {
    const limits = { heldFiles: 2, heldBytes: 10 };
    const a = { cid: 'a', size: 4 };
    const b = { cid: 'b', size: 4 };
    expect(fitsUploadLimit([a, a], b, limits)).toBe(true);
    expect(fitsUploadLimit([a, a], { cid: 'b', size: 6 }, limits)).toBe(true);
    expect(fitsUploadLimit([a], { cid: 'b', size: 7 }, limits)).toBe(false);
    expect(fitsUploadLimit([a, b], { cid: 'c', size: 1 }, limits)).toBe(false);
    expect(fitsUploadLimit([a, b], a, limits)).toBe(true);
  });

  it('holds a file for a day, at least an hour, and never shortens a hold', () => {
    const now = new Date('2026-12-26T10:00:00Z');
    const later = new Date('2026-12-30T10:00:00Z');
    expect(holdExpiry(now).toISOString()).toBe('2026-12-27T10:00:00.000Z');
    expect(holdExpiry(now, undefined, 1).toISOString()).toBe('2026-12-26T11:00:00.000Z');
    expect(holdExpiry(now, later)).toEqual(later);
    expect(holdExpiry(later, now).toISOString()).toBe('2026-12-31T10:00:00.000Z');
    expect(() => holdExpiry(new Date('never'))).toThrow(TypeError);
  });
});

describe('file references of a change', () => {
  const check = (current: unknown, next: unknown, usable: FileRef[] = [], isPublic = false) =>
    checkNewFiles({ current, next, usable, isPublic });

  it('are found at any depth, in JSON form or decoded', async () => {
    const record = { b: [{ c: blob(file) }], a: blob({ ...file, cid: OTHER }) };
    expect(findFileRefs(record).map((ref) => ref.cid)).toEqual([OTHER, HELLO]);
    const ref = await cidForRawBytes(bytes);
    const decoded = { $type: 'blob', ref, mimeType: file.mimeType, size: file.size };
    expect(findFileRefs({ file: decoded })).toEqual([file]);
  });

  it('need no check when they stay as they were', () => {
    const current = { title: 'a', file: blob(file) };
    expect(newFileRefs(current, { title: 'b', file: blob(file) })).toEqual([]);
    expect(check(current, { title: 'b', file: blob(file) })).toBe('valid');
    expect(check(current, undefined)).toBe('valid');
  });

  it('are all new for a create, each listed once', () => {
    expect(newFileRefs(undefined, { a: blob(file), b: blob(file) })).toEqual([file]);
  });

  it('are new when only the type or size changes, and then do not match', () => {
    for (const changed of [
      { ...file, mimeType: 'text/html' },
      { ...file, size: 6 },
    ]) {
      expect(check({ f: blob(file) }, { f: blob(changed) })).toBe('InvalidRecord');
    }
  });

  it('need a file that the caller may use', () => {
    expect(check(undefined, { f: blob(file) })).toBe('FileNotFound');
    expect(check(undefined, { f: blob(file) }, [file])).toBe('valid');
    expect(check(undefined, { f: { $type: 'blob' } }, [file])).toBe('FileNotFound');
  });

  it('must equal one of the usable files in type and size', () => {
    const html = { ...file, mimeType: 'text/html' };
    expect(check(undefined, { f: blob(html) }, [file])).toBe('InvalidRecord');
    expect(check(undefined, { f: blob(html) }, [file, html])).toBe('valid');
  });

  it('cannot be added to a public record', () => {
    expect(check({}, { f: blob(file) }, [file], true)).toBe('ChangeNotAllowed');
    expect(check({ f: blob(file) }, { f: blob(file), t: 1 }, [], true)).toBe('valid');
  });

  it('are refused as not found before anything is said about type or size', () => {
    const next = { a: blob({ ...file, size: 6 }), b: blob({ ...file, cid: OTHER }) };
    expect(check(undefined, next, [file])).toBe('FileNotFound');
  });
});
