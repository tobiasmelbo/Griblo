/**
 * The authoritative rules engine. Python code never touches this state
 * directly: every action and question goes through `call()`, which checks
 * the rules, spends mana and records what happened.
 *
 * One action (by Griblo or a golem) is one tick. After every action the
 * world moves on: guards and Hilbert take a step, fireballs fly, and then
 * the game checks whether Griblo has won or lost.
 */
import { canSee, key, parseMap, type ParsedMap } from './map';
import {
  DIRS,
  isDir,
  type Dir,
  type FireballSnap,
  type Frame,
  type GuardDef,
  type LauncherDef,
  type LevelDef,
  type LogKind,
  type LogLine,
  type LoseReason,
  type RunResult,
  type Sight,
  type Status,
  type Tile,
  type Vec,
} from './types';

interface GuardState extends GuardDef {
  id: string;
  x: number;
  y: number;
  step: number;
}

interface GolemState {
  id: string;
  x: number;
  y: number;
  alive: boolean;
}

interface LauncherState extends LauncherDef {
  x: number;
  y: number;
}

type Reply = { value?: unknown } | { over: Status; reason?: LoseReason } | { error: string };

export const MOVE_COST = 1;
export const DEFAULT_SUMMON_COST = 3;

export class Engine {
  readonly level: LevelDef;
  readonly map: ParsedMap;
  private tiles: Tile[][];
  private tick = 0;
  private actions = 0;
  private gx: number;
  private gy: number;
  private mana: number;
  private goldHeld = 0;
  private gold = new Set<string>();
  private potions = new Set<string>();
  private crates = new Set<string>();
  private filled: Vec[] = [];
  private doorsOpen = false;
  private guards: GuardState[];
  private hilbert: GuardState | null = null;
  private hilbertCaught = false;
  private golems: GolemState[] = [];
  private golemCount = 0;
  private launchers: LauncherState[];
  private fireballs: FireballSnap[] = [];
  private status: Status = 'running';
  private reason?: LoseReason;
  readonly frames: Frame[] = [];

  constructor(level: LevelDef) {
    this.level = level;
    this.map = parseMap(level);
    this.tiles = this.map.tiles.map((row) => [...row]);
    [this.gx, this.gy] = this.map.start;
    this.mana = level.mana;
    for (const [x, y] of this.map.gold) this.gold.add(key(x, y));
    for (const [x, y] of this.map.potions) this.potions.add(key(x, y));
    for (const [x, y] of this.map.crates) this.crates.add(key(x, y));

    const defs = level.guards ?? [];
    if (defs.length !== this.map.guards.length) {
      throw new Error(`Level ${level.id}: ${this.map.guards.length} guards on map but ${defs.length} defined`);
    }
    this.guards = this.map.guards.map(([x, y], i) => ({ ...defs[i], id: `guard${i + 1}`, x, y, step: 0 }));

    const launchers = level.launchers ?? [];
    if (launchers.length !== this.map.launchers.length) {
      throw new Error(`Level ${level.id}: ${this.map.launchers.length} launchers on map but ${launchers.length} defined`);
    }
    this.launchers = this.map.launchers.map(([x, y], i) => ({ ...launchers[i], x, y }));

    if (this.map.hilbert) {
      if (!level.hilbert) throw new Error(`Level ${level.id}: Hilbert is on the map but has no definition`);
      const [x, y] = this.map.hilbert;
      this.hilbert = { ...level.hilbert, id: 'hilbert', x, y, step: 0 };
    }
    this.frames.push(this.snapshot([]));
  }

  get totalGold() {
    return this.map.gold.length;
  }

  // ---------------------------------------------------------------- bridge

  /** Entry point for Python. Takes and returns JSON so nothing live leaks across. */
  call(verb: string, argsJson: string): string {
    let args: unknown[];
    try {
      args = JSON.parse(argsJson);
      if (!Array.isArray(args)) args = [];
    } catch {
      args = [];
    }
    return JSON.stringify(this.dispatch(verb, args));
  }

