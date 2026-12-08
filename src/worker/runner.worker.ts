/// <reference lib="webworker" />
/**
 * Runs the player's Python off the main thread, and answers code-completion
 * questions for the editor. If the code hangs, the main thread kills this
 * worker and starts a fresh one.
 */
import type { PyodideInterface } from 'pyodide';
import type { LevelDef } from '../engine/types';
import {
  complete,
  completionDoc,
  installCompletion,
  installPython,
  runLevel,
  signature,
  type CompletionItem,
  type SignatureInfo,
} from '../sim/python';

export const PYODIDE_VERSION = '0.27.7';
const INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

export type ToWorker =
  | { type: 'run'; id: number; level: LevelDef; files: Record<string, string> }
  | { type: 'complete'; id: number; source: string; line: number; column: number; typed: string }
  /** Docstring of item `index` from completion request `completeId`. */
  | { type: 'doc'; id: number; completeId: number; index: number }
  | { type: 'signature'; id: number; source: string; line: number; column: number };

export type FromWorker =
  | { type: 'ready' }
  | { type: 'failed'; message: string }
  | { type: 'result'; id: number; result: ReturnType<typeof runLevel> }
  | { type: 'completions'; id: number; items: CompletionItem[] }
  | { type: 'doc'; id: number; text: string }
  | { type: 'signature'; id: number; info: SignatureInfo | null };

const post = (msg: FromWorker) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(msg);

const ready: Promise<PyodideInterface> = (async () => {
  const { loadPyodide } = (await import(/* @vite-ignore */ `${INDEX_URL}pyodide.mjs`)) as typeof import('pyodide');
  const py = await loadPyodide({ indexURL: INDEX_URL });
  installPython(py);
  return py;
})();

// Completion is a nice-to-have: if Jedi can't load, the editor just offers nothing.
const completionReady: Promise<boolean> = ready.then(
  (py) => installCompletion(py).then(() => true, () => false),
  () => false,
);

ready.then(
  () => post({ type: 'ready' }),
  (e) => post({ type: 'failed', message: String(e) }),
);

let lastCompleteId = 0;

self.onmessage = async (ev: MessageEvent<ToWorker>) => {
  const msg = ev.data;
  if (msg.type === 'run') {
    const py = await ready;
    post({ type: 'result', id: msg.id, result: runLevel(py, msg.level, msg.files) });
  } else if (msg.type === 'complete') {
    const ok = await completionReady;
    const items = ok ? complete(await ready, msg.source, msg.line, msg.column, msg.typed) : [];
    lastCompleteId = msg.id;
    post({ type: 'completions', id: msg.id, items });
  } else if (msg.type === 'doc') {
    const ok = await completionReady;
    post({ type: 'doc', id: msg.id, text: ok && msg.completeId === lastCompleteId ? completionDoc(await ready, msg.index) : '' });
  } else if (msg.type === 'signature') {
    const ok = await completionReady;
    post({ type: 'signature', id: msg.id, info: ok ? signature(await ready, msg.source, msg.line, msg.column) : null });
  }
};
