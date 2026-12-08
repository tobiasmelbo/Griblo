/** Draws one frame of a level as monospace ASCII, one <span> per cell. */
import { canSee, key, type ParsedMap } from '../engine/map';
import type { Frame, Tile } from '../engine/types';

const TILE_CHAR: Record<Tile, string> = {
  floor: '.',
  wall: '#',
  hole: 'O',
  door: '+',
  exit: 'D',
  spikes: '^',
  launcher: 'F',
};

/**
 * `animate` is true when playing forward one tick: fireballs then slide in
 * from the square they just left, so you can see which way they fly.
 */
export function renderGrid(pre: HTMLElement, map: ParsedMap, frame: Frame, animate = false) {
  const gold = new Set(frame.gold.map(([x, y]) => key(x, y)));
  const potions = new Set(frame.potions.map(([x, y]) => key(x, y)));
  const crates = new Set(frame.crates.map(([x, y]) => key(x, y)));
  const filled = new Set(frame.filled.map(([x, y]) => key(x, y)));
  const fireballs = new Map(frame.fireballs.map((f) => [key(f.x, f.y), f.dir]));
  const golems = new Set(frame.golems.map((g) => key(g.x, g.y)));
  const guards = new Set(frame.guards.map((g) => key(g.x, g.y)));
  const watchers = frame.hilbert ? [...frame.guards, frame.hilbert] : frame.guards;
  const g = frame.griblo;

  const tileAt = (x: number, y: number): Tile => {
    const t = map.tiles[y]?.[x] ?? 'wall';
    return t === 'hole' && filled.has(key(x, y)) ? 'floor' : t;
  };
  const opaque = (x: number, y: number) => {
    const t = tileAt(x, y);
    const k = key(x, y);
    return t === 'wall' || t === 'launcher' || (t === 'door' && !frame.doorsOpen) || crates.has(k) || golems.has(k);
  };

  const rows: string[] = [];
  for (let y = 0; y < map.height; y++) {
    let row = '';
    for (let x = 0; x < map.width; x++) {
      const tile = tileAt(x, y);
      const k = key(x, y);
      let ch = TILE_CHAR[tile];
      let cls = `t-${tile}`;
      // An open door is just floor - that's also what look() reports.
      if (tile === 'door' && frame.doorsOpen) [ch, cls] = [TILE_CHAR.floor, 't-floor'];
      if (gold.has(k)) [ch, cls] = ['$', 't-gold'];
      if (potions.has(k)) [ch, cls] = ['m', 't-potion'];
      if (crates.has(k)) [ch, cls] = ['C', 't-crate'];
      if (fireballs.has(k)) [ch, cls] = ['*', `t-fireball fly-${fireballs.get(k)}`];
      if (guards.has(k)) [ch, cls] = ['!', 't-guard'];
      if (frame.hilbert && frame.hilbert.x === x && frame.hilbert.y === y) [ch, cls] = ['H', 't-hilbert'];
      if (golems.has(k)) [ch, cls] = ['&', 't-golem'];
      if (g.x === x && g.y === y) {
        ch = 'G';
        cls = frame.status === 'lost' ? 't-griblo t-griblo-lost' : 't-griblo';
      }
      const seen = !opaque(x, y) && watchers.some((w) => canSee(opaque, w.x, w.y, w.vision, x, y));
      if (seen) cls += ' seen';
      row += `<span class="${cls}">${ch}</span>`;
    }
    rows.push(row);
  }
  pre.innerHTML = `<div class="grid-rows${animate ? ' animate' : ''}">${rows.join('\n')}</div>`;
}

interface LegendEntry {
  ch: string;
  cls: string;
  label: string;
  /** Does this level contain it? */
  present: (map: ParsedMap, golemsAllowed: boolean) => boolean;
}

const hasTile = (t: Tile) => (map: ParsedMap) => map.tiles.some((row) => row.includes(t));

/** The words in quotes are exactly what look() and what_is() return. */
const LEGEND: LegendEntry[] = [
  { ch: 'G', cls: 't-griblo', label: 'Griblo', present: () => true },
  { ch: '.', cls: 't-floor', label: '"floor"', present: () => true },
  { ch: '#', cls: 't-wall', label: '"wall"', present: () => true },
  { ch: '$', cls: 't-gold', label: '"gold"', present: (m) => m.gold.length > 0 },
  { ch: 'O', cls: 't-hole', label: '"hole"', present: hasTile('hole') },
  { ch: 'm', cls: 't-potion', label: '"potion"', present: (m) => m.potions.length > 0 },
  { ch: '+', cls: 't-door', label: '"door"', present: hasTile('door') },
  { ch: 'D', cls: 't-exit', label: '"exit"', present: hasTile('exit') },
  { ch: '^', cls: 't-spikes', label: '"spikes"', present: hasTile('spikes') },
  { ch: 'C', cls: 't-crate', label: '"crate"', present: (m) => m.crates.length > 0 },
  { ch: 'F', cls: 't-launcher', label: '"launcher"', present: hasTile('launcher') },
  { ch: '*', cls: 't-fireball', label: '"fireball"', present: hasTile('launcher') },
  { ch: '&', cls: 't-golem', label: '"golem"', present: (_m, golems) => golems },
  { ch: '!', cls: 't-guard', label: '"guard"', present: (m) => m.guards.length > 0 },
  { ch: 'H', cls: 't-hilbert', label: '"hilbert"', present: (m) => m.hilbert !== null },
];

/** Shows only the symbols that appear in this level. */
export function renderLegend(el: HTMLElement, map: ParsedMap, golemsAllowed: boolean) {
  const watched = map.guards.length > 0 || map.hilbert !== null;
  const items = LEGEND.filter((e) => e.present(map, golemsAllowed)).map(
    (e) => `<span class="${e.cls}">${e.ch}</span><code>${e.label}</code>`,
  );
  if (watched) items.push('<span class="seen">&nbsp;</span><code>can be seen</code>');
  el.innerHTML = items.join(' ');
}
