// A mock layer server for the inbox methods of one owner, and an app that calls
// them, built on the package's functions. It receives notices and fetches copies
// with the mock of `copy-mock.ts`. Calls and answers pass through JSON and the
// generated validators.
import { P256Keypair, Secp256k1Keypair, type Keypair } from '@atproto/crypto';
import { jsonToLex, type JsonValue } from '@atproto/lex';
import { createOp } from '@did-plc/lib';
import { proofOf } from '../../../scripts/vectors/signed-copy.mjs';
import { verifyCopyBundle } from '../src/copy-bundle.js';
import * as deletedMarker from '../src/generated/org/example/layer/deletedMarker.defs.js';
import * as deleteReceivedCopy from '../src/generated/org/example/layer/deleteReceivedCopy.defs.js';
import * as getReceivedCopy from '../src/generated/org/example/layer/getReceivedCopy.defs.js';
import * as getSenderRule from '../src/generated/org/example/layer/getSenderRule.defs.js';
import { $type as GRANT } from '../src/generated/org/example/layer/grant.defs.js';
import * as listNotices from '../src/generated/org/example/layer/listNotices.defs.js';
import * as listReceivedCopies from '../src/generated/org/example/layer/listReceivedCopies.defs.js';
import * as listSenders from '../src/generated/org/example/layer/listSenders.defs.js';
import * as notice from '../src/generated/org/example/layer/notice.defs.js';
import * as receivedCopy from '../src/generated/org/example/layer/receivedCopy.defs.js';
import * as senderDecision from '../src/generated/org/example/layer/senderDecision.defs.js';
import * as senderRule from '../src/generated/org/example/layer/senderRule.defs.js';
import * as setSender from '../src/generated/org/example/layer/setSender.defs.js';
import * as setSenderRule from '../src/generated/org/example/layer/setSenderRule.defs.js';
import { parseEntityUri } from '../src/entity-uri.js';
import {
  INBOX_METHODS,
  inboxTypes,
  isDeletedMarker,
  isInboxNotice,
  isListedRequest,
  isReceivedCopyUri,
  placeNotice,
} from '../src/inbox.js';
import { decodeToken } from '../src/jwt.js';
import { acceptsChangesDuringMove, type StoredMove } from '../src/move.js';
import { recordCid } from '../src/record-cid.js';
import { checkServiceToken } from '../src/service-token.js';
import { BEN, Layer, NOW, Sender, SERVICE, type Answer } from './copy-mock.js';
import { ownerDocument, token, usedIds } from './move-helpers.js';

export { BEN, NOW };

export const failure = (error: string, status = 400): Answer => ({ status, body: { error } });
export const forbidden = failure('Forbidden', 403);

const copyOf = <Value>(value: Value): Value => JSON.parse(JSON.stringify(value)) as Value;
const lex = (value: unknown) => jsonToLex(value as JsonValue, { strict: true });

interface Schema {
  safeParse(value: unknown): { success: boolean };
}

const METHODS = [
  listNotices,
  listReceivedCopies,
  getReceivedCopy,
  listSenders,
  getSenderRule,
  setSender,
  setSenderRule,
  deleteReceivedCopy,
];

/** The name of a method without the namespace. */
type MethodName =
  | 'listNotices'
  | 'listReceivedCopies'
  | 'getReceivedCopy'
  | 'listSenders'
  | 'getSenderRule'
  | 'setSender'
  | 'setSenderRule'
  | 'deleteReceivedCopy';

type Params = Record<string, unknown>;

/** A sender with its own layer, and what a bundle needs to prove its copies. */
export class Peer {
  /** Calls of `getSignedCopy` that reached its layer. */
  fetches = 0;

  readonly did: string;
  readonly layer: Layer;
  readonly sender: Sender;
  private readonly proof: string;
  private readonly identity: unknown;

  private constructor(did: string, layer: Layer, sender: Sender, proof: string, identity: unknown) {
    this.did = did;
    this.layer = layer;
    this.sender = sender;
    this.proof = proof;
    this.identity = identity;
  }

  static async create(): Promise<Peer> {
    const account = await Secp256k1Keypair.create({ exportable: true });
    const rotation = await Secp256k1Keypair.create({ exportable: true });
    const { op, did } = await createOp({
      signingKey: account.did(),
      handle: 'ana.example',
      pds: 'https://pds.example',
      rotationKeys: [rotation.did()],
      signer: rotation,
    });
    const layer = await Layer.create(did);
    const proof = await proofOf(did, account, lex(copyOf(layer.declaration())));
    return new Peer(
      did,
      layer,
      await Sender.create(did),
      proof.toString('base64').replace(/=+$/, ''),
      { fetchedAt: NOW.toISOString(), operations: [op] },
    );
  }