  /** Text printed by the player's code lands in the most recent frame. */
  log(kind: LogKind, text: string) {
    this.frames[this.frames.length - 1].log.push({ kind, text });
  }

  result(): Pick<RunResult, 'frames' | 'outcome' | 'reason' | 'totalGold'> {
    return {
      frames: this.frames,
      outcome: this.status === 'running' ? 'incomplete' : this.status,
      reason: this.reason,
      totalGold: this.totalGold,
    };
  }

  dispatch(verb: string, args: unknown[]): Reply {
    switch (verb) {
      // ---- queries (free, no tick) ----
      case 'position': {
        const pos = this.positionOf(String(args[0]));
        return pos ? { value: pos } : { error: `There's nobody called '${args[0]}' here.` };
      }
      case 'mana':
        return { value: this.mana };
      case 'gold':
        return { value: this.goldHeld };
      case 'gold_left':
        return { value: this.gold.size };
      case 'guards':
        return { value: this.guards.map((g) => g.id) };
      case 'has_hilbert':
        return { value: this.hilbert !== null && !this.hilbertCaught };
      case 'guard_name':
      case 'guard_vision':
      case 'guard_next': {
        const g = this.guard(String(args[0]));
        if (!g) return { error: `There's no guard called '${args[0]}'.` };
        if (verb === 'guard_name') return { value: g.name };
        if (verb === 'guard_vision') return { value: g.vision };
        return { value: this.peekGuard(g) };
      }
      case 'guard_sees': {
        const g = this.guard(String(args[0]));
        if (!g) return { error: `There's no guard called '${args[0]}'.` };
        const sq = square(args[1], args[2]);
        if (!sq) return { error: BAD_SQUARE };
        const [px, py] = args[3] ? this.peekGuard(g) : [g.x, g.y];
        return { value: this.sees(px, py, g.vision, sq[0], sq[1]) };
      }
      case 'look': {
        if (!isDir(args[0])) return { error: badDir(args[0]) };
        const who = String(args[1] ?? 'griblo');
        const pos = this.positionOf(who);
        if (!pos) return { error: gone(who) };
        const [dx, dy] = DIRS[args[0]];
        return { value: this.sightAt(pos[0] + dx, pos[1] + dy) };
      }
      case 'what_is': {
        const sq = square(args[0], args[1]);
        if (!sq) return { error: BAD_SQUARE };
        return { value: this.sightAt(sq[0], sq[1]) };
      }
      case 'size':
        return { value: [this.map.width, this.map.height] };
      case 'fireballs':
        return { value: this.fireballs.map((f) => [f.x, f.y]) };
      case 'will_hit': {
        const sq = square(args[0], args[1]);
        if (!sq) return { error: BAD_SQUARE };
        // A fireball is on it now (stepping there walks into it), or one flies onto it this tick.
        const hot = this.fireballAt(sq[0], sq[1]) || this.nextFireballs(this.tick + 1).some((f) => f.x === sq[0] && f.y === sq[1]);
        return { value: hot };
      }
      case 'golem_alive':
        return { value: this.golem(String(args[0]))?.alive ?? false };
    }

    // ---- actions (take a tick) ----
    if (this.status !== 'running') return { over: this.status, reason: this.reason };
    switch (verb) {
      case 'move':
        if (!isDir(args[0])) return { error: badDir(args[0]) };
        return this.move(args[0], String(args[1] ?? ''));
      case 'wait':
        return this.act(() => [{ kind: 'event', text: `${args[0] ? 'The golem' : 'Griblo'} waits.` }]);
      case 'summon':
        if (!isDir(args[0])) return { error: badDir(args[0]) };
        return this.summon(args[0]);
      case 'golem_move': {
        const g = this.golem(String(args[0]));
        if (!g?.alive) return { error: gone(String(args[0])) };
        if (!isDir(args[1])) return { error: badDir(args[1]) };
        return this.act(() => this.moveGolem(g, args[1] as Dir));
      }
      case 'golem_dismiss': {
        const g = this.golem(String(args[0]));
        if (!g?.alive) return { error: gone(String(args[0])) };
        return this.act(() => {
          g.alive = false;
          return [{ kind: 'event', text: 'The golem crumbles back into the floor.' }];
        });
      }
      default:
        return { error: `Griblo doesn't know how to '${verb}'.` };
    }
  }

