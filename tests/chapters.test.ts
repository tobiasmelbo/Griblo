/**
 * Each level in the Sewers and the Astral Bank is built around certain ideas.
 * These tests take the reference solution, remove one idea, and check that
 * the level is then lost the way it should be. If a map is changed and one of
 * these starts passing, that level got too easy.
 */
import { readFileSync } from 'node:fs';
import { loadPyodide, type PyodideInterface } from 'pyodide';
import { beforeAll, describe, expect, it } from 'vitest';
import { ALL_LEVELS } from '../src/levels';
import { installPython, runLevel } from '../src/sim/python';

let py: PyodideInterface;
beforeAll(async () => {
  py = await loadPyodide();
  installPython(py);
});

const solution = (id: string) => readFileSync(`tests/solutions/${id}.py`, 'utf8');
const run = (id: string, src: string) => runLevel(py, ALL_LEVELS.find((l) => l.id === id)!, { 'main.py': src });

/** The solution with `from` replaced by `to` (which must actually be in it). */
function without(id: string, from: string, to: string) {
  const src = solution(id);
  expect(src, `${id} solution should contain: ${from}`).toContain(from);
  return src.replace(from, to);
}

const lost = (reason: string) => expect.objectContaining({ outcome: 'lost', reason });

describe('Chapter 1: The Sewers', () => {
  it('1-07: AutoGolem without remembering where it came from goes back and forth', () => {
    expect(run('ch1-07', without('ch1-07', '                self.came_from = OPPOSITE[direction]\n', '')).outcome).not.toBe('won');
  });

  it('1-08: ignoring the fire burns, ignoring the guard gets caught', () => {
    expect(run('ch1-08', without('ch1-08', 'not level.will_hit(square) and ', ''))).toEqual(lost('burned'));
    expect(run('ch1-08', without('ch1-08', ' and not guard.would_see(square)', ''))).toEqual(lost('caught'));
  });

  it('1-08: a golem can shut the guard in instead', () => {
    expect(run('ch1-08', solution('ch1-08-golem')).outcome).toBe('won');
  });

  it('1-09: filling the hole without barricading the launcher burns', () => {
    // The fire never stops, so a careful Griblo waits forever and a careless one burns.
    const src = without('ch1-09', 'golem.walk("up", 1)  # second', '# second');
    expect(run('ch1-09', src).outcome).toBe('lost');
  });
});

describe('Chapter 2: The Astral Bank', () => {
  it('2-01: needs the staff name and the guard check', () => {
    expect(run('ch2-01', without('ch2-01', 'griblo.name = "Banker"\n', '')).outcome).not.toBe('won');
    expect(run('ch2-01', without('ch2-01', '    if is_safe((griblo.x() + 1, griblo.y())):', '    if True:'))).toEqual(lost('caught'));
  });

  it('2-02: needs the golem shield and the fire check', () => {
    expect(run('ch2-02', without('ch2-02', 'shield: Golem = griblo.summon("right")\nfor _ in range(6):\n    shield.move("right")', ''))).toEqual(lost('caught'));
    expect(run('ch2-02', without('ch2-02', '    while level.will_hit((griblo.x() + dx, griblo.y() + dy)):\n        griblo.wait()\n', ''))).toEqual(lost('burned'));
  });

  it('2-03: collecting top to bottom runs out of mana', () => {
    const src = without('ch2-03', 'nearest = min(pouches, key=lambda p: distance(here, p))', 'nearest = pouches[0]');
    expect(run('ch2-03', src)).toEqual(lost('mana'));
  });

  it('2-04: nearest-first without planning for potions runs out of mana', () => {
    expect(run('ch2-04', without('ch2-04', '    if potions and griblo.mana() < needed:', '    if False:'))).toEqual(lost('mana'));
  });

  it('2-05: needs the hiding place and the golem in front of the launcher', () => {
    expect(run('ch2-05', without('ch2-05', 'sneak("down")  # hide', '# hide').replace('sneak("up")\n', ''))).toEqual(lost('burned'));
    // Without parking, the golem is left standing in Griblo's way.
    expect(run('ch2-05', without('ch2-05', 'golem.walk("right", 4)  # park', '# park')).outcome).toBe('lost');
  });

  it('2-07: the warehouse corridor trick does not solve the maze', () => {
    expect(run('ch2-07', solution('ch0-05')).outcome).not.toBe('won');
  });

  it('2-08: crates that cross paths get stuck', () => {
    expect(run('ch2-08', without('ch2-08', 'holes = sorted(find("hole"))', 'holes = sorted(find("hole"), reverse=True)')).outcome).not.toBe('won');
  });

  it('2-09: walking straight at the pouches does not work', () => {
    expect(run('ch2-09', solution('ch2-03')).outcome).not.toBe('won');
    expect(run('ch2-09', solution('ch2-07')).outcome).not.toBe('won');
  });

  it('2-10: needs the guard check and the fire check', () => {
    expect(run('ch2-10', without('ch2-10', '    for guard in level.guards():', '    for guard in []:'))).toEqual(lost('caught'));
    expect(run('ch2-10', without('ch2-10', '    if level.will_hit(square):', '    if False:'))).toEqual(lost('burned'));
  });
});

describe('golems in Python', () => {
  it('cannot be summoned in the warehouse', () => {
    const res = run('ch0-01', 'from griblo import Griblo\nGriblo().summon("right")\n');
    expect(res.error).toMatchObject({ kind: 'griblo' });
    expect(res.error?.message).toContain('no staff');
  });

  it('can be subclassed with a constructor', () => {
    expect(run('ch1-05', solution('ch1-05')).outcome).toBe('won');
  });

  it("keep their _id protected", () => {
    const res = run('ch1-01', 'from griblo import Griblo\ng = Griblo().summon("right")\nprint(g._id)\n');
    expect(res.error?.kind).toBe('protected');
  });

  it('report when they are gone', () => {
    // In 1-05 there is a hole three steps to the right of the golem.
    const src = 'from griblo import Griblo\ng = Griblo().summon("right")\nfor _ in range(3):\n    g.move("right")\nprint(g.is_alive())\ng.move("left")\n';
    const res = run('ch1-05', src);
    expect(res.frames.flatMap((f) => f.log).some((l) => l.text.includes('False'))).toBe(true);
    expect(res.error?.message).toContain('gone');
  });
});
