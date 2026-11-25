import { Engine } from './engine/engine';
import { parseMap, type ParsedMap } from './engine/map';
import type { Frame, LevelDef, LogKind, RunError, RunResult } from './engine/types';
import { CHAPTERS } from './levels';
import { CodeWindow } from './ui/editor';
import { renderGrid, renderLegend } from './ui/grid';
import { Replay } from './ui/replay';
import { Runner, type RunnerState } from './ui/runner';
import { Sticker } from './ui/sticker';
import { store } from './ui/storage';

const LEVELS: LevelDef[] = CHAPTERS.flatMap((c) => c.levels);

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const ui = {
  levelSelect: $<HTMLSelectElement>('level-select'),
  pyStatus: $('py-status'),
  theme: $<HTMLButtonElement>('theme-toggle'),
  levelTitle: $('level-title'),
  run: $<HTMLButtonElement>('run'),
  resetCode: $<HTMLButtonElement>('reset-code'),
  grid: $('grid'),
  console: $('console'),
  mana: $('hud-mana'),
  gold: $('hud-gold'),
  goldTotal: $('hud-gold-total'),
  tick: $('hud-tick'),
  rpStart: $<HTMLButtonElement>('rp-start'),
  rpBack: $<HTMLButtonElement>('rp-back'),
  rpPlay: $<HTMLButtonElement>('rp-play'),
  rpFwd: $<HTMLButtonElement>('rp-fwd'),
  rpEnd: $<HTMLButtonElement>('rp-end'),
  rpScrub: $<HTMLInputElement>('rp-scrub'),
  rpSpeed: $<HTMLInputElement>('rp-speed'),
  legend: $('legend'),
};

const editor = new CodeWindow($('editor'), $('tabs'), $('lock-banner'));
const sticker = new Sticker($('sticker'));
const replay = new Replay();

let level: LevelDef = LEVELS[0];
let map: ParsedMap = parseMap(level);
let lastResult: RunResult | null = null;
let resultShown = false;
let pyReady = false;

// ------------------------------------------------------------------ theme

function applyTheme(theme: 'light' | 'dark') {
  document.body.dataset.theme = theme;
  ui.theme.textContent = theme === 'dark' ? '☀ Light' : '☾ Dark';
  editor.setDark(theme === 'dark');
}
ui.theme.onclick = () => {
  const next = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
  store.theme = next;
  applyTheme(next);
};

// ---------------------------------------------------------------- console

function log(kind: LogKind | 'intro' | 'error' | 'system', text: string) {
  const line = document.createElement('div');
  line.className = `log log-${kind}`;
  line.textContent = text;
  ui.console.append(line);
  ui.console.scrollTop = ui.console.scrollHeight;
}

function clearConsole() {
  ui.console.replaceChildren();
}

// ----------------------------------------------------------------- levels

function unlocked(): Set<string> {
  const done = store.completed();
  const open = new Set<string>();
  LEVELS.forEach((l, i) => {
    if (i === 0 || done.has(LEVELS[i - 1].id) || done.has(l.id)) open.add(l.id);
  });
  return open;
}

function fillLevelSelect() {
  const open = unlocked();
  const done = store.completed();
  ui.levelSelect.replaceChildren(
    ...CHAPTERS.map((c, ci) => {
      const group = document.createElement('optgroup');
      group.label = `Chapter ${ci}: ${c.title}`;
      group.append(
        ...c.levels.map((l) => {
          const o = document.createElement('option');
          o.value = l.id;
          o.disabled = !open.has(l.id);
          o.textContent = `${done.has(l.id) ? '★' : open.has(l.id) ? '·' : '🔒'} ${l.chapter}-${l.number} ${l.title}`;
          return o;
        }),
      );
      return group;
    }),
  );
  ui.levelSelect.value = level.id;
}
ui.levelSelect.onchange = () => loadLevel(ui.levelSelect.value);

