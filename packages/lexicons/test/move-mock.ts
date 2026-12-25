// An old layer server, a new one and the owner's PDS in one process, built on
// the package's functions. What a server stored is in `disk`; a crash loses
// everything else, and the next call continues from the disk.
import {
  acceptsChangesDuringMove,
  answerMove,
  cancelMove,
  findMoveSource,
  readMoveAnswer,
  renewDeclaration,
  takeOverDeclaration,
  type MoveHold,
  type StoredMove,
} from '../src/move.js';
import { readDeclaration } from '../src/layer-records.js';
import { recordCid } from '../src/record-cid.js';
import { at, CID, declaration, MOVE_ID, NEW, NOW, OLD, oldDocument } from './move-helpers.js';

type Side = 'old' | 'new';

export class Crash extends Error {
  readonly side: Side;
  constructor(side: Side) {
    super(`the ${side} server crashed`);
    this.side = side;
  }
}

class Timeout extends Error {}

/** What the next write of the declaration does besides being sent. */
export type WriteFault = 'lost-answer' | 'delayed';

export interface Faults {
  /** The old server accepts changes although it has confirmed a move. */
  noFreeze?: boolean;
  /** The old server cancels a confirmed move without writing the declaration. */
  noCancelWrite?: boolean;
}

interface NewDisk {
  imported: boolean;
  /** The positive answer of this import. Dropped before a recovery. */
  hold?: { heldUntil: string; declarationCid: string } | undefined;
  /** Set before the first write that relies on `hold`. */
  writing: boolean;
  /** The declaration is known to name this server: it accepts changes. */
  active: boolean;
  /** The grants that are on. */
  access: string[];
}

export class World {
  now = NOW;
  readonly pds: {
    record: unknown;
    cid: string | null;
    down: boolean;
    fault: WriteFault | undefined;
    late: (() => Promise<void>)[];
  } = { record: undefined, cid: null, down: false, fault: undefined, late: [] };

  readonly old: {
    moves: StoredMove[];
    /** Every new server that got a positive answer. */
    confirmed: string[];
    /** The declaration named one of them: the move has happened. */
    finished: boolean;
    deleted: boolean;
  };

  readonly new: NewDisk = { imported: false, writing: false, active: false, access: [] };

  /** The manifest of the export: two grants, one of them marked as waiting. */
  readonly manifest = { moveId: MOVE_ID, cid: CID, grants: ['ben', 'cleo'], waiting: ['cleo'] };

  /** Calls that the new server made to the old one. */
  calls = 0;
  /** Stored steps and messages so far, of both servers. */
  steps = 0;
  crashAt: number | undefined;
  private readonly faults: Faults;

  private constructor(faults: Faults) {
    this.faults = faults;
    this.old = {
      moves: [{ moveId: MOVE_ID, manifestCid: CID, state: 'open', changed: false }],
      confirmed: [],
      finished: false,
      deleted: false,
    };
  }

  static async create(options: { faults?: Faults; record?: unknown } = {}): Promise<World> {
    const world = new World(options.faults ?? {});
    await world.store('record' in options ? options.record : declaration());
    return world;
  }

  private async store(record: unknown): Promise<void> {
    this.pds.record = record;
    this.pds.cid = await recordCid(record);
  }

  wait(seconds: number): void {
    this.now = at((this.now.getTime() - NOW.getTime()) / 1000 + seconds);
  }

  oldAccepts(): boolean {
    if (this.old.deleted) return false;
    if (this.faults.noFreeze) return !this.old.finished;
    return !this.old.finished && acceptsChangesDuringMove(this.old.moves);
  }

  /** The two rules that hold after every step. */
  check(): void {
    const cancelled = this.old.moves.every((move) => move.state === 'cancelled');
    if (cancelled && this.new.access.length > 0) {
      throw new Error(`a cancelled move turned access on, step ${this.steps}`);
    }
    if (this.oldAccepts() && this.new.active) {
      throw new Error(`both servers accept changes after step ${this.steps}`);
    }
  }

  private step(side: Side): void {
    this.check();
    this.steps += 1;
    if (this.steps === this.crashAt) throw new Crash(side);
  }

  private read(): { record: unknown; cid: string | null } {
    if (this.pds.down) throw new Timeout('the PDS is down');
    return { record: this.pds.record, cid: this.pds.cid };
  }

  /** A write with `swapRecord`; `null` means that there must be no record yet. */
  private async write(record: unknown, swapRecord: string | null): Promise<boolean> {
    if (this.pds.down) throw new Timeout('the PDS is down');
    const apply = async () => {
      if (this.pds.cid !== swapRecord) return false;
      await this.store(record);
      return true;
    };
    const { fault } = this.pds;
    this.pds.fault = undefined;
    if (fault === 'delayed') {
      this.pds.late.push(async () => {
        await apply();
        this.check();
      });
      throw new Timeout('no answer yet');
    }
    const written = await apply();
    if (fault === 'lost-answer') throw new Timeout('the answer was lost');
    return written;
  }

  /** The writes that were delayed arrive now. */
  async deliver(): Promise<void> {
    for (const write of this.pds.late.splice(0)) await write();
  }

  // The old server.