  // --------------------------------------------------------------- actions

  private move(dir: Dir, name: string): Reply {
    if (this.mana < MOVE_COST) return this.lose('mana', [{ kind: 'bad', text: 'Griblo is out of mana.' }]);
    return this.act(() => {
      this.mana -= MOVE_COST;
      const [dx, dy] = DIRS[dir];
      const nx = this.gx + dx;
      const ny = this.gy + dy;
      const events: LogLine[] = [];
      if (this.tileAt(nx, ny) === 'door' && !this.doorsOpen) {
        const allowed = this.level.doorName;
        if (allowed && name.trim().toLowerCase() === allowed.toLowerCase()) {
          this.doorsOpen = true;
          events.push({ kind: 'good', text: `The door reads the name "${name.trim()}" and swings open.` });
        } else {
          return [{ kind: 'event', text: `The door stays shut. It only opens for ${allowed ?? 'nobody'}.` }];
        }
      }
      if (this.crates.has(key(nx, ny))) {
        return [{ kind: 'event', text: 'Griblo pushes the crate. It does not move. Too heavy - a golem could do it.' }];
      }
      const blocker = this.entityAt(nx, ny);
      if (blocker === 'golem') return [{ kind: 'event', text: 'Bonk! A golem is in the way.' }];
      if (blocker) return [{ kind: 'event', text: `Bonk! The ${blocker === 'hilbert' ? 'thief' : 'guard'} is in the way.` }];
      if (!this.walkable(nx, ny)) {
        return [{ kind: 'event', text: 'Bonk! Griblo walks into a wall.' }];
      }
      this.gx = nx;
      this.gy = ny;
      const k = key(nx, ny);
      if (this.gold.delete(k)) {
        this.goldHeld++;
        events.push({ kind: 'good', text: 'Griblo grabs a pouch of gold!' });
      }
      if (this.potions.delete(k)) {
        const amount = this.level.potionMana ?? 5;
        this.mana += amount;
        events.push({ kind: 'good', text: `Griblo drinks a mana potion. +${amount} mana.` });
      }
      const tile = this.tileAt(nx, ny);
      if (tile === 'hole') {
        this.endWith('lost', 'fell');
        events.push({ kind: 'bad', text: 'Griblo falls down a hole!' });
      } else if (tile === 'spikes') {
        this.endWith('lost', 'spiked');
        events.push({ kind: 'bad', text: 'Ouch! Griblo steps on the spikes.' });
      } else if (this.fireballAt(nx, ny)) {
        this.endWith('lost', 'burned');
        events.push({ kind: 'bad', text: 'Griblo walks right into a fireball!' });
      }
      return events;
    });
  }

  private summon(dir: Dir): Reply {
    const max = this.level.maxGolems ?? 0;
    const cost = this.level.summonCost ?? DEFAULT_SUMMON_COST;
    if (max === 0) return { error: "Griblo has no staff yet, so he can't summon golems." };
    if (this.golems.filter((g) => g.alive).length >= max) {
      return { error: `Griblo can only keep ${max} golem${max === 1 ? '' : 's'} going at once.` };
    }
    if (this.mana < cost) return { error: `Summoning a golem costs ${cost} mana. Griblo only has ${this.mana}.` };
    const [dx, dy] = DIRS[dir];
    const x = this.gx + dx;
    const y = this.gy + dy;
    if (!this.freeForGolem(x, y)) return { error: `There's no room for a golem ${dir} of Griblo.` };
    const id = `golem${++this.golemCount}`;
    const reply = this.act(() => {
      this.mana -= cost;
      this.golems.push({ id, x, y, alive: true });
      this.fireballs = this.fireballs.filter((f) => f.x !== x || f.y !== y);
      return [{ kind: 'good', text: `Griblo waves his staff. A golem rises from the floor! (-${cost} mana)` }];
    });
    return 'value' in reply ? { value: id } : reply;
  }

