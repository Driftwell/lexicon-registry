import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  acceptsChangesDuringMove,
  answerMove,
  cancelMove,
  checkMoveRequest,
  checkMoveToken,
  readMoveAnswer,
  type MoveRequest,
  type StoredMove,
} from '../src/move.js';

const read = (name: string): unknown =>
  JSON.parse(readFileSync(join(import.meta.dirname, '../vectors/move', name), 'utf8'));

interface Answer {
  body: unknown;
  expected: unknown;
}

const requests = read('requests.json') as {
  inputs: { name: string; input: unknown; expected: string }[];
  outputs: (Answer & { name: string })[];
  errors: (Answer & { status: number })[];
};

interface TokenCase {
  name: string;
  token: string;
  didDocument: unknown;
  audience: string;
  owner: string;
  now: string;
  usedIds: { iss: string; jti: string }[];
  expected: unknown;
}

const auth = read('auth.json') as { cases: TokenCase[] };

type Step =
  | {
      do: 'ask';
      now: string;
      request: MoveRequest;
      declaration: { record: unknown; cid: string };
      expected: unknown;
    }
  | { do: 'cancel'; now: string; expected: string }
  | { do: 'cancel-written' }
  | { do: 'edit' }
  | { do: 'change'; expected: boolean };

const state = read('state.json') as {
  service: string;
  move: StoredMove;
  cases: { name: string; steps: Step[] }[];
};

describe('vectors of the planned move', () => {
  it.each(requests.inputs)('input: $name', ({ input, expected }) => {
    expect(checkMoveRequest(input)).toBe(expected);
  });

  it.each(requests.outputs)('output: $name', ({ body, expected }) => {
    expect(readMoveAnswer(body)).toEqual(expected);
  });

  it.each(requests.errors)('error: $status', ({ body, expected }) => {
    expect(readMoveAnswer(body)).toEqual(expected);
  });

  it.each(auth.cases)('token: $name', async ({ token, didDocument, audience, ...rest }) => {
    const result = await checkMoveToken({
      token,
      didDocument,
      audience,
      owner: rest.owner,
      now: new Date(rest.now),
      remember: (iss, jti) => !rest.usedIds.some((used) => used.iss === iss && used.jti === jti),
    });
    // Dates as the vectors write them.
    expect(JSON.parse(JSON.stringify(result))).toEqual(rest.expected);
  });

  it.each(state.cases)('state: $name', ({ steps }) => {
    const move: StoredMove = { ...state.move };
    for (const step of steps) {
      if (step.do === 'ask') {
        const { answer, hold } = answerMove({
          request: step.request,
          moves: [move],
          declaration: step.declaration,
          service: state.service,
          now: new Date(step.now),
        });
        if (hold) move.hold = hold;
        expect(answer).toEqual(step.expected);
      } else if (step.do === 'cancel') {
        const result = cancelMove(move, new Date(step.now));
        if (result === 'cancel') move.state = 'cancelled';
        if (result === 'write') move.state = 'cancelling';
        expect(result).toBe(step.expected);
      } else if (step.do === 'cancel-written') {
        move.state = 'cancelled';
      } else if (step.do === 'edit') {
        move.changed = true;
      } else {
        expect(acceptsChangesDuringMove([move])).toBe(step.expected);
      }
    }
  });
});
