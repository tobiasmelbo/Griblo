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
    'level.will_burn(square) says if a fireball will be on that square after the next tick.',
    'It works just like guard.would_see() did in the warehouse.',
    'The square to my right is (griblo.x() + 1, griblo.y()).',
    'If it will burn, griblo.wait(). Otherwise, step.',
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
    # TODO: wait while that square will burn.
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
    'Griblo still remembers how he found his way through the winding corridor in the warehouse.',
  ],
  outro: ['One function, two walkers. Griblo and the golem both know how to follow a corridor now.'],
  hints: [
    'step_along() only works for Griblo, because it uses griblo.look() and griblo.move().',
    'Give it a parameter: def step_along(walker, came_from). Then use walker.look() and walker.move().',
    'Golems and Griblo both have look() and move(), so step_along(golem, ...) just works.',
    'level.what_is(HOLE) tells you what is on the hole square. Keep going while it is still "hole".',
    'The golem starts below me, so it "came from" up.',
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

griblo = Griblo()


def step_along(came_from: str) -> str:
    """Take one step along a corridor. Returns where we came from."""
    for direction in ["up", "down", "left", "right"]:
        if direction != came_from and griblo.look(direction) != "wall":
            griblo.move(direction)
            return OPPOSITE[direction]
    return came_from


golem: Golem = griblo.summon("down")
came_from = "up"
# TODO: make step_along() work for the golem, and walk it until the hole is filled.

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
    'THERE he is! Hilbert the Hat-Thief, pacing along a ledge, wearing Griblo\'s hat.',
    'He keeps watch through the gaps. If he sees Griblo, he will run.',
    'And the tunnel below has a launcher in it, too.',
  ],
  outro: ['Hilbert never looked down. Griblo is right behind him now.'],
  hints: [
    'level.hilbert() gives you Hilbert. Open hilbert.py: Hilbert is a kind of Guard!',
    'So hilbert.would_see(square) works, just like for guards.',
    'Write is_safe(square): safe if it will not burn AND Hilbert would not see it.',
    'Then: if is_safe(next_square), move. Otherwise, wait.',
  ],
  map: [
    '#############',
    '#H..........#',
    '###.####.####',
    '#G.........$#',
    '#####F#######',
  ],
  mana: 12,
  actionCap: 80,
  launchers: [{ dir: 'up', every: 3, offset: 1 }],
  hilbert: { name: 'Hilbert', vision: 2, patrol: [...steps('right', 10), ...steps('left', 10)] },
  files: [
    main(`
from griblo import Griblo, Hilbert, level

griblo = Griblo()
hilbert: Hilbert = level.hilbert()


def is_safe(square: tuple[int, int]) -> bool:
    # TODO: not safe if it will burn, or if Hilbert would see it.
    return True


while griblo.look("right") != "wall":
    next_square = (griblo.x() + 1, griblo.y())
    if is_safe(next_square):
        griblo.move("right")
    else:
        griblo.wait()
`),
    lib('griblo.py'),
    lib('hilbert.py'),
    lib('guard.py'),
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
    'Griblo only has enough power for one golem, and the golem has two jobs.',
  ],
  outro: ['A crate makes a fine wall. Fireballs think so too.'],
  hints: [
    'Crates stop fireballs, just like golems do.',
    'Push one crate into the hole, and the other one in front of the launcher.',
    'Stay in your nook until the launcher is blocked! Fire flies all the way along the tunnel.',
    'Some fireballs may still be flying when you step out. level.will_burn() helps.',
    'Your WalkingGolem from before would be handy here.',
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
    'A hole blocks the way in. Griblo must not be seen. This is a job for a golem.',
    'Walk a golem INTO Hilbert to grab him.',
  ],
  outro: [
    'The golem holds Hilbert upside down until the hat, the robe and three socks fall out.',
    'Griblo puts on his robe and his hat. He is a proper wizard again.',
    'In Hilbert\'s pockets: a map of the ASTRAL BANK, with a big X on the vault. Chapter 1 complete!',
  ],
  hints: [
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

# TODO 1: fill the hole and walk the golem into Hilbert's hall.

hilbert: Hilbert = level.hilbert()
while level.hilbert() is not None:
    # TODO 2: if Hilbert is right next to the golem, move into him. Otherwise wait.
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