  private confirm(newService: string): unknown {
    this.calls += 1;
    if (this.old.deleted) return { open: false };
    let current;
    try {
      current = this.read();
    } catch {
      return { error: 'AccountUnavailable' };
    }
    const { answer, hold } = answerMove({
      request: { moveId: MOVE_ID, manifestCid: this.manifest.cid as never, newService },
      moves: this.old.moves,
      declaration: current.cid === null ? undefined : { record: current.record, cid: current.cid },
      service: OLD,
      now: this.now,
    });
    if (hold) this.remember(hold);
    this.step('old');
    return answer;
  }

  private remember(hold: MoveHold): void {
    const [move] = this.old.moves;
    if (move) move.hold = hold;
    this.old.confirmed.push(hold.newService);
  }

  /** The owner cancels the move, or tries again. */
  async cancel(): Promise<'refused' | 'cancelled' | 'unsettled' | 'moved'> {
    const [move] = this.old.moves;
    if (!move) throw new Error('no move');
    if (this.old.finished) return 'moved';
    if (move.state === 'cancelled') return 'cancelled';
    const action = cancelMove(move, this.now);
    if (action === 'refused') return 'refused';
    if (action === 'cancel' || this.faults.noCancelWrite) {
      move.state = 'cancelled';
      this.step('old');
      return 'cancelled';
    }
    move.state = 'cancelling';
    this.step('old');
    return this.settle();
  }

  /** Writes the cancel, or finds that the move has happened. */
  private async settle(): Promise<'cancelled' | 'unsettled' | 'moved'> {
    const [move] = this.old.moves;
    if (!move) throw new Error('no move');
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        if (this.observe()) return 'moved';
        const { record, cid } = this.read();
        this.step('old');
        const reading = readDeclaration(record);
        if (reading.result !== 'layer' || reading.service !== OLD) return 'unsettled';
        const written = await this.write(renewDeclaration(record, this.now), cid);
        this.step('old');
        if (written) {
          move.state = 'cancelled';
          this.step('old');
          return 'cancelled';
        }
      } catch (error) {
        if (!(error instanceof Timeout)) throw error;
      }
    }
    return 'unsettled';
  }

  /** The old server reads the declaration: has a confirmed move happened? */
  observe(): boolean {
    const reading = readDeclaration(this.read().record);
    if (reading.result === 'layer' && this.old.confirmed.includes(reading.service)) {
      this.old.finished = true;
      this.step('old');
    }
    return this.old.finished;
  }

  /** Deletes the data of a finished move. The declaration stays as it is. */
  deleteOldData(): void {
    if (!this.old.finished) throw new Error('cancel the move first');
    this.old.deleted = true;
  }

  // The new server.

  importExport(): void {
    this.new.imported = true;
    this.step('new');
  }

  /** Runs, or continues, what follows the import. Safe to call again. */
  async advance(): Promise<void> {
    const disk = this.new;
    if (!disk.imported || disk.active) return;
    try {
      const { record, cid } = this.read();
      this.step('new');
      const source = findMoveSource({
        declaration: record,
        didDocument: oldDocument(),
        ownService: NEW,
      });
      if (source.result === 'invalid') return;
      if (source.result === 'here') {
        // Only its own write can have made this, a move or a recovery.
        this.activate(disk.writing && disk.hold !== undefined);
        return;
      }
      if (source.result === 'recovery') {
        disk.hold = undefined;
        disk.writing = false;
        this.step('new');
        const next = takeOverDeclaration(record, {
          service: NEW,
          key: 'did:key:zNew',
          now: this.now,
        });
        const written = await this.write(next, cid);
        this.step('new');
        if (written) this.activate(false);
        return;
      }
      if (!disk.hold || this.now.getTime() >= Date.parse(disk.hold.heldUntil)) {
        const answer = readMoveAnswer(this.call());
        this.step('new');
        if (!answer.open) return;
        disk.hold = { heldUntil: answer.heldUntil, declarationCid: answer.declarationCid };
        this.step('new');
      }
      if (disk.hold.declarationCid !== cid) {
        disk.hold = undefined;
        this.step('new');
        return;
      }
      disk.writing = true;
      this.step('new');
      const next = takeOverDeclaration(record, {
        service: NEW,
        key: 'did:key:zNew',
        now: this.now,
      });
      const written = await this.write(next, disk.hold.declarationCid);
      this.step('new');
      if (written) this.activate(true);
    } catch (error) {
      if (!(error instanceof Timeout)) throw error;
    }
  }

  /** The call to the old server. Its crash is no answer for the caller. */
  private call(): unknown {
    this.step('new');
    try {
      return this.confirm(NEW);
    } catch (error) {
      if (error instanceof Crash && error.side === 'old') return undefined;
      throw error;
    }
  }

  private activate(confirmed: boolean): void {
    const { grants, waiting } = this.manifest;
    this.new.access = confirmed ? grants.filter((grant) => !waiting.includes(grant)) : [];
    this.new.active = true;
    this.step('new');
  }
}

export type Action = (world: World) => unknown;

/**
 * Runs the actions. A server that crashed continues: the action is done again,
 * from what was stored.
 */
export async function run(world: World, actions: readonly Action[]): Promise<void> {
  for (const action of actions) {
    try {
      await action(world);
    } catch (error) {
      if (!(error instanceof Crash)) throw error;
      world.check();
      await action(world);
    }
    world.check();
  }
}
