/**
 * Chapter 1 - The Sewers. Griblo has his staff and goes after Hilbert the
 * Hat-Thief. New: golems, crates, spikes, fireballs, and Hilbert himself.
 */
import type { Dir, GuardDef, LevelDef, LevelFile } from '../engine/types';
import { LIB_FILES } from '../sim/files';

const lib = (name: string): LevelFile => ({ name, source: LIB_FILES[name], mode: 'locked' });
const main = (source: string): LevelFile => ({ name: 'main.py', source: source.trimStart(), mode: 'edit' });
const steps = (dir: Dir, n: number): GuardDef['patrol'] => Array<Dir>(n).fill(dir);

// ---------------------------------------------------------------------------
const helpingHand: LevelDef = {
  id: 'ch1-01',
  chapter: 1,
  number: 1,
  title: 'A Helping Hand',
  intro: [
    'Down in the sewers, Griblo follows the trail of Hilbert the Hat-Thief.',
    'A crate blocks the way, and there is a hole behind it. Griblo is far too weak to push it.',
    'But his new staff can summon a GOLEM. Golems are strong.',
  ],
  outro: ['Griblo pats the golem on the head. It does not notice. It is made of stone.'],
  hints: [
    'golem = griblo.summon("right") makes a golem on the square to my right. It costs 3 mana.',
    'golem.move("right") moves the golem. If a crate is in the way, the golem pushes it.',
    'A crate pushed into a hole fills the hole. Then it is just floor.',
    'After the push, the golem is standing in my way! Move it aside: there is a gap below it.',
  ],
  map: [
    '#########', //
    '#G.CO..$#',
    '###.#####',
    '#########',
  ],
  mana: 10,
  actionCap: 40,
  maxGolems: 1,
  files: [
    main(`
from griblo import Golem, Griblo

griblo = Griblo()
golem: Golem = griblo.summon("right")
golem.move("right")
# TODO: the golem is in Griblo's way now...

while griblo.look("right") != "wall":
    griblo.move("right")
`),
    lib('griblo.py'),
    lib('golem.py'),
  ],
};

// ---------------------------------------------------------------------------
const spikeWalk: LevelDef = {
  id: 'ch1-02',
  chapter: 1,
  number: 2,
  title: 'Spike Walk',
  intro: [
    'Another hole. The crate that could fill it sits on the far side of a floor full of spikes.',
    'Griblo would never make it across. A golem would not even notice.',
  ],
  outro: ['The golem walked over the spikes like they were carpet.'],
  hints: [
    'Spikes (^) hurt me, but not golems.',
    'Summon the golem down, then walk it along the spikes to just under the crate.',
    'A for loop works for golems too: for _ in range(5): golem.move("right")',
    'Pushing the crate up puts it in the hole.',
  ],
  map: [
    '###########',
    '#G....O..$#',
    '#.####C####',
    '#^^^^^^^^^#',
    '###########',
  ],
  mana: 12,
  actionCap: 60,
  maxGolems: 1,
  files: [
    main(`
from griblo import Golem, Griblo

griblo = Griblo()
golem: Golem = griblo.summon("down")
golem.move("down")
# TODO: walk the golem over to the crate and push it into the hole.

while griblo.look("right") != "wall":
    griblo.move("right")
`),
    lib('griblo.py'),
    lib('golem.py'),
  ],
};

// ---------------------------------------------------------------------------
const fireInTheHole: LevelDef = {
  id: 'ch1-03',
  chapter: 1,
  number: 3,
  title: 'Fire in the Hole',
  intro: [
    'Fireball launchers (F) in the ceiling spit fire down into the tunnel every few ticks.',
    'Fireballs fly one square per tick until they hit a wall.',
  ],
  outro: ['Not even singed. Griblo blows on his fingers anyway, to look cool.'],
  hints: [
    'level.will_hit(square) says if a fireball would hit me if I stepped onto that square now.',
    'It works just like guard.would_see() did in the warehouse.',
    'The square to my right is (griblo.x() + 1, griblo.y()).',
    'While it will hit, griblo.wait(). Then step.',
  ],
  map: [
    '###F###F###',
    '###.###.###',
    '#G.......$#',
    '###.###.###',
    '###########',
  ],
  mana: 10,
  actionCap: 60,
  launchers: [
    { dir: 'down', every: 4, offset: 0 },
    { dir: 'down', every: 3, offset: 2 },
  ],
  files: [
    main(`
from griblo import Griblo, level

griblo = Griblo()

while griblo.look("right") != "wall":
    next_square = (griblo.x() + 1, griblo.y())
    # TODO: wait while a fireball would hit that square.
    griblo.move("right")
`),
    lib('griblo.py'),
    lib('world.py'),
  ],
};

