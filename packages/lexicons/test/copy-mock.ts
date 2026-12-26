// A mock layer server for `getSignedCopy` and `notify`, and the calls of a
// client, in one process, built on the package's functions. Calls and answers
// pass through JSON and the generated validators.
import { P256Keypair, Secp256k1Keypair, type Keypair } from '@atproto/crypto';
import { $type as DECLARATION } from '../src/generated/org/example/layer/declaration.defs.js';
import * as getSignedCopy from '../src/generated/org/example/layer/getSignedCopy.defs.js';
import { $type as GRANT } from '../src/generated/org/example/layer/grant.defs.js';
import * as notify from '../src/generated/org/example/layer/notify.defs.js';
import { parseEntityUri } from '../src/entity-uri.js';
import { grantTerms } from '../src/layer-records.js';
import { checkNoticeRequest, checkNoticeToken, findNoticeTarget } from '../src/notify.js';
import { signCopy } from '../src/signed-copy.js';
import { ownerDocument, token, usedIds } from './move-helpers.js';

export const ALICE = 'did:plc:ana';
export const BEN = 'did:plc:ben';
export const SERVICE = 'did:web:layer.example#entity_layer';
export const MESSAGE = 'net.sample.message';
export const NOW = new Date('2026-12-25T10:00:00Z');

export const didDocument = {
  id: 'did:web:layer.example',
  service: [{ id: '#entity_layer', serviceEndpoint: 'https://layer.example' }],
};

export interface Answer {
  status: number;
  body?: unknown;
}

const failure = (error: string, status = 400): Answer => ({ status, body: { error } });

const copyOf = <Value>(value: Value): Value => JSON.parse(JSON.stringify(value)) as Value;

/** The layer server of one account. */
export class Layer {
  readonly items = new Map<string, unknown>();
  readonly grants: { audience: string; items: string[]; copy?: string }[] = [];
  available = true;
  /** The notices that it kept. */
  readonly notices: { sender: string; input: unknown }[] = [];
  private readonly seen = new Set<string>();
  private readonly used = usedIds();

  readonly owner: string;
  private readonly layerKey: Keypair;

  private constructor(owner: string, layerKey: Keypair) {
    this.owner = owner;
    this.layerKey = layerKey;
  }

  static async create(owner: string): Promise<Layer> {
    return new Layer(owner, await P256Keypair.create());
  }

  declaration() {
    return {
      $type: DECLARATION,
      service: SERVICE,
      keys: [{ key: this.layerKey.did(), validFrom: '2026-01-01T00:00:00Z' }],
      createdAt: '2026-01-01T00:00:00Z',
    };
  }

  /** As after the time for which `noticeId`s are remembered. */
  forgetNoticeIds(): void {
    this.seen.clear();
  }

  /** `caller` is the issuer of a token that was checked already. */
  async getSignedCopy(caller: string, query: Record<string, string>): Promise<Answer> {
    const params = getSignedCopy.$params.safeParse(query);
    if (!params.success) return failure('InvalidRequest');
    const { owner, uri } = params.value;
    try {
      parseEntityUri(uri);
    } catch {
      return failure('InvalidRequest');
    }
    if (owner !== this.owner || !this.available) return failure('AccountUnavailable');
    const record = this.items.get(uri);
    const modes = this.grants
      .filter((grant) => grant.audience === caller && grant.items.includes(uri))
      .map((grant) =>
        grantTerms(
          { $type: GRANT, access: 'read', createdAt: '2026-01-01T00:00:00Z', ...grant },
          this.owner,
          NOW,
        ),
      )
      .filter((terms) => terms.access !== 'none')
      .map((terms) => terms.copy);
    if (record === undefined || modes.length === 0) return failure('ItemNotFound');
    if (!modes.includes('delivered')) return failure('CopyNotAllowed');
    const signed = await signCopy(
      { owner, recipient: caller, uri, record, deliveredAt: NOW },
      this.layerKey,
    );
    return { status: 200, body: copyOf(signed) };
  }

  /** `senderDocument` stands for what the server resolves for the sender. */
  async notify(
    bearer: string,
    query: Record<string, string>,
    body: unknown,
    senderDocument: unknown,
  ): Promise<Answer> {
    const params = notify.$params.safeParse(query);
    if (!params.success || checkNoticeRequest(body) !== 'valid') return failure('InvalidRequest');
    const input = body as notify.$InputBody;
    const check = await checkNoticeToken({
      token: bearer,
      didDocument: senderDocument,
      audience: SERVICE,
      uri: input.uri,
      now: NOW,
      remember: this.used,
    });
    if (!check.valid) return failure('AuthenticationRequired', 401);
    if (params.value.owner !== this.owner || !this.available) return failure('AccountUnavailable');
    const id = JSON.stringify([check.sender, this.owner, input.noticeId]);
    if (!this.seen.has(id)) {
      this.seen.add(id);
      this.notices.push({ sender: check.sender, input });
    }
    return { status: 200 };
  }
}

/** A sender: the account key that signs the token, and its server's behaviour. */
export class Sender {
  private jti = 0;
  /** Calls that reached a server. */
  calls = 0;

  readonly did: string;
  private readonly accountKey: Keypair;

  private constructor(did: string, accountKey: Keypair) {
    this.did = did;
    this.accountKey = accountKey;
  }

  static async create(did: string): Promise<Sender> {
    return new Sender(did, await Secp256k1Keypair.create({ exportable: true }));
  }

  /** One try. `declaration` is what was just read from the recipient's PDS. */
  async send(
    recipient: Layer,
    input: unknown,
    declaration: unknown,
  ): Promise<Answer | 'no-layer' | 'invalid'> {
    const target = findNoticeTarget({ declaration, didDocument });
    if (target.result !== 'send') return target.result;
    this.jti += 1;
    const bearer = await token(this.accountKey, {
      iss: this.did,
      aud: target.audience,
      lxm: notify.$lxm,
      exp: NOW.getTime() / 1000 + 60,
      jti: `notice-${this.jti}`,
    });
    this.calls += 1;
    return recipient.notify(
      bearer,
      { owner: recipient.owner },
      copyOf(input),
      ownerDocument(this.accountKey, this.did),
    );
  }
}