  /** Writes an item and grants the recipient delivered copies of it. */
  write(type: string, key: string, text: string, recipient = BEN): string {
    const uri = `entity://${this.did}/${type}/${key}`;
    this.layer.items.set(uri, { $type: type, to: [recipient], text });
    if (!this.layer.grants.some((grant) => grant.items.includes(uri))) {
      this.layer.grants.push({ audience: recipient, items: [uri], copy: 'delivered' });
    }
    return uri;
  }

  /** The bundle of a copy that was just fetched. */
  bundle(copy: unknown, receivedAt: string) {
    return {
      copy,
      receivedAt,
      declaration: {
        record: copyOf(this.layer.declaration()),
        proof: { $bytes: this.proof },
        fetchedAt: receivedAt,
      },
      identity: this.identity,
    };
  }
}

/** An app with its own identity. */
export class App {
  private jti = 0;

  readonly did: string;
  private readonly keypair: Keypair;

  private constructor(did: string, keypair: Keypair) {
    this.did = did;
    this.keypair = keypair;
  }

  static async create(did: string): Promise<App> {
    return new App(did, await P256Keypair.create({ exportable: true }));
  }

  document() {
    return ownerDocument(this.keypair, this.did);
  }

  async call(
    inbox: Inbox,
    name: MethodName,
    input: Params = {},
    options: { token?: false } = {},
  ): Promise<Answer> {
    const module = METHODS.find((method) => method.$lxm.endsWith(`.${name}`));
    if (!module) throw new Error(`no method ${name}`);
    this.jti += 1;
    const bearer =
      options.token === false
        ? undefined
        : await token(this.keypair, {
            iss: this.did,
            aud: SERVICE,
            lxm: module.$lxm,
            jti: `${this.did}-${this.jti}`,
          });
    const query = module.main.type === 'query';
    return inbox.handle(
      bearer,
      module.$lxm,
      { owner: inbox.owner, ...(query ? input : {}) },
      query ? undefined : copyOf(input),
    );
  }
}

/** The inbox of one account. */
export class Inbox {
  /** Its private records by address. */
  readonly records = new Map<string, Record<string, unknown>>();
  private readonly apps = new Map<string, unknown>();
  private readonly permissions = new Map<string, Set<string>>();
  private readonly grants = new Map<string, unknown[]>();
  /** Callers whose imported access waits for the owner. */
  readonly waiting = new Set<string>();
  /** Stands for `vouch.getPaths` with the owner as viewer. */
  readonly vouched = new Set<string>();
  moves: StoredMove[] = [];
  private readonly peers = new Map<string, Peer>();
  private readonly used = usedIds();
  private keys = 0;
  private seconds = 0;

  readonly owner: string;
  /** Receives the notices. */
  readonly layer: Layer;

  private constructor(owner: string, layer: Layer) {
    this.owner = owner;
    this.layer = layer;
  }

  static async create(owner = BEN): Promise<Inbox> {
    return new Inbox(owner, await Layer.create(owner));
  }

  /** The owner approves an app on `/connect`. */
  approve(app: App, permissions: string[], types: string[] = []): void {
    this.apps.set(app.did, app.document());
    this.permissions.set(app.did, new Set(permissions));
    this.grants.set(
      app.did,
      types.map((type) => ({
        $type: GRANT,
        audience: app.did,
        collections: [type],
        access: 'read',
        createdAt: '2026-12-01T00:00:00Z',
      })),
    );
  }

  /** Every record of a type, with its address. */
  all<Value>(type: string): [string, Value][] {
    return [...this.records]
      .filter(([, record]) => record['$type'] === type)
      .map(([uri, record]) => [uri, record as Value]);
  }

  /** The owner sends or shares an item with an account. */
  async share(did: string): Promise<void> {
    if (this.decisionOf(did)) return;
    this.decide(did, 'accepted');
    await this.accept(did);
  }

  /** One try of a sender's notice. */
  async receive(peer: Peer, input: notice.Main | Params): Promise<Answer> {
    this.peers.set(peer.did, peer);
    const before = this.layer.notices.length;
    const answer = await peer.sender.send(this.layer, input, this.layer.declaration());
    if (typeof answer === 'string') throw new Error(answer);
    if (this.layer.notices.length > before) await this.place(peer.did, input as Params);
    return answer;
  }

  /** What a `listShared` check of a sender's layer brings. */
  async checkShared(peer: Peer): Promise<void> {
    for (const [uri, record] of peer.layer.items) {
      await this.fetch(peer.did, uri, await recordCid(record));
    }
  }