// ---------------------------------------------------------------------------
const shield: LevelDef = {
  id: 'ch1-04',
  chapter: 1,
  number: 4,
  title: 'Stone Shield',
  intro: [
    'A launcher at the end of this tunnel fires straight down it, again and again.',
    'There is no gap to wait for. But fireballs stop when they hit a golem...',
  ],
  outro: ['The golem ate eleven fireballs and did not even burp.'],
  hints: [
    'A golem stops fireballs. Walk one in front of me like a shield.',
    'Move the golem first, all the way along. Then I follow behind it.',
    'The gold is in a gap below the tunnel. Park the golem just past that gap.',
  ],
  map: [
    '##########', //
    '#G.......F',
    '######$###',
    '##########',
  ],
  mana: 10,
  actionCap: 60,
  maxGolems: 1,
  launchers: [{ dir: 'left', every: 2 }],
  files: [
    main(`
from griblo import Griblo

griblo = Griblo()

# TODO: summon a golem and use it as a shield.

for _ in range(5):
    griblo.move("right")
griblo.move("down")
`),
    lib('griblo.py'),
    lib('golem.py'),
  ],
};

// ---------------------------------------------------------------------------
const stoneFriends: LevelDef = {
  id: 'ch1-05',
  chapter: 1,
  number: 5,
  title: 'A Better Golem',
  intro: [
    'Two holes, two crates and a lot of spikes.',
    'Walking the golem one step at a time is getting old. Time to make a better kind of golem.',
  ],
  outro: ['WalkingGolem: everything a Golem can do, plus walk(). Inheritance works on stone too.'],
  hints: [
    'class WalkingGolem(Golem): works just like WalkingGriblo did in the warehouse.',
    'Golem("down") summons a golem below me. So super().__init__(direction) summons yours.',
    'walk(direction, steps) needs a for loop and self.move(direction).',
    'Each crate needs pushing up into the hole above it.',
  ],
  map: [
    '#############',
    '#G...O...O.$#',
    '#.###C###C###',
    '#^^^^^^^^^^^#',
    '#############',
  ],
  mana: 14,
  actionCap: 80,
  maxGolems: 1,
  files: [
    main(`
from griblo import Golem, Griblo


class WalkingGolem(Golem):
    def __init__(self, direction: str) -> None:
        super().__init__(direction)

    def walk(self, direction: str, steps: int) -> None:
        # TODO: move in that direction, steps times.
        pass


griblo = Griblo()
golem = WalkingGolem("down")
golem.walk("down", 1)
golem.walk("right", 4)
golem.walk("up", 1)
# ...and the second crate!

while griblo.look("right") != "wall":
    griblo.move("right")
`),
    lib('griblo.py'),
    lib('golem.py'),
  ],
};

// ---------------------------------------------------------------------------
const twoGolems: LevelDef = {
  id: 'ch1-06',
  chapter: 1,
  number: 6,
  title: 'Two Golems',
  intro: [
    'Two launchers, two streams of fire, and the gold beyond both.',
    'The staff is warming up: Griblo can keep two golems going now.',
  ],
  outro: ['Two golems, two plugged launchers. Griblo strolls through like he owns the place.'],
  hints: [
    'A golem standing in the little gap under a launcher plugs it for good.',
    'One golem can only plug one launcher. So summon a second one when you need it.',
    'You can summon a golem right onto a square with fire - it swallows the fireball.',
    'Give each golem its own name: first = griblo.summon(...), second = griblo.summon(...)',
  ],
  map: [
    '####F###F###',
    '####.###.###',
    '#G........$#',
    '############',
  ],
  mana: 16,
  actionCap: 80,
  maxGolems: 2,
  launchers: [
    { dir: 'down', every: 1 },
    { dir: 'down', every: 1 },
  ],
  files: [
    main(`
from griblo import Golem, Griblo

griblo = Griblo()

first: Golem = griblo.summon("right")
first.move("right")
first.move("right")
first.move("up")

# TODO: the second launcher needs a golem too.

while griblo.look("right") != "wall":
    griblo.move("right")
`),
    lib('griblo.py'),
    lib('golem.py'),
  ],
};

