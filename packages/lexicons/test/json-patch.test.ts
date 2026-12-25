import { describe, expect, it } from 'vitest';
import {
  applyPatch,
  InvalidPatchError,
  PATCH_LIMITS,
  patchAllowedByFields,
  readPatch,
  writePatch,
  type PatchOperation,
} from '../src/json-patch.js';

const doc = { title: 'x', status: 'open', tags: ['a', 'b'], a: { b: 1 }, ab: 2 };

const refused = (run: () => unknown) => expect(run).toThrow(InvalidPatchError);

describe('the text of a patch', () => {
  it('writes and reads plain values', () => {
    const patch: PatchOperation[] = [{ op: 'replace', path: '/status', value: 'done' }];
    const text = writePatch(patch);
    expect(text).toBe('[{"op":"replace","path":"/status","value":"done"}]');
    expect(readPatch(text)).toEqual(patch);
    for (const value of [null, 0, false, '', [], {}]) {
      expect(readPatch(writePatch([{ op: 'add', path: '/x', value }]))).toEqual([
        { op: 'add', path: '/x', value },
      ]);
    }
  });

  it('leaves out members that do not count', () => {
    expect(readPatch('[{"op":"remove","path":"/a","value":1,"note":"x"}]')).toEqual([
      { op: 'remove', path: '/a' },
    ]);
  });

  it.each([
    'no JSON',
    '{}',
    '[1]',
    '[{"op":"purge","path":"/a"}]',
    '[{"op":"add","path":"/a"}]',
    '[{"op":"move","path":"/a"}]',
    '[{"op":"remove","path":"a"}]',
    '[{"op":"remove","path":"/a~2"}]',
    '[{"op":"remove","path":"/a","path":"/b"}]',
    '[{"op":"add","path":"/x","value":{"k":1,"\\u006b":2}}]',
    '[{"op":"add","path":"/x","value":[{"k":{"q":1},"k":2}]}]',
    '[{"op":"remove","path":"/__proto__/x"}]',
    '[{"op":"move","from":"/__proto__","path":"/x"}]',
    '[{"op":"add","path":"/x","value":{"__proto__":{}}}]',
  ])('refuses %s', (text) => {
    refused(() => readPatch(text));
  });

  it('allows the same key in two objects, and braces in strings', () => {
    const text = '[{"op":"add","path":"/x","value":{"a":"{\\"a\\":1,","b":{"a":1},"c":[{"a":1}]}}]';
    expect(readPatch(text)).toHaveLength(1);
  });

  it('refuses text over 1 MiB, counted in bytes', () => {
    const patch = (value: string): PatchOperation[] => [{ op: 'add', path: '/x', value }];
    const overhead = writePatch(patch('')).length;
    const fits = 'a'.repeat(PATCH_LIMITS.text - overhead);
    expect(readPatch(writePatch(patch(fits)))).toHaveLength(1);
    refused(() => writePatch(patch(`${fits}a`)));
    refused(() => readPatch(JSON.stringify(patch(`${fits}a`))));
    refused(() => writePatch(patch('é'.repeat(PATCH_LIMITS.text / 2))));
  });

  it('refuses too many operations', () => {
    const many = (count: number) =>
      Array.from({ length: count }, (): PatchOperation => ({ op: 'remove', path: '/a' }));
    expect(readPatch(writePatch(many(PATCH_LIMITS.operations)))).toHaveLength(10_000);
    refused(() => writePatch(many(PATCH_LIMITS.operations + 1)));
  });
});

