/**
 * Talks to the Python worker. If a run takes too long (an endless loop that
 * slipped past the line budget), the worker is killed and a new one started.
 */
import type { LevelDef, RunResult } from '../engine/types';
import type { CompletionItem, SignatureInfo } from '../sim/python';
import type { FromWorker, ToWorker } from '../worker/runner.worker';

const RUN_TIMEOUT_MS = 8000;

export type RunnerState = 'loading' | 'ready' | 'busy' | 'failed';

type Waiter = (msg: FromWorker | null) => void;

export class Runner {
  private worker!: Worker;
  private nextId = 1;
  private running = false;
  private waiters = new Map<number, Waiter>();
  private onState: (s: RunnerState, detail?: string) => void;

  constructor(onState: (s: RunnerState, detail?: string) => void) {
    this.onState = onState;
    this.spawn();
  }

  private spawn() {
    this.onState('loading');
    this.worker = new Worker(new URL('../worker/runner.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (ev: MessageEvent<FromWorker>) => {
      const msg = ev.data;
      if (msg.type === 'ready') this.onState('ready');
      else if (msg.type === 'failed') this.onState('failed', msg.message);
      else {
        const waiter = this.waiters.get(msg.id);
        this.waiters.delete(msg.id);
        waiter?.(msg);
      }
    };
    this.worker.onerror = (ev) => this.onState('failed', ev.message);
  }

  private request(msg: ToWorker, waiter: Waiter) {
    this.waiters.set(msg.id, waiter);
    this.worker.postMessage(msg);
  }

  run(level: LevelDef, files: Record<string, string>): Promise<RunResult> {
    if (this.running) return Promise.reject(new Error('Already running'));
    this.running = true;
    this.onState('busy');
    const id = this.nextId++;
    return new Promise((resolve) => {
      const finish = (result: RunResult) => {
        clearTimeout(timer);
        this.running = false;
        resolve(result);
      };
      const timer = window.setTimeout(() => {
        // Kill the stuck worker. Anything else waiting on it gets nothing.
        this.worker.terminate();
        const waiters = [...this.waiters.values()];
        this.waiters.clear();
        for (const w of waiters) w(null);
        this.spawn();
        finish({
          frames: [],
          outcome: 'incomplete',
          totalGold: 0,
          error: {
            kind: 'timeout',
            type: 'TooMuchThinking',
            message: 'Your code ran for too long, so it was stopped. Is there an endless loop?',
          },
        });
      }, RUN_TIMEOUT_MS);
      this.request({ type: 'run', id, level, files }, (msg) => {
        if (msg?.type !== 'result') return;
        this.onState('ready');
        finish(msg.result);
      });
    });
  }

  /** Completions at a position. Resolves with `id` so docs can be fetched later. */
  complete(source: string, line: number, column: number, typed: string): Promise<{ id: number; items: CompletionItem[] }> {
    const id = this.nextId++;
    return new Promise((resolve) =>
      this.request({ type: 'complete', id, source, line, column, typed }, (msg) =>
        resolve({ id, items: msg?.type === 'completions' ? msg.items : [] }),
      ),
    );
  }

  doc(completeId: number, index: number): Promise<string> {
    const id = this.nextId++;
    return new Promise((resolve) =>
      this.request({ type: 'doc', id, completeId, index }, (msg) => resolve(msg?.type === 'doc' ? msg.text : '')),
    );
  }

  /** The call the cursor is inside, if any. */
  signature(source: string, line: number, column: number): Promise<SignatureInfo | null> {
    const id = this.nextId++;
    return new Promise((resolve) =>
      this.request({ type: 'signature', id, source, line, column }, (msg) => resolve(msg?.type === 'signature' ? msg.info : null)),
    );
  }
}