// ---------------------------------------------------------------------------
const longDrain: LevelDef = {
  id: 'ch1-07',
  chapter: 1,
  number: 7,
  title: 'The Long Drain',
  intro: [
    'A winding drain full of spikes leads to the crate that can fill the hole.',
    'Steering a golem around every corner by hand? No thank you. Griblo wants a golem that finds its own way.',
  ],
  outro: ['AutoGolem: a Golem that knows how to follow a corridor. Griblo only had to teach it once.'],
  hints: [
    'Remember the winding corridor in the warehouse? Try every direction, but never the one you came from.',
    'Inside the class, the golem is self: self.look(direction) and self.move(direction).',
    'self.came_from remembers where the golem came from. After a step, update it with OPPOSITE[direction].',
    'level.what_is(HOLE) tells you what is on the hole square. Keep stepping while it is still "hole".',
  ],
  map: [
    '#############',
    '#G.....O...$#',
    '#.#####C#####',
    '#^#####^^^^^#',
    '#^#########^#',
    '#^^^^^^^^^^^#',
    '#############',
  ],
  mana: 14,
  actionCap: 120,
  maxGolems: 1,
  files: [
    main(`
from griblo import Golem, Griblo, level

OPPOSITE: dict[str, str] = {"up": "down", "down": "up", "left": "right", "right": "left"}
HOLE: tuple[int, int] = (7, 1)


class AutoGolem(Golem):
    """A golem that can follow a corridor all by itself."""

    def __init__(self, direction: str) -> None:
        super().__init__(direction)
        # The golem rises next to Griblo, so it "came from" Griblo's side.
        self.came_from: str = OPPOSITE[direction]

    def step_along(self) -> None:
        """Take one step along the corridor, without turning back."""
        # TODO
        pass


griblo = Griblo()
golem = AutoGolem("down")
# TODO: let the golem find its own way until the hole is filled.

while griblo.look("right") != "wall":
    griblo.move("right")
`),
    lib('griblo.py'),
    lib('golem.py'),
    lib('world.py'),
  ],
};

// ---------------------------------------------------------------------------
const lookout: LevelDef = {
  id: 'ch1-08',
  chapter: 1,
  number: 8,
  title: "Hilbert's Lookout",
  intro: [
    'Hilbert must be close. He has paid a guard to keep watch from a ledge above the tunnel.',
    'The guard looks down through the gaps. If he sees Griblo, he will raise the alarm.',
    'And the tunnel below has a launcher in it, too.',
  ],
  outro: ["The guard never noticed a thing. Griblo is right on Hilbert's trail now."],
  hints: [
    'level.guards() gives you a list of the guards. There is only one here: level.guards()[0].',
    'guard.would_see(square) works just like in the warehouse.',
    'Write is_safe(square): safe if no fireball will hit it AND the guard would not see it.',
    'Then: if is_safe(next_square), move. Otherwise, wait.',
    "Guards can't see through golems. They can't walk through them, either...",
  ],
  map: [
    '#############',
    '#!..........#',
    '###.####.####',
    '#G.........$#',
    '#####F#######',
  ],
  mana: 15,
  actionCap: 80,
  maxGolems: 1,
  launchers: [{ dir: 'up', every: 3, offset: 1 }],
  guards: [{ name: 'Gunther', vision: 2, patrol: [...steps('right', 10), ...steps('left', 10)] }],
  files: [
    main(`
from griblo import Griblo, Guard, level

griblo = Griblo()
guard: Guard = level.guards()[0]


def is_safe(square: tuple[int, int]) -> bool:
    # TODO: not safe if a fireball will hit it, or if the guard would see it.
    return True


while griblo.look("right") != "wall":
    next_square = (griblo.x() + 1, griblo.y())
    if is_safe(next_square):
        griblo.move("right")
    else:
        griblo.wait()
`),
    lib('griblo.py'),
    lib('guard.py'),
    lib('golem.py'),
    lib('world.py'),
  ],
};

