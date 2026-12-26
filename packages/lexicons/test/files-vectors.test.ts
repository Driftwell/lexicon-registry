import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { jsonToLex } from '@atproto/lex';
import { describe, expect, it } from 'vitest';
import { fileCid, findFileRefs } from '../src/files.js';
import * as getFile from '../src/generated/org/example/layer/getFile.defs.js';
import * as uploadFile from '../src/generated/org/example/layer/uploadFile.defs.js';
import { checkServiceToken } from '../src/service-token.js';
import { Files, type Change, type Limits } from './files-model.js';

const read = (name: string): unknown =>
  JSON.parse(readFileSync(join(import.meta.dirname, '../vectors/files', name), 'utf8'));

const decode = (text: string) => Uint8Array.from(Buffer.from(text, 'base64'));

interface FileCase {
  name: string;
  bytes: string;
  cid: string;
  blob: { mimeType: string; size: number };
}

interface TokenCase {
  name: string;
  method: string;
  token: string;
  didDocument: unknown;
  audience: string;
  caller: string;
  now: string;
  usedIds: { iss: string; jti: string }[];
  expected: unknown;
}

type Step = { expected: unknown } & (
  | { do: 'grant'; id: string; owner?: string; audience: string; record: object; waiting?: boolean }
  | { do: 'revoke'; id: string }
  | { do: 'item'; uri: string; record: unknown; files: { bytes: string }[] }
  | { do: 'delete'; uri: string }
  | {
      do: 'upload';
      caller: string;
      owner: string;
      type: string;
      body: string;
      declared?: number;
    }
  | ({ do: 'change' } & Change)
  | { do: 'get'; caller: string; owner: string; uri: string; cid: string }
  | { do: 'decide'; requestId: string; accept: boolean }
  | { do: 'wait'; seconds: number }
  | { do: 'account'; state: Files['account'] }
  | { do: 'stored'; cid: string }
);

interface Scenario {
  name: string;
  limits?: Partial<Limits>;
  steps: Step[];
}

const { cases } = read('cases.json') as { cases: FileCase[] };
const auth = read('auth.json') as { cases: TokenCase[] };
const state = read('state.json') as { cases: Scenario[] };
const errors = read('errors.json') as {
  cases: (Scenario & { method: string; error: string })[];
};

const OWNER = 'did:plc:ana';

async function run({ limits, steps }: Scenario): Promise<unknown> {
  const files = new Files(new Date('2026-12-26T10:00:00Z'), limits);
  let last: unknown;
  for (const [index, step] of steps.entries()) {
    const where = `step ${index + 1}: ${step.do}`;
    if (step.do === 'grant') {
      const { id, owner = OWNER, audience, record, waiting = false } = step;
      files.grant({ id, owner, audience, record, waiting });
    } else if (step.do === 'revoke') files.revoke(step.id);
    else if (step.do === 'item') {
      await files.putItem(
        step.uri,
        step.record,
        step.files.map((file) => decode(file.bytes)),
      );
    } else if (step.do === 'delete') files.deleteItem(step.uri);
    else if (step.do === 'wait') files.wait(step.seconds);
    else if (step.do === 'account') files.account = step.state;
    else if (step.do === 'stored') expect(files.stored(step.cid), where).toBe(step.expected);
    else if (step.do === 'decide') {
      const status = await files.decide(step.requestId, step.accept);
      expect({ status }, where).toEqual(step.expected);
    } else if (step.do === 'upload') {
      const { caller, owner, type: contentType, body, declared } = step;
      last = await files.uploadFile({
        caller,
        owner,
        contentType,
        body: decode(body),
        declared,
      });
      expect(last, where).toEqual(step.expected);
    } else if (step.do === 'change') {
      last = await files.requestChange(step);
      expect(last, where).toEqual(step.expected);
    } else {
      const answer = files.getFile(step.caller, step.owner, step.uri, step.cid);
      last =
        'error' in answer
          ? answer
          : {
              body: Buffer.from(answer.body).toString('base64'),
              type: answer.headers['Content-Type'],
            };
      expect(last, where).toEqual(step.expected);
    }
  }
  return last;
}

describe('vectors of files', () => {
  it.each(cases)('file: $name', async ({ bytes, cid, blob }) => {
    const content = decode(bytes);
    expect(await fileCid(content)).toBe(cid);
    expect(findFileRefs({ file: blob })).toEqual([
      { cid, mimeType: blob.mimeType, size: content.length },
    ]);
    const output = { blob, expiresAt: '2026-12-27T10:00:00Z' };
    expect(uploadFile.$output.schema.safeParse(jsonToLex(output)).success).toBe(true);
  });

  it.each(auth.cases)('token: $name', async ({ token, didDocument, audience, ...rest }) => {
    const result = await checkServiceToken({
      token,
      didDocument,
      audience,
      issuer: rest.caller,
      method: rest.method,
      maxLength: 8000,
      now: new Date(rest.now),
      remember: (iss, jti) => !rest.usedIds.some((used) => used.iss === iss && used.jti === jti),
    });
    // Dates as the vectors write them.
    expect(JSON.parse(JSON.stringify(result))).toEqual(rest.expected);
  });

  it('has tokens of both methods', () => {
    expect([...new Set(auth.cases.map((c) => c.method))]).toEqual([getFile.$lxm, uploadFile.$lxm]);
  });

  it.each(state.cases)('state: $name', async (scenario) => {
    await run(scenario);
  });

  it.each(errors.cases)('error: $name', async (scenario) => {
    expect(await run(scenario)).toEqual({ error: scenario.error });
  });

  it('has an error scenario for every cell of the table', () => {
    const cells = errors.cases.map((c) => `${c.method} ${c.error}`);
    const table = {
      getFile: ['ItemNotFound', 'FileNotFound', 'AccountUnavailable'],
      uploadFile: [
        'ChangeNotAllowed',
        'FileTooLarge',
        'UploadLimitReached',
        'InvalidFile',
        'AccountUnavailable',
      ],
      requestChange: ['ItemNotFound', 'FileNotFound', 'ChangeNotAllowed', 'AccountUnavailable'],
    };
    for (const [method, names] of Object.entries(table)) {
      for (const name of names) expect(cells).toContain(`${method} ${name}`);
    }
  });
});
