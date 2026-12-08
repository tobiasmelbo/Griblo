/** Runs real Python through Pyodide: every level's solution wins, cheats don't. */
import { readFileSync } from 'node:fs';
import { loadPyodide, type PyodideInterface } from 'pyodide';
import { beforeAll, describe, expect, it } from 'vitest';
import { Engine } from '../src/engine/engine';
import { ALL_LEVELS, CHAPTERS } from '../src/levels';
import { installPython, runLevel } from '../src/sim/python';

let py: PyodideInterface;
beforeAll(async () => {
  py = await loadPyodide();
  installPython(py);
});

const byId = (id: string) => ALL_LEVELS.find((l) => l.id === id)!;
const solution = (id: string) => readFileSync(`tests/solutions/${id}.py`, 'utf8');
const run = (id: string, main: string, extra: Record<string, string> = {}) =>
  runLevel(py, byId(id), { 'main.py': main, ...extra });

describe('level order', () => {
  it('ids and numbers follow the play order in every chapter', () => {
    for (const [ci, chapter] of CHAPTERS.entries()) {
      expect(chapter.levels.map((l) => [l.id, l.chapter, l.number])).toEqual(
        chapter.levels.map((_, i) => [`ch${ci}-${String(i + 1).padStart(2, '0')}`, ci, i + 1]),
      );
    }
  });
});