// ---------------------------------------------------------------------------
const barricade: LevelDef = {
  id: 'ch1-09',
  chapter: 1,
  number: 9,
  title: 'The Barricade',
  intro: [
    'Hilbert ran this way. A launcher guards the tunnel, and there is a hole in the floor.',
  ],
  outro: ['A crate makes a fine wall. Fireballs think so too.'],
  hints: [
    'Crates stop fireballs, just like golems do.',
    'Push one crate into the hole, and the other one in front of the launcher.',
    'Stay in your nook until the launcher is blocked! Fire flies all the way along the tunnel.',
    'Some fireballs may still be flying when you step out. level.will_hit() helps.',
    'The WalkingGolem class from A Better Golem would be handy here. Copy it over.',
  ],
  map: [
    '############',
    '#....O..$.F#',
    '#G###C###C##',
    '#^^^^^^^^^##',
    '############',
  ],
  mana: 12,
  actionCap: 100,
  maxGolems: 1,
  launchers: [{ dir: 'left', every: 2 }],
  files: [
    main(`
from griblo import Golem, Griblo, level

griblo = Griblo()
golem: Golem = griblo.summon("down")

# TODO: one crate into the hole, one in front of the launcher.

griblo.move("up")
while griblo.look("right") != "wall":
    griblo.move("right")
`),
    lib('griblo.py'),
    lib('golem.py'),
    lib('world.py'),
  ],
};

// ---------------------------------------------------------------------------
const hatThief: LevelDef = {
  id: 'ch1-10',
  chapter: 1,
  number: 10,
  title: 'Hilbert the Hat-Thief',
  intro: [
    "Hilbert's hideout. He paces up and down his hall, still wearing Griblo's hat and robe.",
    'A hole blocks the way in. Griblo must not be seen. Catch Hilbert by walking into him with a golem.',
  ],
  outro: [
    'The golem holds Hilbert upside down until the hat, the robe and three socks fall out.',
    'Griblo puts on his robe and his hat. He is a proper wizard again.',
    'In Hilbert\'s pockets: a map of the ASTRAL BANK, with a big X on the vault. Chapter 1 complete!',
  ],
  hints: [
    'Hilbert is a kind of Guard (open hilbert.py), so hilbert.position() and hilbert.would_see() work.',
    'First fill the hole: walk the golem along the spikes and push the crate up.',
    'Then walk the golem into the hall. Hilbert cannot walk through a golem - he gets stuck.',
    'When Hilbert is right next to the golem, move the golem into him.',
    'Compare hilbert.position() with the squares next to the golem: (golem.x() + dx, golem.y() + dy).',
    'STEPS.items() gives you each direction together with its (dx, dy).',
  ],
  map: [
    '#############',
    '#H..........#',
    '######O######',
    '#G....C.....#',
    '#^^^^^^^^^^^#',
    '#############',
  ],
  mana: 6,
  actionCap: 150,
  maxGolems: 1,
  goal: 'catch',
  hilbert: { name: 'Hilbert', vision: 3, patrol: [...steps('right', 10), ...steps('left', 10)] },
  files: [
    main(`
from griblo import Golem, Griblo, Hilbert, level

STEPS: dict[str, tuple[int, int]] = {
    "up": (0, -1),
    "down": (0, 1),
    "left": (-1, 0),
    "right": (1, 0),
}

griblo = Griblo()
golem: Golem = griblo.summon("down")

# TODO: catch Hilbert.

hilbert: Hilbert = level.hilbert()
while level.hilbert() is not None:
    golem.wait()
`),
    lib('griblo.py'),
    lib('golem.py'),
    lib('hilbert.py'),
    lib('guard.py'),
    lib('world.py'),
  ],
};

export const CHAPTER_1: LevelDef[] = [
  helpingHand,
  spikeWalk,
  fireInTheHole,
  shield,
  stoneFriends,
  twoGolems,
  longDrain,
  lookout,
  barricade,
  hatThief,
];