  async handle(
    bearer: string | undefined,
    lxm: string,
    query: Params,
    body: unknown,
  ): Promise<Answer> {
    const module = METHODS.find((method) => method.$lxm === lxm);
    if (!module) throw new Error(`no method ${lxm}`);
    const params = module.$params.safeParse(query);
    const input = '$input' in module ? (module.$input.schema as Schema) : undefined;
    if (!params.success || (input && !input.safeParse(body).success)) {
      return failure('InvalidRequest');
    }
    const args = { ...(params.value as Params), ...(body as Params | undefined) };
    if (!this.hasForm(args)) return failure('InvalidRequest');
    const caller = await this.authenticate(bearer, lxm);
    if (caller === undefined) return forbidden;
    if (args['owner'] !== this.owner || this.waiting.has(caller)) {
      return failure('AccountUnavailable');
    }
    if (!this.permissions.get(caller)?.has(INBOX_METHODS[lxm] as string)) return forbidden;
    if (input && !acceptsChangesDuringMove(this.moves)) return failure('AccountUnavailable');
    const answer = await this.run(lxm.split('.').at(-1) as MethodName, caller, args);
    if (answer.status === 200) {
      const output = module.$output.schema as Schema;
      if (!output.safeParse(lex(answer.body)).success) throw new Error(`${lxm}: bad output`);
    }
    return answer;
  }

  /** The rules of the input that the schemas cannot say. */
  private hasForm(args: Params): boolean {
    const { owner, folder, decision, uri } = args;
    return (
      (folder === undefined || folder === 'inbox' || folder === 'requests') &&
      (decision === undefined ||
        ['accepted', 'declined', 'blocked'].includes(decision as string)) &&
      (uri === undefined || isReceivedCopyUri(uri as string, owner as string))
    );
  }

  private async authenticate(bearer: string | undefined, lxm: string): Promise<string | undefined> {
    const issuer = bearer === undefined ? undefined : decodeToken(bearer)?.claims['iss'];
    if (bearer === undefined || typeof issuer !== 'string') return undefined;
    const check = await checkServiceToken({
      token: bearer,
      didDocument: this.apps.get(issuer),
      audience: SERVICE,
      issuer,
      method: lxm,
      maxLength: 8000,
      now: NOW,
      remember: this.used,
    });
    return check.valid ? issuer : undefined;
  }

  private async run(name: MethodName, caller: string, args: Params): Promise<Answer> {
    const types = inboxTypes(this.grants.get(caller) ?? [], this.owner, NOW);
    const ok = (body: unknown): Answer => ({ status: 200, body: copyOf(body) });
    const wanted = (type: string) => types.includes(type) && (args['collection'] ?? type) === type;
    const uri = args['uri'] as string;

    switch (name) {
      case 'listNotices': {
        const folder = args['folder'] ?? 'inbox';
        const notices = this.all<notice.Main>(notice.$type)
          .map(([, record]) => record)
          .filter(
            (record) =>
              record.folder === folder &&
              wanted(record.collection) &&
              (folder !== 'requests' ||
                isListedRequest(record.receivedAt, this.decisionOf(record.sender))),
          )
          .map((record) => ({
            sender: record.sender,
            event: record.event,
            uri: record.uri,
            collection: record.collection,
            noticeId: record.noticeId,
            receivedAt: record.receivedAt,
            folder: record.folder,
          }));
        return ok(page('notices', notices, (entry) => entry.receivedAt, args));
      }
      case 'listReceivedCopies': {
        const copies = this.copies()
          .filter(({ collection }) => wanted(collection))
          .map(({ address, sender, itemUri, collection, cid, receivedAt }) => ({
            uri: address,
            sender,
            itemUri,
            collection,
            cid,
            receivedAt,
          }));
        return ok(page('copies', copies, (entry) => entry.receivedAt, args));
      }
      case 'getReceivedCopy': {
        const found = this.copies().find(({ address }) => address === uri);
        return found && types.includes(found.collection)
          ? ok({ uri, bundle: found.bundle })
          : failure('CopyNotFound');
      }
      case 'listSenders': {
        const senders = this.all<senderDecision.Main>(senderDecision.$type).map(
          ([, { did, decision, decidedAt }]) => ({ did, decision, decidedAt }),
        );
        return ok(page('senders', senders, (entry) => entry.decidedAt, args));
      }
      case 'getSenderRule':
        return ok({ enabled: this.ruleOn() });
      case 'setSender': {
        const did = args['did'] as string;
        const decided = this.decide(did, args['decision'] as string);
        if (decided.decision === 'accepted') await this.accept(did);
        return ok({ did, decision: decided.decision, decidedAt: decided.decidedAt });
      }
      case 'setSenderRule': {
        const enabled = args['enabled'] as boolean;
        this.records.set(`entity://${this.owner}/${senderRule.$type}/self`, {
          $type: senderRule.$type,
          enabled,
          updatedAt: this.tick(),
        });
        return ok({ enabled });
      }
      case 'deleteReceivedCopy': {
        const found = this.copies().find(({ address }) => address === uri);
        if (!found) return ok({ uri });
        if (!types.includes(found.collection)) return forbidden;
        const marker = {
          $type: deletedMarker.$type,
          uri: found.itemUri,
          cid: found.cid,
          deletedAt: this.tick(),
        };
        if (!isDeletedMarker(marker)) throw new Error('not a marker');
        this.add(deletedMarker.$type, marker);
        this.records.delete(uri);
        return ok({ uri });
      }
    }
  }

