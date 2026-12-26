// A layer server's files in memory, built on the package's functions: holds,
// private items, waiting suggestions, grants, removal and time. It stands for
// what a server stores; a change request carries the whole record after it.
import {
  allowsUpload,
  checkNewFiles,
  checkUploadSize,
  fileCid,
  fileResponseHeaders,
  findFileRefs,
  fitsUploadLimit,
  holdExpiry,
  newFileRefs,
  normalizeFileType,
  FILE_LIMITS,
  type FileRef,
} from '../src/files.js';
import { isEntityUri } from '../src/entity-uri.js';
import { grantTerms } from '../src/layer-records.js';
import { recordCid } from '../src/record-cid.js';

export interface Limits {
  maxSize: number;
  heldFiles: number;
  heldBytes: number;
}

export type Failure = { error: string };

interface Grant {
  id: string;
  owner: string;
  audience: string;
  record: { collections?: string[]; items?: string[] };
  /** Imported and not yet confirmed by the owner. */
  waiting: boolean;
}

interface Hold extends FileRef {
  caller: string;
  owner: string;
  expiresAt: Date;
}

export type Operation = 'create' | 'update' | 'delete';

export interface Change {
  caller: string;
  owner: string;
  requestId: string;
  operation: Operation;
  uri: string;
  record?: unknown;
}

interface Suggestion extends Change {
  files: FileRef[];
  baseCid: string | undefined;
}

export type Status = 'accepted' | 'pending' | 'rejected' | 'stale';

const ownerOf = (uri: string) => uri.split('/')[2] as string;
const typeOf = (uri: string) => uri.split('/')[3] as string;

export class Files {
  now: Date;
  /** `moving`: a confirmed move stops changes. */
  account: 'active' | 'moving' | 'unavailable' = 'active';
  private readonly limits: Limits;
  private grants: Grant[] = [];
  private holds: Hold[] = [];
  private readonly items = new Map<string, unknown>();
  private readonly suggestions = new Map<string, Suggestion>();
  private readonly outcomes = new Map<string, Status>();
  private readonly bytes = new Map<string, Uint8Array>();

  constructor(now: Date, limits: Partial<Limits> = {}) {
    this.now = now;
    this.limits = {
      maxSize: FILE_LIMITS.defaultMaxSize,
      heldFiles: FILE_LIMITS.heldFiles,
      heldBytes: FILE_LIMITS.heldBytes,
      ...limits,
    };
  }

  get maxSize(): number {
    return this.limits.maxSize;
  }

  wait(seconds: number): void {
    this.now = new Date(this.now.getTime() + seconds * 1000);
    this.clean();
  }

  stored(cid: string): boolean {
    return this.bytes.has(cid);
  }

  // The owner's own actions.

  grant(grant: Grant): void {
    this.grants = [...this.grants.filter((other) => other.id !== grant.id), grant];
  }

  revoke(id: string): void {
    this.grants = this.grants.filter((grant) => grant.id !== id);
    this.clean();
  }

  async putItem(uri: string, record: unknown, files: readonly Uint8Array[] = []): Promise<void> {
    for (const file of files) this.bytes.set(await fileCid(file), file);
    this.items.set(uri, record);
    this.clean();
  }

  deleteItem(uri: string): void {
    this.items.delete(uri);
    for (const [key, suggestion] of this.suggestions) {
      if (suggestion.operation !== 'create' && suggestion.uri === uri) {
        this.suggestions.delete(key);
        this.outcomes.set(key, 'stale');
      }
    }
    this.clean();
  }

  async decide(requestId: string, accept: boolean): Promise<Status> {
    const suggestion = this.suggestions.get(requestId);
    if (!suggestion) return this.outcomes.get(requestId) ?? 'stale';
    let status: Status = 'rejected';
    if (accept) {
      if (suggestion.baseCid !== (await this.versionOf(suggestion.uri))) status = 'stale';
      else if (!this.check(suggestion, suggestion.files)) status = 'accepted';
    }
    this.suggestions.delete(requestId);
    this.outcomes.set(requestId, status);
    if (status === 'accepted') this.save(suggestion);
    this.clean();
    return status;
  }

  // The methods, in the order of their checks, after authentication.

  getFile(
    caller: string,
    owner: string,
    uri: string,
    cid: string,
  ): Failure | { body: Uint8Array; headers: ReturnType<typeof fileResponseHeaders> } {
    this.clean();
    if (!isEntityUri(uri)) return { error: 'InvalidRequest' };
    if (this.unavailable(caller, owner, false)) return { error: 'AccountUnavailable' };
    if (ownerOf(uri) !== owner || !this.items.has(uri) || !this.canRead(caller, uri)) {
      return { error: 'ItemNotFound' };
    }
    const ref = findFileRefs(this.items.get(uri)).find((file) => file.cid === cid);
    const body = this.bytes.get(cid);
    if (!ref || !body) return { error: 'FileNotFound' };
    return { body, headers: fileResponseHeaders(ref) };
  }