function loadLevel(id: string) {
  level = LEVELS.find((l) => l.id === id) ?? LEVELS[0];
  map = parseMap(level);
  store.current = level.id;
  fillLevelSelect();
  const chapter = CHAPTERS[level.chapter];
  ui.levelTitle.textContent = `Chapter ${level.chapter}: ${chapter.title} · Level ${level.number}: ${level.title}`;
  renderLegend(ui.legend, map, (level.maxGolems ?? 0) > 0);
  editor.load(level.files, store.code(level.id));
  sticker.setHints(level.hints);
  sticker.hide();
  lastResult = null;
  replay.load(initialFrames());
  updateScrub();
  clearConsole();
  for (const line of level.intro) log('intro', line);
  log('system', `Mana: ${level.mana}. Write your code, then press Run.`);
}

function initialFrames(): Frame[] {
  return [new Engine(level).frames[0]];
}

editor.onChange = (name, source) => store.saveCode(level.id, name, source);
editor.completer = {
  complete: (source, line, column, typed) => runner.complete(source, line, column, typed),
  doc: (completeId, index) => runner.doc(completeId, index),
};

ui.resetCode.onclick = () => {
  const name = editor.activeFile;
  const file = level.files.find((f) => f.name === name);
  if (!file || file.mode !== 'edit') return;
  if (!confirm(`Put ${name} back the way it was? Your changes will be lost.`)) return;
  store.forgetCode(level.id, name);
  editor.resetFile(name);
};

// -------------------------------------------------------------------- run

async function run() {
  if (!pyReady) return;
  editor.clearError();
  sticker.hide();
  clearConsole();
  log('system', '> python main.py');
  const result = await runner.run(level, editor.playerFiles());
  lastResult = result;
  resultShown = false;
  replay.load(result.frames.length ? result.frames : initialFrames());
  updateScrub();
  if (result.frames.length > 1) replay.play();
  else showResult();
}

ui.run.onclick = run;
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    void run();
  }
});

const runner = new Runner((state: RunnerState, detail?: string) => {
  pyReady = state === 'ready';
  ui.run.disabled = !pyReady;
  ui.pyStatus.dataset.state = state;
  ui.pyStatus.textContent = {
    loading: 'Python: waking up...',
    ready: 'Python: ready',
    busy: 'Python: thinking...',
    failed: 'Python: broken!',
  }[state];
  if (state === 'failed') log('error', `Python failed to load: ${detail ?? 'unknown error'}. Check your internet and reload.`);
});

// ---------------------------------------------------------------- replay

replay.onFrame = (frame, index, frames) => {
  renderGrid(ui.grid, map, frame);
  ui.mana.textContent = String(frame.griblo.mana);
  ui.gold.textContent = String(frame.griblo.gold);
  ui.goldTotal.textContent = String(map.gold.length);
  ui.tick.textContent = String(frame.tick);
  ui.rpScrub.value = String(index);
  // Rebuild the console up to this frame so scrubbing back and forth works.
  if (lastResult) {
    ui.console.querySelectorAll('.log-frame').forEach((el) => el.remove());
    for (let i = 0; i <= index; i++) {
      for (const l of frames[i].log) {
        const line = document.createElement('div');
        line.className = `log log-${l.kind} log-frame`;
        line.textContent = l.text;
        ui.console.append(line);
      }
    }
    if (index < frames.length - 1) {
      ui.console.querySelectorAll('.log-result').forEach((el) => el.remove());
      resultShown = false;
    }
    ui.console.scrollTop = ui.console.scrollHeight;
  }
};
replay.onEnd = showResult;
replay.onPlayingChange = (playing) => (ui.rpPlay.textContent = playing ? '⏸' : '▶');

function updateScrub() {
  ui.rpScrub.max = String(Math.max(0, replay.length - 1));
  ui.rpScrub.value = String(replay.position);
}

ui.rpStart.onclick = () => replay.step(-Infinity);
ui.rpBack.onclick = () => replay.step(-1);
ui.rpFwd.onclick = () => replay.step(1);
ui.rpEnd.onclick = () => replay.toEnd();
ui.rpPlay.onclick = () => (replay.playing ? replay.pause() : replay.play());
ui.rpScrub.oninput = () => {
  replay.pause();
  replay.seek(Number(ui.rpScrub.value));
};
const applySpeed = () => (replay.delayMs = Math.round(600 / Number(ui.rpSpeed.value)));
ui.rpSpeed.oninput = applySpeed;
applySpeed();

