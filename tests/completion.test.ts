/** Editor code completion through Jedi in Pyodide. Needs the network once to fetch Jedi. */
import { loadPyodide, type PyodideInterface } from 'pyodide';
import { beforeAll, describe, expect, it } from 'vitest';
import { complete, completionDoc, installCompletion, installPython, signature } from '../src/sim/python';

let py: PyodideInterface;
beforeAll(async () => {
  py = await loadPyodide();
  installPython(py);
  await installCompletion(py);
});

/** Completions at the `|` marker, asked at the start of the word like the editor does. */
function at(src: string) {
  const pos = src.indexOf('|');
  const code = src.replace('|', '');
  const before = code.slice(0, pos);
  const typed = /\w*$/.exec(before)![0];
  const lines = before.slice(0, pos - typed.length).split('\n');
  return complete(py, code, lines.length, lines.at(-1)!.length, typed).map((c) => c.label);
}

describe('completion', () => {
  it("lists Griblo's methods", () => {
    const names = at('from griblo import Griblo\ngriblo = Griblo()\ngriblo.|');
    expect(names).toEqual(expect.arrayContaining(['move', 'look', 'wait', 'mana', 'gold', 'name', 'x']));
    expect(names.some((n) => n.startsWith('_'))).toBe(false);
  });

  it('shows protected names once you type an underscore', () => {
    expect(at('from griblo import Griblo\nGriblo()._|')).toContain('_mana');
  });

  it('knows about lists', () => {
    expect(at('from griblo import level\nlevel.guards().|')).toEqual(expect.arrayContaining(['append', 'pop', 'sort']));
    expect(at('from griblo import level\nlevel.guards()[0].|')).toEqual(expect.arrayContaining(['would_see', 'vision']));
  });

  it("knows the player's own subclasses", () => {
    const src = 'from griblo import Griblo\nclass W(Griblo):\n    def walk(self, direction: str, steps: int) -> None:\n        pass\nW().|';
    expect(at(src)).toEqual(expect.arrayContaining(['walk', 'move']));
  });

  it('shows the allowed directions for look()', () => {
    const items = complete(py, 'from griblo import Griblo\nGriblo().loo', 2, 9, 'loo');
    expect(items.find((c) => c.label === 'look')?.detail).toContain('"left"');
  });

  it('gives signatures and docstrings', () => {
    const items = complete(py, 'from griblo import Griblo\nGriblo().mo', 2, 9, 'mo');
    const i = items.findIndex((c) => c.label === 'move');
    expect(items[i].detail).toContain('move(direction');
    expect(completionDoc(py, i)).toContain('Costs 1 mana');
  });

  it('hides the game internals', () => {
    const names = at('import |');
    expect(names).not.toContain('_griblo_runner');
    expect(names).not.toContain('_griblo_bridge');
    expect(names).toContain('griblo');
  });
});

describe('signature help', () => {
  /** Signature at the `|` marker. */
  function sigAt(src: string) {
    const pos = src.indexOf('|');
    const lines = src.slice(0, pos).split('\n');
    return signature(py, src.replace('|', ''), lines.length, lines.at(-1)!.length);
  }

  it('shows the parameters while typing the arguments', () => {
    const sig = sigAt('from griblo import Griblo\nGriblo().move(|)');
    expect(sig?.name).toBe('move');
    expect(sig?.params).toHaveLength(1);
    expect(sig?.params[0]).toContain('direction');
    expect(sig?.index).toBe(0);
    expect(sig?.doc).toContain('Costs 1 mana');
  });

  it('knows which argument the cursor is on, and leaves out self', () => {
    const src = 'from griblo import Griblo\nclass W(Griblo):\n    def walk(self, direction: str, steps: int) -> None:\n        pass\nW().walk("up", |)';
    const sig = sigAt(src);
    expect(sig?.params).toEqual(['direction: str', 'steps: int']);
    expect(sig?.index).toBe(1);
    expect(sig?.ret).toBe('-> None');
  });

  it('is null outside a call', () => {
    expect(sigAt('from griblo import Griblo\nGriblo().move("up")|')).toBeNull();
  });
});
