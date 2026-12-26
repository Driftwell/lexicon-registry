// The schema library takes an object with equal `/` and `bytes` members for a
// link and reads it as text. The checks of mail records and notices refuse it.
import { describe, expect, it } from 'vitest';
import {
  checkMessage,
  checkMessageState,
  checkNoticeRequest,
  checkSendRecord,
} from '../src/index.js';

const link = { '/': 1, bytes: 1 };
const objects = {
  'a link-like object': link,
  'one with other members': { ...link, content: 'x'.repeat(200_000) },
  'one with a toString member': { ...link, toString: 1 },
};

const cid = 'bafyreicaw7rzjsgl76yyvmmm6kov422gzabw7foobctpqbzy64jmgptivu';
const uri = 'entity://did:plc:ana/org.example.message/3lab7x';
const now = '2026-12-23T10:05:00Z';
const ref = { uri, cid };

const inputs: [string, (value: unknown) => string, object][] = [
  [
    'checkMessage',
    checkMessage,
    {
      $type: 'org.example.message',
      to: ['did:plc:ben'],
      cc: ['did:plc:cyn'],
      subject: 'Venue',
      text: 'It is booked.',
      reply: { $type: 'org.example.message#reply', root: ref, parent: ref },
      createdAt: now,
    },
  ],
  [
    'checkSendRecord',
    checkSendRecord,
    {
      $type: 'org.example.mail.sent',
      messageCid: cid,
      messageUri: uri,
      requestId: '01JFTB3K5D',
      recipients: [{ did: 'did:plc:ben', role: 'to', requestId: '01JFTB3K5E', state: 'sent' }],
      createdAt: now,
      updatedAt: now,
    },
  ],
  [
    'checkMessageState',
    checkMessageState,
    {
      $type: 'org.example.mail.state',
      message: ref,
      read: true,
      archived: false,
      updatedAt: now,
    },
  ],
  [
    'checkNoticeRequest',
    checkNoticeRequest,
    { event: 'shared', uri, collection: 'org.example.message', noticeId: '01JFTB3K5D' },
  ],
];

/** The paths of every text in a value, also of texts in nested values. */
function textPaths(value: unknown, path: string[] = []): string[][] {
  if (typeof value === 'string') return [path];
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([name, item]) => textPaths(item, [...path, name]));
}

function replaced(value: object, path: string[], by: unknown): object {
  const copy = structuredClone(value) as Record<string, unknown>;
  let parent = copy;
  for (const name of path.slice(0, -1)) parent = parent[name] as Record<string, unknown>;
  parent[path.at(-1) as string] = by;
  return copy;
}

describe.each(inputs)('%s', (_, check, input) => {
  it('accepts the input as it is', () => {
    expect(check(input)).toBe('valid');
  });

  it.each(textPaths(input).map((path) => [path.join('.'), path] as const))(
    'refuses an object as %s',
    (_name, path) => {
      for (const [kind, object] of Object.entries(objects)) {
        expect(check(replaced(input, path, object)), kind).toBe('malformed');
      }
    },
  );
});