// ---------------------------------------------------------------- results

const LOSE_LINES: Record<string, string> = {
  fell: 'I fell down a hole! Check the map for O squares and plan a way around them.',
  caught: 'The guard saw me! Shaded squares are where a guard can see. Wait until it is safe.',
  mana: 'Out of mana. Every step costs 1 - is there a shorter way?',
  bored: 'That took too many actions. Is something looping more than it should?',
  spiked: 'Spikes! I can\'t walk on those. A golem can, though.',
  burned: 'A fireball got me! level.will_burn(square) tells you where the fire will be next.',
  escaped: 'Hilbert saw me and ran off! He sees just like a guard does.',
};

function errorLine(err: RunError): string {
  const where = err.file ? ` (${err.file}${err.line ? `, line ${err.line}` : ''})` : '';
  return `${err.type}: ${err.message}${where}`;
}

function errorQuip(err: RunError): string {
  switch (err.kind) {
    case 'protected':
      return 'One underscore means PROTECTED: only the class and its subclasses may touch it.';
    case 'private':
      return 'Two underscores means PRIVATE: only the class that made it may touch it. Not even subclasses.';
    case 'syntax':
      return `Python can't read that. Look at line ${err.line ?? '?'} - a missing colon, bracket or quote?`;
    case 'timeout':
      return 'Your code ran too long. A loop that never ends?';
    case 'griblo':
      return err.message;
    default:
      return `Something went wrong: ${err.type}. The console says where.`;
  }
}

function showResult() {
  if (!lastResult || resultShown) return;
  resultShown = true;
  const res = lastResult;
  const add = (kind: string, text: string) => {
    const line = document.createElement('div');
    line.className = `log log-${kind} log-result`;
    line.textContent = text;
    ui.console.append(line);
    ui.console.scrollTop = ui.console.scrollHeight;
  };

  if (res.error) {
    add('error', errorLine(res.error));
    editor.showError(res.error.file, res.error.line);
    sticker.say(errorQuip(res.error), 'cross');
    return;
  }
  if (res.outcome === 'won') {
    for (const line of level.outro) add('good', line);
    store.complete(level.id);
    fillLevelSelect();
    const next = LEVELS[LEVELS.indexOf(level) + 1];
    if (next) {
      add('system', `Next up: ${next.title}. Pick it from the Level menu, or click me.`);
      sticker.say(`SHINY! On to "${next.title}"? Click me to go!`, 'happy');
      armNextLevel(next.id);
    } else {
      add('system', "That's every level so far. More gold coming soon!");
      sticker.say('All the gold in the warehouse! More levels coming soon.', 'happy');
    }
    return;
  }
  if (res.outcome === 'lost') {
    sticker.say(LOSE_LINES[res.reason ?? ''] ?? 'That went badly.', 'cross');
    return;
  }
  const left = res.frames.at(-1)?.gold.length ?? 0;
  add('system', `Your code finished, but there ${left === 1 ? 'is 1 pouch' : `are ${left} pouches`} of gold left.`);
  sticker.say('Your code finished, but there is still gold left. Keep going!', 'normal');
}

/** After a win, the next click on Griblo goes to the next level instead of a hint. */
function armNextLevel(id: string) {
  const face = document.querySelector<HTMLElement>('.sticker-face')!;
  const go = (e: Event) => {
    e.stopImmediatePropagation();
    face.removeEventListener('click', go, true);
    if (level.id !== id) loadLevel(id);
  };
  face.addEventListener('click', go, { capture: true, once: true });
  ui.levelSelect.addEventListener('change', () => face.removeEventListener('click', go, true), { once: true });
}

// ------------------------------------------------------------------ start

applyTheme(store.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
const start = store.current && unlocked().has(store.current) ? store.current : LEVELS[0].id;
loadLevel(start);
sticker.say("I'm Griblo. Click me whenever you want a hint.", 'normal', 6000);