  private copies() {
    return this.all<{ bundle: ReturnType<Peer['bundle']> }>(receivedCopy.$type).map(
      ([address, { bundle }]) => {
        const { owner, uri, cid } = bundle.copy as { owner: string; uri: string; cid: string };
        return {
          address,
          bundle,
          sender: owner,
          itemUri: uri,
          collection: parseEntityUri(uri).type,
          cid,
          receivedAt: bundle.receivedAt,
        };
      },
    );
  }

  private tick(): string {
    this.seconds += 1;
    return new Date(NOW.getTime() + this.seconds * 1000).toISOString();
  }

  private add(type: string, record: object): void {
    this.keys += 1;
    this.records.set(`entity://${this.owner}/${type}/k${this.keys}`, {
      ...record,
      $type: type,
    });
  }

  private decisionOf(did: string): senderDecision.Main | undefined {
    return this.all<senderDecision.Main>(senderDecision.$type)
      .map(([, record]) => record)
      .find((record) => record.did === did);
  }

  private ruleOn(): boolean {
    return this.all<senderRule.Main>(senderRule.$type).some(([, record]) => record.enabled);
  }

  private decide(did: string, decision: string) {
    for (const [uri, record] of this.all<senderDecision.Main>(senderDecision.$type)) {
      if (record.did === did) this.records.delete(uri);
    }
    const record = { did, decision, decidedAt: this.tick() };
    this.add(senderDecision.$type, record);
    return record;
  }

  private async place(sender: string, input: Params): Promise<void> {
    const { event, uri, collection, noticeId } = input as Record<string, string>;
    const stored = this.all<notice.Main>(notice.$type);
    if (stored.some(([, old]) => old.sender === sender && old.noticeId === noticeId)) return;
    const decision = this.decisionOf(sender)?.decision;
    const folder = placeNotice({
      ...(decision === undefined ? {} : { decision }),
      ruleOn: this.ruleOn(),
      vouched: this.vouched.has(sender),
    });
    if (folder === 'drop') return;
    const record = {
      $type: notice.$type,
      sender,
      event,
      uri,
      collection,
      noticeId,
      receivedAt: this.tick(),
      folder,
    };
    if (!isInboxNotice(record)) throw new Error('not a notice');
    this.add(notice.$type, record);
    if (folder === 'inbox' && (event === 'shared' || event === 'updated')) {
      await this.fetch(sender, uri as string);
    }
  }

  private async accept(sender: string): Promise<void> {
    for (const [, record] of this.all<notice.Main>(notice.$type)) {
      if (record.sender !== sender || record.folder !== 'requests') continue;
      record.folder = 'inbox';
      if (record.event === 'shared' || record.event === 'updated') {
        await this.fetch(sender, record.uri);
      }
    }
  }

  private has(uri: string, cid: string): boolean {
    return (
      this.copies().some((copy) => copy.itemUri === uri && copy.cid === cid) ||
      this.all<deletedMarker.Main>(deletedMarker.$type).some(
        ([, marker]) => marker.uri === uri && marker.cid === cid,
      )
    );
  }

  /** Gets the current version of an item and stores it, if it is new. */
  private async fetch(sender: string, uri: string, knownCid?: string): Promise<void> {
    const peer = this.peers.get(sender);
    if (!peer || (knownCid !== undefined && this.has(uri, knownCid))) return;
    peer.fetches += 1;
    const answer = await peer.layer.getSignedCopy(this.owner, { owner: sender, uri });
    if (answer.status !== 200) return;
    const copy = answer.body as { owner: string; recipient: string; uri: string; cid: string };
    if (copy.owner !== sender || copy.recipient !== this.owner || copy.uri !== uri) return;
    const bundle = peer.bundle(copy, this.tick());
    if ((await verifyCopyBundle(bundle)).status === 'invalid') return;
    if (!this.has(uri, copy.cid)) this.add(receivedCopy.$type, { bundle });
  }
}

/** One page of a list, newest first. The cursor of the mock is a position. */
function page<Entry>(name: string, entries: Entry[], time: (entry: Entry) => string, args: Params) {
  const sorted = [...entries].sort((a, b) => time(b).localeCompare(time(a)));
  const start = Number(args['cursor'] ?? 0);
  const end = start + ((args['limit'] as number | undefined) ?? 50);
  return {
    [name]: sorted.slice(start, end),
    ...(end < sorted.length ? { cursor: String(end) } : {}),
  };
}
