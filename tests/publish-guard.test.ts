import { describe, expect, it } from 'vitest';
import { PLACEHOLDER_NAMESPACE } from '../scripts/lib/namespace.mjs';
import { assertPublishable } from '../scripts/lib/publish-guard.mjs';

describe('publish guard', () => {
  const guard =
    (namespace: string, state: string, type = `${namespace}.note.post`) =>
    () =>
      assertPublishable({
        namespace,
        status: { [`${namespace}.note.post`]: { state } },
        types: [type],
      });

  it('refuses the placeholder namespace, even for a ready type', () => {
    // Built from parts, so that set-namespace does not rewrite it.
    const placeholder = ['org', 'example'].join('.');
    expect(PLACEHOLDER_NAMESPACE).toBe(placeholder);
    expect(guard(placeholder, 'ready')).toThrow('placeholder');
  });

  it('refuses a draft type and names it', () => {
    expect(guard('net.sample', 'draft')).toThrow('net.sample.note.post is a draft');
  });

  it('refuses a type without a status entry', () => {
    expect(guard('net.sample', 'ready', 'net.sample.note.other')).toThrow('no status entry');
  });

  it('refuses a type outside the namespace', () => {
    expect(guard('net.sample', 'ready', 'net.other.note.post')).toThrow('outside');
  });

  it('allows a ready type under another namespace', () => {
    expect(guard('net.sample', 'ready')).not.toThrow();
  });
});
