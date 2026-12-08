/** Rules added for the Sewers and the Astral Bank: golems, crates, spikes, fireballs, Hilbert. */
import { describe, expect, it } from 'vitest';
import { Engine } from '../src/engine/engine';
import type { LevelDef } from '../src/engine/types';

function level(map: string[], extra: Partial<LevelDef> = {}): LevelDef {
  return { id: 't', chapter: 1, number: 0, title: 't', intro: [], outro: [], hints: [], map, mana: 20, actionCap: 80, maxGolems: 1, files: [], ...extra };
}
const call = (e: Engine, verb: string, ...args: unknown[]) => JSON.parse(e.call(verb, JSON.stringify(args)));
const pos = (e: Engine, id: string) => call(e, 'position', id).value;

describe('golems', () => {
  it('need a staff, cost mana and need room', () => {
    expect(call(new Engine(level(['#####', '#G.$#', '#####'], { maxGolems: 0 })), 'summon', 'right')).toHaveProperty('error');
    const e = new Engine(level(['######', '#G..$#', '######']));
    expect(call(e, 'summon', 'up')).toHaveProperty('error'); // wall
    expect(call(e, 'summon', 'right')).toEqual({ value: 'golem1' });
    expect(call(e, 'mana').value).toBe(17);
    expect(pos(e, 'golem1')).toEqual([2, 1]);
    expect(call(e, 'summon', 'left')).toHaveProperty('error'); // only one at a time
  });

  it('walk for free and block Griblo', () => {
    const e = new Engine(level(['#######', '#G...$#', '#######']));
    call(e, 'summon', 'right');
    call(e, 'golem_move', 'golem1', 'right');
    expect(pos(e, 'golem1')).toEqual([3, 1]);
    expect(call(e, 'mana').value).toBe(17);
    call(e, 'move', 'right');
    call(e, 'move', 'right'); // bonk into the golem
    expect(pos(e, 'griblo')).toEqual([2, 1]);
    expect(call(e, 'look', 'right').value).toBe('golem');
    expect(call(e, 'look', 'left', 'golem1').value).toBe('griblo');
  });

  it('push crates, and crates fill holes', () => {
    const e = new Engine(level(['########', '#G.CO.$#', '########']));
    call(e, 'move', 'right');
    call(e, 'move', 'right'); // Griblo can't push
    expect(call(e, 'what_is', 3, 1).value).toBe('crate');
    call(e, 'move', 'left');
    call(e, 'summon', 'right');
    call(e, 'golem_move', 'golem1', 'right'); // crate into the hole
    expect(call(e, 'what_is', 4, 1).value).toBe('floor');
    expect(pos(e, 'golem1')).toEqual([3, 1]);
  });

  it('push crates along the floor but not into walls', () => {
    const e = new Engine(level(['#######', '#GC..#', '#$####', '######']));
    call(e, 'summon', 'right'); // no room: crate is there
    expect(call(e, 'golem_alive', 'golem1').value).toBe(false);
    const e2 = new Engine(level(['########', '#G.C.#$#', '########']));
    call(e2, 'summon', 'right');
    call(e2, 'golem_move', 'golem1', 'right');
    expect(call(e2, 'what_is', 4, 1).value).toBe('crate');
    call(e2, 'golem_move', 'golem1', 'right'); // crate against the wall
    expect(call(e2, 'what_is', 4, 1).value).toBe('crate');
    expect(pos(e2, 'golem1')).toEqual([3, 1]);
  });

  it('fall down holes, but walk over spikes', () => {
    const e = new Engine(level(['#######', '#G^O.$#', '#######']));
    call(e, 'summon', 'right');
    call(e, 'golem_move', 'golem1', 'right');
    expect(call(e, 'golem_alive', 'golem1').value).toBe(false);
    expect(call(e, 'golem_move', 'golem1', 'left')).toHaveProperty('error');
    expect(call(e, 'summon', 'right')).toEqual({ value: 'golem2' }); // slot is free again
  });

  it('block what guards can see', () => {
    const map = ['#######', '#G...!#', '#$####', '######'];
    const e = new Engine(level(map, { guards: [{ name: 'B', vision: 5, patrol: ['wait'] }], mana: 20 }));
    expect(call(e, 'guard_sees', 'guard1', 2, 1, false).value).toBe(true);
    // summoning is an action: the guard would see Griblo... unless the golem is in the way
    expect(call(e, 'summon', 'right')).toEqual({ value: 'golem1' });
    expect(call(e, 'guard_sees', 'guard1', 1, 1, false).value).toBe(false);
  });
});

