import { toBase64 } from '@atproto/lex';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkChangeRequest } from '../src/change-requests.js';
import {
  changeSummaryBytes,
  changeSummaryFromHistory,
  verifyChange,
  type ChangeSummary,
} from '../src/change-signature.js';
import type * as change from '../src/generated/org/example/layer/change.defs.js';
import { applyPatch, readPatch } from '../src/json-patch.js';
import { isHistoryRecord } from '../src/layer-records.js';
import { recordCid } from '../src/record-cid.js';

const cases = <T>(file: string): T[] =>
  (
    JSON.parse(
      readFileSync(join(import.meta.dirname, '../vectors/change-requests', file), 'utf8'),
    ) as { cases: T[] }
  ).cases;

const patches = cases<{
  name: string;
  before: unknown;
  patch: string;
  after: unknown;
  baseCid: string;
  resultCid: string;
}>('patch.json');

const summaries = cases<{
  name: string;
  summary?: ChangeSummary;
  bytes?: string;
  history: change.Main;
  valid: boolean;
}>('summaries.json');

const requests = cases<{ name: string; input: unknown; check: string }>('requests.json');

describe('vectors of change requests', () => {
  it.each(patches)('$name', async ({ before, patch, after, baseCid, resultCid }) => {
    const result = applyPatch(before, readPatch(patch));
    expect(result).toEqual(after);
    expect(await recordCid(before)).toBe(baseCid);
    expect(await recordCid(result)).toBe(resultCid);
  });

  it.each(summaries)('$name verifies from history: $valid', async ({ history, valid }) => {
    expect(isHistoryRecord(history)).toBe(true);
    expect(
      await verifyChange(
        changeSummaryFromHistory(history),
        history.sig as NonNullable<change.Main['sig']>,
      ),
    ).toBe(valid);
  });

  it.each(summaries.filter((found) => found.valid))(
    '$name has the bytes of the vector',
    ({ summary, bytes, history }) => {
      expect(toBase64(changeSummaryBytes(summary as ChangeSummary), 'base64url')).toBe(bytes);
      expect(toBase64(changeSummaryBytes(changeSummaryFromHistory(history)), 'base64url')).toBe(
        bytes,
      );
    },
  );

  it('has a signed summary for each operation', () => {
    expect(summaries.filter((found) => found.valid).map((found) => found.name)).toEqual([
      'create',
      'update',
      'delete',
      'share',
    ]);
  });

  it.each(requests)('request: $name', ({ input, check }) => {
    expect(checkChangeRequest(input)).toBe(check);
  });
});
