import { describe, expect, it } from 'vitest';
import { declaration, NEW, OLD } from './move-helpers.js';
import { run, World, type Action, type Faults } from './move-mock.js';

const importExport: Action = (world) => world.importExport();
const advance: Action = (world) => world.advance();
const cancel: Action = (world) => world.cancel();
const deliver: Action = (world) => world.deliver();
const observe: Action = (world) => world.observe();
const later: Action = (world) => world.wait(301);
const delayed: Action = (world) => (world.pds.fault = 'delayed');
const lost: Action = (world) => (world.pds.fault = 'lost-answer');

const move = [importExport, advance, advance, observe];
const lateAfterCancel = [importExport, delayed, advance, later, cancel, deliver, advance];
const lateBeforeCancel = [importExport, delayed, advance, later, deliver, cancel, advance];
const lostAnswer = [importExport, lost, advance, advance, observe];
const cancelDuringHold = [importExport, delayed, advance, cancel, later, cancel, deliver, advance];
const unconfirmed = [cancel, importExport, advance];

const serviceOf = (world: World) => (world.pds.record as { service?: string }).service;

async function after(actions: Action[], options?: Parameters<typeof World.create>[0]) {
  const world = await World.create(options);
  await run(world, actions);
  return world;
}

describe('a planned move', () => {
  it('moves the data and turns confirmed access on, without the marked grant', async () => {
    const world = await after(move);
    expect(serviceOf(world)).toBe(NEW);
    expect(world.new).toMatchObject({ active: true, access: ['ben'] });
    expect(world.old).toMatchObject({ finished: true });
    expect(world.oldAccepts()).toBe(false);
  });

  it('keeps the declaration when the old data is deleted after the move', async () => {
    const world = await after([...move, (w) => w.deleteOldData()]);
    expect(serviceOf(world)).toBe(NEW);
  });

  it('must be cancelled before the owner deletes the old data', async () => {
    const world = await after([importExport]);
    expect(() => world.deleteOldData()).toThrow('cancel');
  });

  it('cannot be cancelled during a hold', async () => {
    const world = await after([importExport, delayed, advance]);
    expect(await world.cancel()).toBe('refused');
    expect(world.oldAccepts()).toBe(false);
  });

  it('cancels without a write when no positive answer was given', async () => {
    const world = await after(unconfirmed);
    expect(world.pds.record).toEqual(declaration());
    expect(world.new).toMatchObject({ active: false, access: [] });
    expect(world.oldAccepts()).toBe(true);
  });

  it('fails a write that arrives after the hold and after a cancel', async () => {
    const world = await after(lateAfterCancel);
    expect(serviceOf(world)).toBe(OLD);
    expect(world.new).toMatchObject({ active: false, access: [] });
    expect(world.oldAccepts()).toBe(true);
  });

  it('has happened when the late write arrives before the cancel', async () => {
    const world = await after(lateBeforeCancel);
    expect(serviceOf(world)).toBe(NEW);
    expect(world.old.finished).toBe(true);
    expect(world.old.moves[0]?.state).not.toBe('cancelled');
    expect(world.new).toMatchObject({ active: true, access: ['ben'] });
  });

  it('reads the declaration when the answer of its write was lost', async () => {
    const world = await after(lostAnswer);
    expect(world.calls).toBe(1);
    expect(world.new).toMatchObject({ active: true, access: ['ben'] });
  });

  it('asks again when the hold ran out before the write', async () => {
    const world = await after([importExport, delayed, advance, later, advance]);
    expect(world.calls).toBe(2);
    expect(world.new.active).toBe(true);
  });

  it('waits while the PDS is down, and the old server stays stopped', async () => {
    const world = await after([importExport, delayed, advance, later]);
    world.pds.down = true;
    expect(await world.cancel()).toBe('unsettled');
    await world.advance();
    expect(world.oldAccepts()).toBe(false);
    expect(world.new.active).toBe(false);
    world.pds.down = false;
    expect(await world.cancel()).toBe('cancelled');
  });

  it('makes no call without a service, leaves access off and keeps the old keys', async () => {
    const world = await World.create({ record: declaration({ service: undefined }) });
    // The owner has left the old server: it has nothing and serves nobody.
    world.old.deleted = true;
    await run(world, [importExport, advance]);
    expect(world.calls).toBe(0);
    expect(world.new).toMatchObject({ active: true, access: [] });
    expect(world.pds.record).toMatchObject({
      service: NEW,
      keys: [{ key: 'did:key:zOld' }, { key: 'did:key:zNew' }],
    });
  });
});

const scenarios = {
  'a complete move': move,
  'a late write after the cancel': lateAfterCancel,
  'a late write before the cancel': lateBeforeCancel,
  'a lost write answer': lostAnswer,
  'a cancel during a hold': cancelDuringHold,
  'a cancel before any answer': unconfirmed,
};

/** The number of crash points of a scenario that none of its crashes. */
const stepsOf = async (actions: Action[]) => (await after(actions)).steps;

/** Runs a scenario with a crash at one step, then lets both servers finish. */
async function crashed(actions: Action[], crashAt: number, faults: Faults = {}) {
  const world = await World.create({ faults });
  world.crashAt = crashAt;
  await run(world, actions);
  return world;
}

describe('a crash of either server', () => {
  it.each(Object.entries(scenarios))('after each step of %s', async (_, actions) => {
    const count = await stepsOf(actions);
    expect(count).toBeGreaterThan(0);
    for (let step = 1; step <= count; step += 1) {
      const world = await crashed(actions, step);
      // What is left is done: a started cancel, and the new server's part.
      const finish: Action[] = [deliver, later];
      if (world.old.moves[0]?.state === 'cancelling') finish.push(cancel);
      finish.push(advance, advance, observe);
      await run(world, finish);
      // Never both (checked after every step); at the end one, or a move that
      // is still confirmed and waits for the owner.
      const waiting = !world.oldAccepts() && !world.new.active;
      expect(waiting, `crash at step ${step}`).toBe(false);
    }
  });
});

// The rules that the test is about: without one of them it must fail.
describe('the checks of the mock', () => {
  const failures = async (faults: Faults) => {
    const messages: string[] = [];
    for (const actions of Object.values(scenarios)) {
      await run(await World.create({ faults }), actions).catch((error: Error) =>
        messages.push(error.message),
      );
    }
    return messages.join('\n');
  };

  it('find two accepting servers without the freeze', async () => {
    expect(await failures({ noFreeze: true })).toContain('both servers accept changes');
  });

  it('find access from a cancelled move without the cancel write', async () => {
    expect(await failures({ noCancelWrite: true })).toContain('turned access on');
  });
});