describe('spikes', () => {
  it('hurt Griblo', () => {
    const e = new Engine(level(['######', '#G^$#', '######']));
    expect(call(e, 'move', 'right')).toEqual({ over: 'lost', reason: 'spiked' });
  });
});

describe('fireballs', () => {
  const lane = ['#####', '#.F.#', '#...#', '#G..#', '#.#$#', '#####'];
  const fire = (every: number, offset = 0) => level(lane, { launchers: [{ dir: 'down', every, offset }] });

  it('fly from launchers until a wall stops them', () => {
    const e = new Engine(fire(10, 1));
    call(e, 'wait'); // tick 1: fires
    expect(call(e, 'fireballs').value).toEqual([[2, 2]]);
    call(e, 'wait');
    expect(call(e, 'fireballs').value).toEqual([[2, 3]]);
    call(e, 'wait'); // (2,4) is a wall
    expect(call(e, 'fireballs').value).toEqual([]);
  });

  it('will_hit predicts the next tick', () => {
    const e = new Engine(fire(10, 2));
    expect(call(e, 'will_hit', 2, 2).value).toBe(false);
    call(e, 'wait'); // tick 1
    expect(call(e, 'will_hit', 2, 2).value).toBe(true); // fires on tick 2
    call(e, 'wait');
    expect(call(e, 'will_hit', 2, 3).value).toBe(true);
    expect(call(e, 'will_hit', 2, 2).value).toBe(true); // the fireball is on it right now: walking in gets hit
    call(e, 'wait');
    expect(call(e, 'will_hit', 2, 2).value).toBe(false);
  });

  it('burn Griblo', () => {
    const e = new Engine(fire(10, 3));
    call(e, 'wait');
    call(e, 'wait'); // tick 2. Fires at tick 3 onto (2,2), reaches (2,3) on tick 4
    call(e, 'wait');
    expect(call(e, 'move', 'right')).toEqual({ over: 'lost', reason: 'burned' });
  });

  it('are stopped by golems', () => {
    const e = new Engine(fire(1, 0));
    call(e, 'summon', 'up'); // golem at (1,2)
    call(e, 'golem_move', 'golem1', 'right'); // golem at (2,2), right under the launcher
    for (let i = 0; i < 5; i++) call(e, 'wait');
    expect(call(e, 'fireballs').value).toEqual([]);
    call(e, 'move', 'right'); // (2,3) is safe now
    expect(e.result().outcome).toBe('incomplete');
  });
});

describe('Hilbert', () => {
  const map = ['#########', '#G#...H.#', '#.......#', '#########'];
  const hilbert = { name: 'Hilbert', vision: 2, patrol: ['wait' as const] };

  it('is caught when a golem walks into him', () => {
    const e = new Engine(level(map, { hilbert, goal: 'catch' }));
    call(e, 'summon', 'down'); // golem at (1,2)
    for (let i = 0; i < 4; i++) call(e, 'golem_move', 'golem1', 'right'); // (5,2)
    call(e, 'golem_move', 'golem1', 'up'); // (5,1)
    expect(call(e, 'golem_move', 'golem1', 'right')).toEqual({ over: 'won' });
  });

  it('runs off if he sees Griblo', () => {
    const e = new Engine(level(map, { hilbert, goal: 'catch' }));
    call(e, 'move', 'down');
    for (let i = 0; i < 3; i++) call(e, 'move', 'right');
    expect(call(e, 'move', 'right')).toEqual({ over: 'lost', reason: 'escaped' });
  });
});