describe('applying a patch', () => {
  it('runs every operation and leaves the document as it was', () => {
    const before = structuredClone(doc);
    expect(
      applyPatch(doc, [
        { op: 'test', path: '/a', value: { b: 1 } },
        { op: 'add', path: '/tags/1', value: 'c' },
        { op: 'add', path: '/tags/-', value: 'd' },
        { op: 'remove', path: '/tags/0' },
        { op: 'replace', path: '/status', value: 'done' },
        { op: 'move', from: '/ab', path: '/a/c' },
        { op: 'copy', from: '/a', path: '/d' },
        { op: 'remove', path: '/d/b' },
        { op: 'move', from: '/title', path: '/title' },
      ]),
    ).toEqual({
      title: 'x',
      status: 'done',
      tags: ['c', 'b', 'd'],
      a: { b: 1, c: 2 },
      d: { c: 2 },
    });
    expect(doc).toEqual(before);
  });

  it('reads escapes, the empty key and the whole document', () => {
    const escaped = { 'a/b': 1, 'm~n': 2, '': 3, '~1': 4 };
    expect(
      applyPatch(escaped, [
        { op: 'remove', path: '/a~1b' },
        { op: 'remove', path: '/m~0n' },
        { op: 'remove', path: '/' },
        { op: 'remove', path: '/~01' },
      ]),
    ).toEqual({});
    expect(applyPatch(doc, [{ op: 'replace', path: '', value: { x: 1 } }])).toEqual({ x: 1 });
  });

  it.each<PatchOperation>([
    { op: 'remove', path: '/none' },
    { op: 'remove', path: '' },
    { op: 'replace', path: '/none', value: 1 },
    { op: 'add', path: '/none/x', value: 1 },
    { op: 'add', path: '/tags/3', value: 1 },
    { op: 'add', path: '/tags/01', value: 1 },
    { op: 'remove', path: '/tags/-' },
    { op: 'remove', path: '/title/0' },
    { op: 'remove', path: '/toString' },
    { op: 'test', path: '/status', value: 'done' },
    { op: 'move', from: '/a', path: '/a/b/c' },
    { op: 'copy', from: '/none', path: '/x' },
  ])('refuses $op $path', (operation) => {
    refused(() => applyPatch(doc, [operation]));
  });

  it('limits the size of the result and of what is copied', () => {
    const big = { a: ['x'.repeat(1_000_000)] };
    const double: PatchOperation = { op: 'copy', from: '/a', path: '/a/-' };
    refused(() =>
      applyPatch(
        big,
        Array.from({ length: 4 }, () => double),
      ),
    );

    const again: PatchOperation[] = [
      { op: 'copy', from: '/a', path: '/b' },
      { op: 'remove', path: '/b' },
    ];
    expect(applyPatch(big, Array.from({ length: 8 }, () => again).flat())).toEqual(big);
    refused(() => applyPatch(big, Array.from({ length: 9 }, () => again).flat()));
  });

  it('counts the size of the result exactly', () => {
    // {"a":"…","b":1} is the text without the long string plus its length.
    const value = 'x'.repeat(PATCH_LIMITS.result - '{"a":"","b":1}'.length);
    const add: PatchOperation = { op: 'add', path: '/b', value: 1 };
    expect(applyPatch({ a: value }, [add])).toBeTruthy();
    refused(() => applyPatch({ a: `${value}x` }, [add]));
  });

  it('limits how deeply a result is nested', () => {
    const deeper: PatchOperation[] = [
      { op: 'add', path: '/n', value: {} },
      { op: 'move', from: '/a', path: '/n/a' },
      { op: 'move', from: '/n', path: '/a' },
    ];
    refused(() => applyPatch({ a: {} }, Array.from({ length: 300 }, () => deeper).flat()));
  });
});

describe('field limits', () => {
  const allowed = (fields: string[] | undefined, ...patch: PatchOperation[]) =>
    patchAllowedByFields(patch, fields, doc);

  it('covers a field and what is below it, by whole segments', () => {
    const inside: PatchOperation = { op: 'replace', path: '/a/b', value: 2 };
    const outside: PatchOperation = { op: 'replace', path: '/ab', value: 3 };
    expect(allowed(['/a'], inside)).toBe(true);
    expect(allowed(['/a'], outside)).toBe(false);
    expect(allowed([], inside)).toBe(false);
    expect(allowed(['a'], inside)).toBe(false);
    expect(allowed(undefined, outside)).toBe(true);
    expect(allowed([''], outside)).toBe(true);
  });

  it('needs both paths of a move and a copy, and none of a test', () => {
    for (const op of ['move', 'copy'] as const) {
      const patch: PatchOperation = { op, from: '/status', path: '/title' };
      expect(allowed(['/title'], patch)).toBe(false);
      expect(allowed(['/status'], patch)).toBe(false);
      expect(allowed(['/status', '/title'], patch)).toBe(true);
    }
    expect(allowed([], { op: 'test', path: '/title', value: 'x' })).toBe(true);
  });

  it('needs the whole array when entries shift', () => {
    const fields = ['/tags/0', '/title'];
    expect(allowed(fields, { op: 'replace', path: '/tags/0', value: 'z' })).toBe(true);
    for (const patch of [
      { op: 'add', path: '/tags/0', value: 'z' },
      { op: 'remove', path: '/tags/0' },
      { op: 'move', from: '/tags/0', path: '/title' },
      { op: 'move', from: '/title', path: '/tags/0' },
      { op: 'copy', from: '/title', path: '/tags/0' },
    ] satisfies PatchOperation[]) {
      expect(allowed(fields, patch), patch.op).toBe(false);
      expect(allowed(['/tags', '/title'], patch), patch.op).toBe(true);
    }
  });
});