  private moveGolem(g: GolemState, dir: Dir): LogLine[] {
    const [dx, dy] = DIRS[dir];
    const nx = g.x + dx;
    const ny = g.y + dy;
    const k = key(nx, ny);
    const who = this.entityAt(nx, ny);
    if (who === 'hilbert') {
      if (this.level.goal !== 'catch') return [{ kind: 'event', text: 'Hilbert dodges the golem. Not yet...' }];
      this.hilbertCaught = true;
      g.x = nx;
      g.y = ny;
      return [{ kind: 'good', text: 'The golem grabs Hilbert the Hat-Thief! He is not going anywhere.' }];
    }
    if (who) return [{ kind: 'event', text: `Bonk! The golem walks into ${who === 'griblo' ? 'Griblo' : `the ${who}`}.` }];
    if (this.crates.has(k)) {
      const bx = nx + dx;
      const by = ny + dy;
      if (this.tileAt(bx, by) === 'hole' && !this.crates.has(key(bx, by)) && !this.entityAt(bx, by)) {
        this.crates.delete(k);
        this.tiles[by][bx] = 'floor';
        this.filled.push([bx, by]);
        g.x = nx;
        g.y = ny;
        return [{ kind: 'event', text: 'The golem pushes the crate into the hole. Thud! The hole is filled.' }];
      }
      if (!this.freeForCrate(bx, by)) return [{ kind: 'event', text: 'The golem pushes, but the crate will not budge.' }];
      this.crates.delete(k);
      this.crates.add(key(bx, by));
      this.fireballs = this.fireballs.filter((f) => f.x !== bx || f.y !== by);
      g.x = nx;
      g.y = ny;
      return [{ kind: 'event', text: 'The golem pushes the crate.' }];
    }
    const tile = this.tileAt(nx, ny);
    if (tile === 'wall' || tile === 'launcher' || (tile === 'door' && !this.doorsOpen)) {
      return [{ kind: 'event', text: 'Bonk! The golem walks into a wall.' }];
    }
    g.x = nx;
    g.y = ny;
    if (tile === 'hole') {
      g.alive = false;
      return [{ kind: 'bad', text: 'The golem falls down a hole and crumbles.' }];
    }
    if (this.fireballAt(nx, ny)) {
      this.fireballs = this.fireballs.filter((f) => f.x !== nx || f.y !== ny);
      return [{ kind: 'event', text: 'The golem swallows a fireball. Fssst.' }];
    }
    return [];
  }

  /** Runs one tick: the action, then the world, then the checks. */
  private act(action: () => LogLine[]): Reply {
    this.actions++;
    if (this.actions > this.level.actionCap) {
      return this.lose('bored', [{ kind: 'bad', text: 'Too many actions - Griblo gives up.' }]);
    }
    this.tick++;
    const events = action();
    if (this.status === 'running') {
      for (const g of this.guards) [g.x, g.y] = this.advanceGuard(g);
      if (this.hilbert && !this.hilbertCaught) [this.hilbert.x, this.hilbert.y] = this.advanceGuard(this.hilbert);
      this.fireballs = this.nextFireballs(this.tick);
      events.push(...this.checks());
    }
    this.frames.push(this.snapshot(events));
    return this.status === 'running' ? { value: true } : { over: this.status, reason: this.reason };
  }