describe('levels', () => {
  for (const lvl of ALL_LEVELS) {
    it(`${lvl.id} parses`, () => expect(() => new Engine(lvl)).not.toThrow());

    it(`${lvl.id} reference solution wins`, () => {
      const res = run(lvl.id, solution(lvl.id));
      expect(res.error).toBeNull();
      expect(res.outcome).toBe('won');
    });

    it(`${lvl.id} starter code does not win`, () => {
      const starter = lvl.files.find((f) => f.name === 'main.py')!.source;
      const res = run(lvl.id, starter);
      expect(res.error).toBeNull();
      expect(res.outcome).not.toBe('won');
    });
  }

  describe('each level fails the way it is meant to', () => {
    const walkRight = 'from griblo import Griblo\ng = Griblo()\nwhile g.look("right") != "wall":\n    g.move("right")\n';
    const starter = (id: string) => byId(id).files.find((f) => f.name === 'main.py')!.source;

    it('ch0-05: the starter walks back and forth until the mana runs out', () => {
      expect(run('ch0-05', starter('ch0-05'))).toMatchObject({ outcome: 'lost', reason: 'mana' });
    });

    it('ch0-06: walking straight to the gold runs out of mana', () => {
      expect(run('ch0-06', walkRight)).toMatchObject({ outcome: 'lost', reason: 'mana' });
    });

    it('ch0-07: the sweep without a careful move() fails', () => {
      const res = run('ch0-07', starter('ch0-07'));
      expect(res.outcome).toBe('lost');
      expect(['fell', 'mana']).toContain(res.reason);
    });

    it('ch0-08 and ch0-09: walking without waiting gets caught', () => {
      expect(run('ch0-08', walkRight)).toMatchObject({ outcome: 'lost', reason: 'caught' });
      expect(run('ch0-09', walkRight)).toMatchObject({ outcome: 'lost', reason: 'caught' });
    });

    it('ch0-09: watching only the first guard gets caught', () => {
      const src = solution('ch0-09').replace('for guard in level.guards():', 'for guard in level.guards()[:1]:');
      expect(run('ch0-09', src)).toMatchObject({ outcome: 'lost', reason: 'caught' });
    });

    it('ch0-10: sneaking without the potion runs out of mana', () => {
      const src = solution('ch0-10').replace('route = ["right"] * 3 + ["down", "up"] + ["right"] * 7', 'route = ["right"] * 10');
      expect(run('ch0-10', src)).toMatchObject({ outcome: 'lost', reason: 'mana' });
    });

    it('ch0-10: taking the potion without sneaking gets caught', () => {
      const src = solution('ch0-10').replace('        while not self.is_safe(square):\n            self.wait()\n', '');
      expect(run('ch0-10', src)).toMatchObject({ outcome: 'lost', reason: 'caught' });
    });
  });

  it('the guard levels make Griblo wait', () => {
    for (const id of ['ch0-08', 'ch0-09', 'ch0-10']) {
      const waits = run(id, solution(id)).frames.flatMap((f) => f.log).filter((l) => l.text === 'Griblo waits.');
      expect(waits.length, id).toBeGreaterThan(0);
    }
  });

  it('print() lands in the log', () => {
    const res = run('ch0-01', 'print("hello goblin")\n');
    const lines = res.frames.flatMap((f) => f.log);
    expect(lines.some((l) => l.kind === 'print' && l.text.includes('hello goblin'))).toBe(true);
  });

  it('reports syntax errors with a line', () => {
    expect(run('ch0-01', 'x = 1\nif x\n').error).toMatchObject({ kind: 'syntax', line: 2 });
  });

  it('reports python errors in player files', () => {
    const res = run('ch0-01', 'from griblo import Griblo\nGriblo().fly()\n');
    expect(res.error).toMatchObject({ kind: 'python', type: 'AttributeError', file: 'main.py', line: 2 });
  });

  it('stops endless loops', () => {
    expect(run('ch0-01', 'while True:\n    pass\n').error?.kind).toBe('timeout');
  });

  it('player modules can be imported', () => {
    const res = run('ch0-01', 'import helper\nhelper.go()\n', {
      'helper.py':
        'from griblo import Griblo\ndef go():\n    g = Griblo()\n    for d in ["right"] * 3 + ["down"] * 2:\n        g.move(d)\n',
    });
    expect(res.error).toBeNull();
    expect(res.outcome).toBe('won');
  });

  it('runs are independent', () => {
    run('ch0-01', 'import griblo\ngriblo.Griblo.move = lambda self, d: None\n');
    expect(run('ch0-01', solution('ch0-01')).outcome).toBe('won');
  });

  describe('cheats', () => {
    it('writing _mana is protected', () => {
      expect(run('ch0-03', 'from griblo import Griblo\ng = Griblo()\ng._mana = 99\n').error?.kind).toBe('protected');
    });

    it('replacing mana() with a number does not give real mana', () => {
      const src = 'from griblo import Griblo\ng = Griblo()\ng.mana = 99\nwhile True:\n    g.move("left")\n';
      const res = run('ch0-01', src);
      expect(res.outcome).toBe('lost');
      expect(res.reason).toBe('mana');
    });

    it('calling _mana() from outside is protected', () => {
      const res = run('ch0-01', 'from griblo import Griblo\nprint(Griblo()._mana())\n');
      expect(res.error?.kind).toBe('protected');
      expect(res.error?.message).toContain('.mana()');
    });

    it('subclasses may call _mana()', () => {
      const src = 'from griblo import Griblo\nclass G(Griblo):\n    def left(self) -> int:\n        return self._mana()\nprint(G().left())\n';
      expect(run('ch0-01', src).error).toBeNull();
    });

    it('subclasses still cannot set _mana', () => {
      const src = 'from griblo import Griblo\nclass G(Griblo):\n    def boost(self):\n        self._mana = 99\nG().boost()\n';
      expect(run('ch0-03', src).error?.kind).toBe('protected');
    });

    it('subclasses cannot read private attributes', () => {
      const src = [
        'from griblo import Griblo',
        'class Vault(Griblo):',
        '    def __init__(self):',
        '        super().__init__()',
        '        self.__code = 1234',
        '    def code(self):',
        '        return self.__code',
        'class Thief(Vault):',
        '    def steal(self):',
        '        return self._Vault__code',
        't = Thief()',
        'assert t.code() == 1234',
        't.steal()',
      ].join('\n');
      const res = run('ch0-01', src);
      expect(res.error).toMatchObject({ kind: 'private', line: 10 });
    });

    it('object.__setattr__ does not change the real mana', () => {
      const src = [
        'from griblo import Griblo',
        'g = Griblo()',
        'try:',
        '    object.__setattr__(g, "_mana", 999)',
        'except Exception as e:',
        '    print("nope", e)',
        'for _ in range(30):',
        '    g.move("left")',
      ].join('\n');
      const res = run('ch0-01', src);
      expect(res.outcome).toBe('lost');
      expect(res.reason).toBe('mana');
    });

    it('import js is blocked', () => {
      expect(run('ch0-01', 'import js\n').error?.type).toBe('ImportError');
      expect(run('ch0-01', 'import pyodide\n').error?.type).toBe('ImportError');
      expect(run('ch0-01', 'from griblo import _core\n').error?.type).toBe('ImportError');
    });

    it('a player file cannot shadow the griblo package', () => {
      expect(run('ch0-01', solution('ch0-01'), { 'griblo.py': 'raise SystemExit' }).outcome).toBe('won');
    });
  });
});
