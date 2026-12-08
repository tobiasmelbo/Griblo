/**
 * Glue between Pyodide and the engine. Used by the web worker and by the
 * test suite (which loads Pyodide in Node).
 */
import type { PyodideInterface } from 'pyodide';
import { Engine } from '../engine/engine';
import type { LevelDef, RunError, RunResult } from '../engine/types';

import { COMPLETE_SRC, LIB_FILES, RESERVED_MODULES, RUNNER_SRC } from './files';

export { LIB_FILES };

const LIB_DIR = '/home/pyodide/lib';
const PLAYER_DIR = '/home/pyodide/player';

// Module-scoped on purpose: unreachable from Python even via the `js` module.
let current: Engine | null = null;

export function installPython(py: PyodideInterface) {
  py.FS.mkdirTree(`${LIB_DIR}/griblo`);
  py.FS.mkdirTree(PLAYER_DIR);
  for (const [name, src] of Object.entries(LIB_FILES)) py.FS.writeFile(`${LIB_DIR}/griblo/${name}`, src);
  py.FS.writeFile(`${LIB_DIR}/_griblo_runner.py`, RUNNER_SRC);
  py.FS.writeFile(`${LIB_DIR}/_griblo_complete.py`, COMPLETE_SRC);

  py.registerJsModule('_griblo_bridge', {
    call: (verb: string, args: string) =>
      current ? current.call(verb, args) : JSON.stringify({ error: 'No level is running.' }),
  });
  py.setStdout({ batched: (s: string) => current?.log('print', s) });
  py.setStderr({ batched: (s: string) => current?.log('print', s) });
  py.runPython(
    [
      'import sys',
      'sys.dont_write_bytecode = True',
      `sys.path.insert(0, ${JSON.stringify(LIB_DIR)})`,
      'import _griblo_runner',
    ].join('\n'),
  );
}

export function runLevel(py: PyodideInterface, level: LevelDef, playerFiles: Record<string, string>): RunResult {
  for (const name of py.FS.readdir(PLAYER_DIR) as string[]) {
    if (name.endsWith('.py')) py.FS.unlink(`${PLAYER_DIR}/${name}`);
  }
  for (const [name, src] of Object.entries(playerFiles)) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*\.py$/.test(name) || RESERVED_MODULES.has(name.slice(0, -3))) continue;
    py.FS.writeFile(`${PLAYER_DIR}/${name}`, src);
  }

  const engine = new Engine(level);
  current = engine;
  let error: RunError | null = null;
  try {
    const raw = py.runPython('import _griblo_runner\n_griblo_runner.run()') as string;
    error = (JSON.parse(raw) as { error: RunError | null }).error;
  } catch (e) {
    error = { kind: 'python', type: 'InternalError', message: String(e) };
  } finally {
    current = null;
  }
  return { ...engine.result(), error };
}

// ------------------------------------------------------------- completion

export interface CompletionItem {
  label: string;
  /** Jedi's kind: function, property, class, module, keyword, instance, ... */
  type: string;
  /** Signature for functions and classes, e.g. "mana() -> int". */
  detail: string;
}

/** Loads Jedi (downloaded on demand, ~1 MB) and warms its caches. */
export async function installCompletion(py: PyodideInterface) {
  await py.loadPackage('jedi', { messageCallback: () => {} });
  py.runPython('import _griblo_complete\n_griblo_complete.warm_up()');
}

/** line is 1-based, column 0-based. */
export function complete(py: PyodideInterface, source: string, line: number, column: number, typed = ''): CompletionItem[] {
  const mod = py.pyimport('_griblo_complete');
  try {
    return JSON.parse(mod.complete(source, line, column, typed) as string) as CompletionItem[];
  } finally {
    mod.destroy();
  }
}

export function completionDoc(py: PyodideInterface, index: number): string {
  const mod = py.pyimport('_griblo_complete');
  try {
    return String(mod.doc(index));
  } finally {
    mod.destroy();
  }
}

/** The function call the cursor is inside: shown while typing the arguments. */
export interface SignatureInfo {
  name: string;
  /** e.g. ["direction: Literal['up', 'down', 'left', 'right']"] */
  params: string[];
  /** Which parameter the cursor is on, or null when past the last one. */
  index: number | null;
  /** e.g. "-> None" */
  ret: string;
  doc: string;
}

/** line is 1-based, column 0-based. */
export function signature(py: PyodideInterface, source: string, line: number, column: number): SignatureInfo | null {
  const mod = py.pyimport('_griblo_complete');
  try {
    return JSON.parse(mod.signature(source, line, column) as string) as SignatureInfo | null;
  } finally {
    mod.destroy();
  }
}