  private checks(): LogLine[] {
    if (this.fireballAt(this.gx, this.gy)) {
      this.endWith('lost', 'burned');
      return [{ kind: 'bad', text: 'A fireball hits Griblo!' }];
    }
    const spotter = this.guards.find((g) => this.sees(g.x, g.y, g.vision, this.gx, this.gy));
    if (spotter) {
      this.endWith('lost', 'caught');
      return [{ kind: 'bad', text: `${spotter.name} the guard spots Griblo!` }];
    }
    const h = this.hilbert;
    if (h && !this.hilbertCaught && this.sees(h.x, h.y, h.vision, this.gx, this.gy)) {
      this.endWith('lost', 'escaped');
      return [{ kind: 'bad', text: 'Hilbert spots Griblo, laughs, and runs off with the hat!' }];
    }
    if ((this.level.goal ?? 'gold') === 'catch') {
      if (this.hilbertCaught) {
        this.endWith('won');
        return [{ kind: 'good', text: 'Hilbert is caught! Level complete.' }];
      }
      return [];
    }
    if (this.gold.size === 0 && (!this.level.needsExit || this.tileAt(this.gx, this.gy) === 'exit')) {
      this.endWith('won');
      return [
        {
          kind: 'good',
          text: this.level.needsExit ? 'Griblo escapes with all the gold! Level complete.' : "All the gold is Griblo's! Level complete.",
        },
      ];
    }
    return [];
  }

  private lose(reason: LoseReason, events: LogLine[]): Reply {
    this.endWith('lost', reason);
    this.frames.push(this.snapshot(events));
    return { over: this.status, reason };
  }

  private endWith(status: Status, reason?: LoseReason) {
    this.status = status;
    this.reason = reason;
  }

  // ---------------------------------------------------------------- guards

  private guard(id: string) {
    if (id === 'hilbert') return this.hilbertCaught ? undefined : (this.hilbert ?? undefined);
    return this.guards.find((g) => g.id === id);
  }

  private golem(id: string) {
    return this.golems.find((g) => g.id === id);
  }

  private peekGuard(g: GuardState): Vec {
    const step = g.patrol[g.step % g.patrol.length];
    if (!step || step === 'wait') return [g.x, g.y];
    const [dx, dy] = DIRS[step];
    const nx = g.x + dx;
    const ny = g.y + dy;
    const tile = this.tileAt(nx, ny);
    const blocked =
      !this.walkable(nx, ny) ||
      tile === 'hole' ||
      tile === 'spikes' ||
      this.crates.has(key(nx, ny)) ||
      this.golems.some((o) => o.alive && o.x === nx && o.y === ny);
    return blocked ? [g.x, g.y] : [nx, ny];
  }

  private advanceGuard(g: GuardState): Vec {
    const next = this.peekGuard(g);
    g.step++;
    return next;
  }

  // ------------------------------------------------------------- fireballs

  private fireballAt(x: number, y: number) {
    return this.fireballs.some((f) => f.x === x && f.y === y);
  }

  /** Stops a fireball: walls, launchers, closed doors, crates and golems. */
  private stopsFire(x: number, y: number) {
    const t = this.tileAt(x, y);
    return (
      t === 'wall' ||
      t === 'launcher' ||
      (t === 'door' && !this.doorsOpen) ||
      this.crates.has(key(x, y)) ||
      this.golems.some((g) => g.alive && g.x === x && g.y === y)
    );
  }

  /** Where the fireballs will be after the world moves on to tick `t`. */
  private nextFireballs(t: number): FireballSnap[] {
    const next: FireballSnap[] = [];
    for (const f of this.fireballs) {
      const [dx, dy] = DIRS[f.dir];
      if (!this.stopsFire(f.x + dx, f.y + dy)) next.push({ ...f, x: f.x + dx, y: f.y + dy });
    }
    for (const l of this.launchers) {
      if ((t - (l.offset ?? 0)) % l.every !== 0 || t < (l.offset ?? 0)) continue;
      const [dx, dy] = DIRS[l.dir];
      if (!this.stopsFire(l.x + dx, l.y + dy)) next.push({ x: l.x + dx, y: l.y + dy, dir: l.dir });
    }
    return next;
  }

  // ------------------------------------------------------------------ world

  private positionOf(id: string): Vec | null {
    if (id === 'griblo') return [this.gx, this.gy];
    const golem = this.golem(id);
    if (golem) return golem.alive ? [golem.x, golem.y] : null;
    const g = this.guard(id);
    return g ? [g.x, g.y] : null;
  }

