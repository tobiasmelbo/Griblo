import type { LevelDef, Tile, Vec } from './types';

export interface ParsedMap {
  width: number;
  height: number;
  tiles: Tile[][];
  start: Vec;
  gold: Vec[];
  potions: Vec[];
  guards: Vec[];
  crates: Vec[];
  launchers: Vec[];
  hilbert: Vec | null;
}

export function parseMap(level: Pick<LevelDef, 'id' | 'map'>): ParsedMap {
  const height = level.map.length;
  const width = Math.max(...level.map.map((row) => row.length));
  const tiles: Tile[][] = [];
  const gold: Vec[] = [];
  const potions: Vec[] = [];
  const guards: Vec[] = [];
  const crates: Vec[] = [];
  const launchers: Vec[] = [];
  let hilbert: Vec | null = null;
  let start: Vec | null = null;

  for (let y = 0; y < height; y++) {
    const row: Tile[] = [];
    for (let x = 0; x < width; x++) {
      const ch = level.map[y][x] ?? ' ';
      let tile: Tile = 'floor';
      switch (ch) {
        case '#':
        case ' ':
          tile = 'wall';
          break;
        case 'O':
          tile = 'hole';
          break;
        case '+':
          tile = 'door';
          break;
        case 'D':
          tile = 'exit';
          break;
        case 'G':
          start = [x, y];
          break;
        case '$':
          gold.push([x, y]);
          break;
        case 'm':
          potions.push([x, y]);
          break;
        case '!':
          guards.push([x, y]);
          break;
        case '^':
          tile = 'spikes';
          break;
        case 'F':
          tile = 'launcher';
          launchers.push([x, y]);
          break;
        case 'C':
          crates.push([x, y]);
          break;
        case 'H':
          if (hilbert) throw new Error(`Level ${level.id}: there can only be one Hilbert`);
          hilbert = [x, y];
          break;
        case '.':
          break;
        default:
          throw new Error(`Level ${level.id}: unknown map character '${ch}' at ${x},${y}`);
      }
      row.push(tile);
    }
    tiles.push(row);
  }
  if (!start) throw new Error(`Level ${level.id}: map has no Griblo (G)`);
  return { width, height, tiles, start, gold, potions, guards, crates, launchers, hilbert };
}

export const key = (x: number, y: number) => `${x},${y}`;

export const manhattan = (ax: number, ay: number, bx: number, by: number) =>
  Math.abs(ax - bx) + Math.abs(ay - by);

/** The cell(s) a coordinate falls in. Exactly on a border counts as both sides. */
function cells(v: number): number[] {
  const f = Math.floor(v);
  return Math.abs(v - f - 0.5) < 1e-9 ? [f, f + 1] : [Math.round(v)];
}

/**
 * Is the straight line between two squares free of anything opaque?
 * Grazing a corner between a wall and an open square does not block, so the
 * answer is the same in both directions.
 */
export function lineOfSight(
  opaque: (x: number, y: number) => boolean,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): boolean {
  const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 4;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const xs = cells(ax + (bx - ax) * t);
    const ys = cells(ay + (by - ay) * t);
    if (xs.every((x) => ys.every((y) => opaque(x, y)))) return false;
  }
  return true;
}

/** A guard sees a square if it is within `vision` steps and nothing blocks the view. */
export function canSee(
  opaque: (x: number, y: number) => boolean,
  gx: number,
  gy: number,
  vision: number,
  x: number,
  y: number,
): boolean {
  return manhattan(gx, gy, x, y) <= vision && lineOfSight(opaque, gx, gy, x, y);
}
