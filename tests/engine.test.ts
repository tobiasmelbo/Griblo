import { describe, expect, it } from 'vitest';
import { Engine } from '../src/engine/engine';
import { lineOfSight } from '../src/engine/map';
import type { LevelDef } from '../src/engine/types';

function level(map: string[], extra: Partial<LevelDef> = {}): LevelDef {
  return { id: 't', chapter: 0, number: 0, title: 't', intro: [], outro: [], hints: [], map, mana: 10, actionCap: 50, files: [], ...extra };
}
const call = (e: Engine, verb: string, ...args: unknown[]) => JSON.parse(e.call(verb, JSON.stringify(args)));

describe('engine', () => {
  it('moves, spends mana and picks up gold to win', () => {
    const e = new Engine(level(['#####', '#G.$#', '#####']));
    expect(call(e, 'move', 'right')).toEqual({ value: true });
    expect(call(e, 'mana').value).toBe(9);
    expect(call(e, 'move', 'right')).toEqual({ over: 'won' });
    expect(e.result().outcome).toBe('won');
    expect(call(e, 'gold').value).toBe(1);
  });

  it('bonks into walls but still spends mana', () => {
    const e = new Engine(level(['####', '#G$#', '####']));
    call(e, 'move', 'up');
    expect(call(e, 'position', 'griblo').value).toEqual([1, 1]);
    expect(call(e, 'mana').value).toBe(9);
  });

  it('runs out of mana', () => {
    const e = new Engine(level(['######', '#G..$#', '######'], { mana: 2 }));
    call(e, 'move', 'right');
    call(e, 'move', 'right');
    expect(call(e, 'move', 'right')).toEqual({ over: 'lost', reason: 'mana' });
  });

  it('falls down holes', () => {
    const e = new Engine(level(['#####', '#GO$#', '#####']));
    expect(call(e, 'move', 'right')).toEqual({ over: 'lost', reason: 'fell' });
  });

  it('potions refill mana', () => {
    const e = new Engine(level(['#####', '#Gm$#', '#####'], { mana: 1, potionMana: 4 }));
    call(e, 'move', 'right');
    expect(call(e, 'mana').value).toBe(4);
  });

  it('doors open only for the right name', () => {
    const e = new Engine(level(['######', '#G+$.#', '######'], { doorName: 'Wilbert' }));
    call(e, 'move', 'right', 'Griblo');
    expect(call(e, 'position', 'griblo').value).toEqual([1, 1]);
    expect(call(e, 'look', 'right').value).toBe('door');
    call(e, 'move', 'right', ' wilbert ');
    expect(call(e, 'position', 'griblo').value).toEqual([2, 1]);
    call(e, 'move', 'left', 'Griblo'); // stays open once opened
    expect(call(e, 'position', 'griblo').value).toEqual([1, 1]);
  });

  it('guards patrol and catch Griblo in their vision', () => {
    const map = ['#######', '#!....#', '#....G#', '#$....#', '#######'];
    const e = new Engine(level(map, { guards: [{ name: 'Bob', vision: 1, patrol: ['right'] }] }));
    expect(call(e, 'guard_next', 'guard1').value).toEqual([2, 1]);
    expect(call(e, 'guard_sees', 'guard1', 2, 2, true).value).toBe(true);
    call(e, 'wait'); // guard -> 2,1
    expect(call(e, 'position', 'guard1').value).toEqual([2, 1]);
    call(e, 'move', 'left'); // griblo 4,2 ; guard 3,1 -> distance 2, safe
    expect(e.result().outcome).toBe('incomplete');
    expect(call(e, 'wait')).toEqual({ over: 'lost', reason: 'caught' }); // guard 4,1 -> distance 1
  });

  it('walls block the view of a guard, slits do not', () => {
    const map = ['#######', '#.!...#', '##.####', '#....G#', '#######'];
    const guards = [{ name: 'Bob', vision: 3, patrol: ['wait' as const] }];
    const e = new Engine(level(map, { guards }));
    const sees = (x: number, y: number) => call(e, 'guard_sees', 'guard1', x, y, false).value;
    expect(sees(2, 2)).toBe(true); // the slit itself
    expect(sees(2, 3)).toBe(true); // straight through the slit
    expect(sees(1, 3)).toBe(false); // the wall's corner is in the way
    expect(sees(3, 3)).toBe(false);
    expect(sees(5, 1)).toBe(true); // along the corridor
    expect(sees(5, 3)).toBe(false); // too far, and behind the wall
  });

  it('line of sight is the same both ways', () => {
    const map = ['#######', '#.....#', '###.###', '#.....#', '#######'];
    const e = new Engine(level([...map.slice(0, 3), '#G....#', map[4]]));
    const open = (x: number, y: number) => e.map.tiles[y][x] !== 'wall';
    for (let ax = 1; ax < 6; ax++)
      for (let bx = 1; bx < 6; bx++) {
        const there = lineOfSight((x, y) => !open(x, y), ax, 1, bx, 3);
        const back = lineOfSight((x, y) => !open(x, y), bx, 3, ax, 1);
        expect(there).toBe(back);
      }
  });

  it('stops after the action cap', () => {
    const e = new Engine(level(['#####', '#G.$#', '#####'], { actionCap: 3 }));
    for (let i = 0; i < 3; i++) call(e, 'wait');
    expect(call(e, 'wait')).toEqual({ over: 'lost', reason: 'bored' });
  });

  it('rejects unknown verbs and bad directions', () => {
    const e = new Engine(level(['####', '#G$#', '####']));
    expect(call(e, 'teleport')).toHaveProperty('error');
    expect(call(e, 'move', 'sideways')).toHaveProperty('error');
  });
});
