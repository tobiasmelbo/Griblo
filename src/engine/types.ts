export type Dir = 'up' | 'down' | 'left' | 'right';
export type Vec = [number, number];

export const DIRS: Record<Dir, Vec> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

export function isDir(value: unknown): value is Dir {
  return typeof value === 'string' && value in DIRS;
}

export type Tile = 'floor' | 'wall' | 'hole' | 'door' | 'exit' | 'spikes' | 'launcher';

/** What `look()` and `what_is()` can report about a square. */
export type Sight =
  | Tile
  | 'gold'
  | 'potion'
  | 'guard'
  | 'crate'
  | 'fireball'
  | 'golem'
  | 'griblo'
  | 'hilbert';

export interface GuardDef {
  name: string;
  /** Patrol steps, repeated forever. 'wait' means stand still for a tick. */
  patrol: (Dir | 'wait')[];
  vision: number;
}

/** A fireball launcher (`F`). It fires every `every` ticks, starting at tick `offset`. */
export interface LauncherDef {
  dir: Dir;
  every: number;
  offset?: number;
}

export type FileMode = 'edit' | 'locked';

export interface LevelFile {
  name: string;
  source: string;
  mode: FileMode;
}

export interface LevelDef {
  id: string;
  chapter: number;
  number: number;
  title: string;
  /** Shown in the world window when the level loads. */
  intro: string[];
  /** Shown when the level is won. */
  outro: string[];
  /** Lines the Griblo sticker gives out, in order, when clicked. */
  hints: string[];
  /**
   * ASCII map. `#` wall, `.` floor, `G` Griblo, `$` gold, `O` hole,
   * `!` guard, `m` mana potion, `+` door, `D` exit, `^` spikes, `C` crate,
   * `F` fireball launcher, `H` Hilbert. Spaces count as walls.
   */
  map: string[];
  mana: number;
  actionCap: number;
  potionMana?: number;
  /** Doors (`+`) open when Griblo walks into one with this name. */
  doorName?: string;
  /** One entry per `!` on the map, in reading order. */
  guards?: GuardDef[];
  /** One entry per `F` on the map, in reading order. */
  launchers?: LauncherDef[];
  /** How Hilbert (`H`) moves and how far he sees. */
  hilbert?: GuardDef;
  /** How many golems Griblo may have at once. 0 (the default) means no staff yet. */
  maxGolems?: number;
  /** Mana it costs to summon a golem. Default 3. */
  summonCost?: number;
  /** 'gold' (default): collect all the gold. 'catch': a golem must grab Hilbert. */
  goal?: 'gold' | 'catch';
  /** If true, Griblo must reach `D` after collecting all the gold. */
  needsExit?: boolean;
  files: LevelFile[];
}

export interface GuardSnap {
  id: string;
  name: string;
  x: number;
  y: number;
  vision: number;
}

export interface GolemSnap {
  id: string;
  x: number;
  y: number;
}

export interface FireballSnap {
  x: number;
  y: number;
  dir: Dir;
}

export type LogKind = 'print' | 'event' | 'good' | 'bad';

export interface LogLine {
  kind: LogKind;
  text: string;
}

export type Status = 'running' | 'won' | 'lost';

export type LoseReason = 'fell' | 'caught' | 'mana' | 'bored' | 'spiked' | 'burned' | 'escaped';

export interface Frame {
  tick: number;
  griblo: { x: number; y: number; mana: number; gold: number };
  gold: Vec[];
  potions: Vec[];
  doorsOpen: boolean;
  guards: GuardSnap[];
  hilbert: GuardSnap | null;
  golems: GolemSnap[];
  crates: Vec[];
  fireballs: FireballSnap[];
  /** Holes that a crate has filled in, which now count as floor. */
  filled: Vec[];
  status: Status;
  log: LogLine[];
}

export type ErrorKind = 'syntax' | 'python' | 'protected' | 'private' | 'griblo' | 'timeout';

export interface RunError {
  kind: ErrorKind;
  type: string;
  message: string;
  file?: string;
  line?: number;
}

export interface RunResult {
  frames: Frame[];
  outcome: Status | 'incomplete';
  reason?: LoseReason;
  error?: RunError | null;
  totalGold: number;
}
