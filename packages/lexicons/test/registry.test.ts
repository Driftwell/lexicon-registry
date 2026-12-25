// Imported by path, so this tests the source and needs no build of dist/.
import { describe, expect, it } from 'vitest';
import { isEditorResultConsistent } from '../src/registry.js';

type Result = Parameters<typeof isEditorResultConsistent>[0];

const uri = 'at://did:plc:ana/net.sample.editor/3lab2c';
const active = { name: 'Plain editor' };
const check = (fields: Record<string, unknown>) =>
  isEditorResultConsistent({ uri, ...fields } as unknown as Result);

describe('isEditorResultConsistent', () => {
  it.each([
    ['an active result with its content', { status: 'active', active }],
    ['a status alone', { status: 'deleted' }],
    ['a hidden result with a reason', { status: 'hidden', reason: 'spam' }],
    ['an unknown extra field', { status: 'hidden', checkedAt: '2026-12-25T10:00:00Z' }],
  ])('accepts %s', (_case, fields) => {
    expect(check(fields)).toBe(true);
  });

  it.each([
    ['a hidden result with a name', { status: 'hidden', name: 'Plain editor' }],
    ['a hidden result with the active part', { status: 'hidden', active }],
    ['a deleted result with a description', { status: 'deleted', description: 'Text' }],
    ['an unknown status with the active part', { status: 'paused', active }],
    ['an active result without the active part', { status: 'active' }],
    ['an active result with a reason', { status: 'active', active, reason: 'spam' }],
  ])('refuses %s', (_case, fields) => {
    expect(check(fields)).toBe(false);
  });
});