  private tileAt(x: number, y: number): Tile {
    return this.tiles[y]?.[x] ?? 'wall';
  }

  private entityAt(x: number, y: number): 'griblo' | 'golem' | 'guard' | 'hilbert' | null {
    if (this.gx === x && this.gy === y) return 'griblo';
    if (this.golems.some((g) => g.alive && g.x === x && g.y === y)) return 'golem';
    if (this.guards.some((g) => g.x === x && g.y === y)) return 'guard';
    if (this.hilbert && !this.hilbertCaught && this.hilbert.x === x && this.hilbert.y === y) return 'hilbert';
    return null;
  }

  private freeForGolem(x: number, y: number) {
    const t = this.tileAt(x, y);
    return (t === 'floor' || t === 'spikes' || t === 'exit') && !this.crates.has(key(x, y)) && !this.entityAt(x, y);
  }

  private freeForCrate(x: number, y: number) {
    const k = key(x, y);
    return this.freeForGolem(x, y) && !this.gold.has(k) && !this.potions.has(k);
  }

  /** Walls, closed doors, launchers, crates and golems block a guard's view. */
  private opaque = (x: number, y: number) => {
    const t = this.tileAt(x, y);
    return (
      t === 'wall' ||
      t === 'launcher' ||
      (t === 'door' && !this.doorsOpen) ||
      this.crates.has(key(x, y)) ||
      this.golems.some((g) => g.alive && g.x === x && g.y === y)
    );
  };

  private sees(gx: number, gy: number, vision: number, x: number, y: number) {
    return canSee(this.opaque, gx, gy, vision, x, y);
  }

  private walkable(x: number, y: number) {
    const t = this.tileAt(x, y);
    return t !== 'wall' && t !== 'launcher' && (t !== 'door' || this.doorsOpen);
  }

  private sightAt(x: number, y: number): Sight {
    const who = this.entityAt(x, y);
    if (who) return who;
    const k = key(x, y);
    if (this.crates.has(k)) return 'crate';
    if (this.fireballAt(x, y)) return 'fireball';
    if (this.gold.has(k)) return 'gold';
    if (this.potions.has(k)) return 'potion';
    const t = this.tileAt(x, y);
    if (t === 'door' && this.doorsOpen) return 'floor';
    return t;
  }

  private snapshot(log: LogLine[]): Frame {
    const unkey = (k: string) => k.split(',').map(Number) as Vec;
    const h = this.hilbert;
    return {
      tick: this.tick,
      griblo: { x: this.gx, y: this.gy, mana: this.mana, gold: this.goldHeld },
      gold: [...this.gold].map(unkey),
      potions: [...this.potions].map(unkey),
      doorsOpen: this.doorsOpen,
      guards: this.guards.map((g) => ({ id: g.id, name: g.name, x: g.x, y: g.y, vision: g.vision })),
      hilbert: h && !this.hilbertCaught ? { id: h.id, name: h.name, x: h.x, y: h.y, vision: h.vision } : null,
      golems: this.golems.filter((g) => g.alive).map((g) => ({ id: g.id, x: g.x, y: g.y })),
      crates: [...this.crates].map(unkey),
      fireballs: this.fireballs.map((f) => ({ ...f })),
      filled: this.filled.map(([x, y]) => [x, y] as Vec),
      status: this.status,
      log,
    };
  }
}

const BAD_SQUARE = 'A square is an (x, y) pair of whole numbers.';

function square(x: unknown, y: unknown): Vec | null {
  const nx = Number(x);
  const ny = Number(y);
  return Number.isInteger(nx) && Number.isInteger(ny) ? [nx, ny] : null;
}

function gone(id: string) {
  return id.startsWith('golem') ? 'That golem is gone. Summon a new one.' : `There's nobody called '${id}' here.`;
}

function badDir(value: unknown) {
  return `Griblo doesn't know which way '${value}' is. Try "up", "down", "left" or "right".`;
}