  async uploadFile(input: {
    caller: string;
    owner: string;
    contentType: string | undefined;
    body: Uint8Array;
    declared?: number | undefined;
  }): Promise<Failure | { blob: object; expiresAt: string }> {
    const { caller, owner, body, declared } = input;
    this.clean();
    const mimeType = normalizeFileType(input.contentType);
    if (mimeType === undefined) return { error: 'InvalidRequest' };
    if (this.unavailable(caller, owner, true)) return { error: 'AccountUnavailable' };
    if (!this.mayUpload(caller, owner)) return { error: 'ChangeNotAllowed' };
    const size = body.length;
    const checked = checkUploadSize({ received: size, declared, maxSize: this.limits.maxSize });
    if (checked !== 'valid') return { error: checked };
    const cid = await fileCid(body);
    if (!fitsUploadLimit(this.counted(caller, owner), { cid, size }, this.limits)) {
      return { error: 'UploadLimitReached' };
    }
    const current = this.holds.find(
      (hold) => hold.caller === caller && hold.owner === owner && hold.cid === cid,
    );
    const expiresAt = holdExpiry(this.now, current?.expiresAt);
    this.holds = this.holds.filter((hold) => hold !== current);
    this.holds.push({ caller, owner, cid, mimeType, size, expiresAt });
    this.bytes.set(cid, Uint8Array.from(body));
    return {
      blob: { $type: 'blob', ref: { $link: cid }, mimeType, size },
      expiresAt: expiresAt.toISOString(),
    };
  }

  async requestChange(change: Change): Promise<Failure | { status: 'accepted' | 'pending' }> {
    this.clean();
    const { caller, owner, uri, requestId } = change;
    if (this.unavailable(caller, owner, true)) return { error: 'AccountUnavailable' };
    const error = this.check(change, []);
    if (error) return { error };
    if (this.allows(change) === 'write') {
      this.save(change);
      this.clean();
      return { status: 'accepted' };
    }
    const files = newFileRefs(this.items.get(uri), change.record);
    const baseCid = await this.versionOf(uri);
    this.suggestions.set(requestId, { ...change, files, baseCid });
    this.dropHolds(change, files);
    this.clean();
    return { status: 'pending' };
  }

  private versionOf(uri: string): Promise<string> | undefined {
    return this.items.has(uri) ? recordCid(this.items.get(uri)) : undefined;
  }

  private termsOf(caller: string, owner: string, uri?: string) {
    return this.grants
      .filter((grant) => grant.audience === caller && grant.owner === owner && !grant.waiting)
      .filter(
        ({ record }) =>
          uri === undefined ||
          record.items?.includes(uri) ||
          record.collections?.includes(typeOf(uri)),
      )
      .map((grant) => grantTerms(grant.record, owner, this.now));
  }

  private unavailable(caller: string, owner: string, changes: boolean): boolean {
    if (this.account === 'unavailable' || (changes && this.account === 'moving')) return true;
    return this.grants.some(
      (grant) => grant.audience === caller && grant.owner === owner && grant.waiting,
    );
  }

  private canRead(caller: string, uri: string): boolean {
    return this.termsOf(caller, ownerOf(uri), uri).some((terms) => terms.access !== 'none');
  }

  private mayUpload(caller: string, owner: string): boolean {
    return this.termsOf(caller, owner).some(allowsUpload);
  }

  /** How one single grant allows the change, if one does. */
  private allows({ caller, owner, uri, operation }: Change): 'write' | 'suggest' | undefined {
    const levels = this.termsOf(caller, owner, uri)
      .filter((terms) => terms.operations.includes(operation))
      .map((terms) => terms.access);
    return levels.includes('write') ? 'write' : levels.includes('suggest') ? 'suggest' : undefined;
  }

  /** The files that the caller holds, and those of the items that it can read. */
  private usable(caller: string, owner: string): FileRef[] {
    return [
      ...this.holds.filter((hold) => hold.caller === caller && hold.owner === owner),
      ...[...this.items]
        .filter(([uri]) => isEntityUri(uri) && ownerOf(uri) === owner)
        .filter(([uri]) => this.canRead(caller, uri))
        .flatMap(([, record]) => findFileRefs(record)),
    ];
  }

  /** The grant and the files of a change; `kept` are those of its suggestion. */
  private check(change: Change, kept: readonly FileRef[]): string | undefined {
    const { caller, owner, uri, record } = change;
    const current = this.items.get(uri);
    const exists =
      change.operation === 'create' || (current !== undefined && ownerOf(uri) === owner);
    if (!this.allows(change) || !exists) {
      return exists && this.canRead(caller, uri) ? 'ChangeNotAllowed' : 'ItemNotFound';
    }
    const files = checkNewFiles({
      current,
      next: record,
      isPublic: !isEntityUri(uri),
      usable: [...this.usable(caller, owner), ...kept],
    });
    return files === 'valid' ? undefined : files;
  }

  private dropHolds({ caller, owner }: Change, files: readonly FileRef[]): void {
    this.holds = this.holds.filter(
      (hold) =>
        hold.caller !== caller ||
        hold.owner !== owner ||
        !files.some((file) => file.cid === hold.cid),
    );
  }

  private save(change: Change): void {
    const { uri, record } = change;
    this.dropHolds(change, newFileRefs(this.items.get(uri), record));
    if (change.operation === 'delete') this.items.delete(uri);
    else this.items.set(uri, record);
  }

  private counted(caller: string, owner: string): FileRef[] {
    const own = (entry: { caller: string; owner: string }) =>
      entry.caller === caller && entry.owner === owner;
    return [
      ...this.holds.filter(own),
      ...[...this.suggestions.values()].filter(own).flatMap((suggestion) => suggestion.files),
    ];
  }

  /** Ends holds that are over, and removes every file that nothing uses. */
  private clean(): void {
    this.holds = this.holds.filter(
      (hold) => this.now < hold.expiresAt && this.mayUpload(hold.caller, hold.owner),
    );
    const used = new Set(
      [
        ...this.holds,
        ...[...this.suggestions.values()].flatMap((suggestion) => suggestion.files),
        ...[...this.items]
          .filter(([uri]) => isEntityUri(uri))
          .flatMap(([, record]) => findFileRefs(record)),
      ].map((file) => file.cid),
    );
    for (const cid of this.bytes.keys()) if (!used.has(cid)) this.bytes.delete(cid);
  }
}
