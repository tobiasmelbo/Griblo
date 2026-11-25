/**
 * Chapter 0 - Warehouse. Griblo wakes up in an alley with nothing and starts
 * "borrowing" gold. Each level teaches one idea.
 */
import type { Dir, GuardDef, LevelDef, LevelFile } from '../engine/types';
import { LIB_FILES } from '../sim/files';

const lib = (name: string): LevelFile => ({ name, source: LIB_FILES[name], mode: 'locked' });
const main = (source: string): LevelFile => ({ name: 'main.py', source: source.trimStart(), mode: 'edit' });
/** n steps the same way, for guard patrols. */
const steps = (dir: Dir, n: number): GuardDef['patrol'] => Array<Dir>(n).fill(dir);

// ---------------------------------------------------------------------------
const alley: LevelDef = {
  id: 'ch0-01',
  chapter: 0,
  number: 1,
  title: 'The Alley Window',
  intro: [
    'Griblo wakes up in an alley. No robe. No hat. No staff.',
    'Through a warehouse window he spots a pouch of gold. Unattended. Shiny.',
  ],
  outro: ['One pouch. It is a start.'],
  hints: [
    'Every griblo.move("right") is one step. "up", "down" and "left" work too.',
    'Type "griblo." and a list pops up with everything I can do.',
    'I need three steps right and then two steps down.',
    'griblo.py is the tab with all my methods in it. You can read it, but not change it.',
  ],
  map: [
    '#######', //
    '#G...##',
    '####.##',
    '####$##',
    '#######',
  ],
  mana: 10,
  actionCap: 40,
  files: [
    main(`
from griblo import Griblo

griblo = Griblo()

griblo.move("right")
# Keep going! The gold is around the corner.
`),
    lib('griblo.py'),
  ],
};

// ---------------------------------------------------------------------------
const aisles: LevelDef = {
  id: 'ch0-02',
  chapter: 0,
  number: 2,
  title: 'Long Aisles',
  intro: [
    'Inside the warehouse, the aisles go on forever.',
    'Gold everywhere. Writing griblo.move() twenty-six times? There must be a better way.',
  ],
  outro: ['Five pouches! Griblo is getting somewhere.'],
  hints: [
    'Loops! A "while" loop keeps going as long as something is true.',
    'griblo.look("right") tells you what is next to me, and it costs no mana. Try "up", "down" and "left" too.',
    'Try: while griblo.look("right") != "wall": griblo.move("right")',
    'Gold counts as "gold", not "floor". So check for "wall", not for "floor".',
    'Right to the end, down to the next aisle, then left to the end.',
  ],
  map: [
    '###############',
    '#G..$....$...$#',
    '#############.#',
    '#$....$.......#',
    '###############',
  ],
  mana: 30,
  actionCap: 60,
  files: [
    main(`
from griblo import Griblo

griblo = Griblo()

# Walk right until there's a wall in the way.
while griblo.look("right") != "wall":
    griblo.move("right")

# Now what? Down, then all the way left...
`),
    lib('griblo.py'),
  ],
};

// ---------------------------------------------------------------------------
const nameTag: LevelDef = {
  id: 'ch0-03',
  chapter: 0,
  number: 3,
  title: 'Staff Only',
  intro: [
    'A locked door with a brass sign:',
    '   "STAFF ONLY. This door opens for WILBERT and nobody else."',
    'Griblo is not Wilbert. Or is he?',
  ],
  outro: ['The door never asked for ID. Griblo makes a note of that.'],
  hints: [
    'The door checks my name when I walk into it. My name is griblo.name.',
    'name has no underscore in front, so it is PUBLIC. Anyone can change it.',
    'griblo.name = "Wilbert" - then walk into the door.',
    "Don't try that with griblo._mana(). One underscore means protected: hands off.",
  ],
  map: [
    '#########', //
    '#G..+..$#',
    '#########',
  ],
  mana: 7,
  actionCap: 40,
  doorName: 'Wilbert',
  files: [
    main(`
from griblo import Griblo

griblo = Griblo()
print("Name:", griblo.name, "| Mana:", griblo.mana())

griblo.move("right")
griblo.move("right")
griblo.move("right")  # The door won't open for just anyone...
`),
    lib('griblo.py'),
    lib('entity.py'),
  ],
};

// ---------------------------------------------------------------------------
const holes: LevelDef = {
  id: 'ch0-04',
  chapter: 0,
  number: 4,
  title: 'Holes in the Floor',
  intro: [
    'This warehouse has a rotten floor. Holes everywhere.',
    'Griblo needs a better way of walking: a Griblo who can walk many steps in one go.',
    'Time to make a NEW kind of Griblo.',
  ],
  outro: ['Not a single fall! WalkingGriblo can do everything Griblo can, plus a bit more.'],
  hints: [
    '"class WalkingGriblo(Griblo):" makes a new kind of me that can do everything I can, and more.',
    'Inside the class, a method gets "self" first. self is me, so self.move(direction) moves me.',
    '__init__ is the constructor: it runs when you write WalkingGriblo(). super().__init__() runs my constructor first, so I get set up properly.',
    'walk() needs a loop: "for _ in range(steps):" and then one move each time round.',
    '"steps: int" and "-> None" are type hints: steps should be a whole number, and walk() gives nothing back.',
    "The path: right 4, down 2, right 5, down 2, left 9. Stay out of the O's.",
  ],
  map: [
    '############',
    '#G....OOOOO#',
    '#OOOO.OOOOO#',
    '#OOOO.....$#',
    '#OOOOOOOOO.#',
    '#$.........#',
    '############',
  ],
  mana: 24,
  actionCap: 60,
  files: [
    main(`
from griblo import Griblo


class WalkingGriblo(Griblo):
    def __init__(self) -> None:
        super().__init__()

    def walk(self, direction: str, steps: int) -> None:
        # TODO: move in that direction, steps times.
        pass


griblo = WalkingGriblo()
griblo.walk("right", 4)
griblo.walk("down", 2)
# ...and the rest of the way!
`),
    lib('griblo.py'),
  ],
};

// ---------------------------------------------------------------------------
const corridor: LevelDef = {
  id: 'ch0-05',
  chapter: 0,
  number: 5,
  title: 'The Winding Corridor',
  intro: [
    'A back corridor twists and turns through the warehouse.',
    'There is only one way through, but Griblo has no map. He will have to feel his way.',
  ],
  outro: ['Three pouches, and not a single wrong turn.'],
  hints: [
    'At every square the code tries each direction and takes the first one that is not a wall.',
    'But the first open way is often the way I just came from! Then I walk back and forth forever.',
    'came_from remembers where I came from: OPPOSITE["left"] is "right", so after moving left, I came from the right.',
    'Skip the direction if it is came_from: "if direction != came_from and ..."',
    '"break" stops the for loop as soon as I have moved, so I only take one step at a time.',
    'level.gold_left() tells you how many pouches are still lying around.',
  ],
  map: [
    '###########',
    '#G..#....$#',
    '###.#.###.#',
    '#...#.#...#',
    '#.###.#.###',
    '#$....#..$#',
    '###########',
  ],
  mana: 30,
  actionCap: 120,
  files: [
    main(`
from griblo import Griblo, level

OPPOSITE: dict[str, str] = {"up": "down", "down": "up", "left": "right", "right": "left"}

griblo = Griblo()
came_from = ""

while level.gold_left() > 0:
    for direction in ["up", "down", "left", "right"]:
        # TODO: Griblo keeps walking back the way he came. Fix it!
        if griblo.look(direction) != "wall":
            griblo.move(direction)
            came_from = OPPOSITE[direction]
            break
`),
    lib('griblo.py'),
    lib('world.py'),
  ],
};

// ---------------------------------------------------------------------------
const potion: LevelDef = {
  id: 'ch0-06',
  chapter: 0,
  number: 6,
  title: 'Running on Empty',
  intro: [
    'Griblo is tired. Every step costs 1 mana, and he does not have much left.',
    'The gold is at the far end. Is that a mana potion (m) in the corner?',
  ],
  outro: ['A potion and a pouch. Griblo is feeling much better.'],
  hints: [
    'print(griblo.mana()) shows how much mana I have. Bumping into a wall costs mana too!',
    'Count the steps to the gold. Do I have enough?',
    'Walking onto an m drinks the potion. It gives me 10 mana.',
    'Fetch the potion first, then go for the gold.',
  ],
  map: [
    '#############',
    '#G.........$#',
    '#.###########',
    '#m###########',
    '#############',
  ],
  mana: 6,
  potionMana: 10,
  actionCap: 60,
  files: [
    main(`
from griblo import Griblo

griblo = Griblo()
print("Mana:", griblo.mana())

while griblo.look("right") != "wall":
    griblo.move("right")
`),
    lib('griblo.py'),
  ],
};

// ---------------------------------------------------------------------------
const careful: LevelDef = {
  id: 'ch0-07',
  chapter: 0,
  number: 7,
  title: 'Look Before You Leap',
  intro: [
    'A dark storeroom. Griblo sweeps it row by row, like a broom.',
    'But the sweep walks straight into walls and holes. Griblo must learn to be careful.',
  ],
  outro: ['Every pouch swept up, and not a single bump. CarefulGriblo is a natural.'],
  hints: [
    "Don't change the sweep. Change how CarefulGriblo moves!",
    'CarefulGriblo has its own move(). It replaces my move() - that is called overriding.',
    'super().move(direction) calls my original move() from inside yours.',
    'Only call super().move(direction) if self.look(direction) is not "wall" and not "hole".',
    'A step that is skipped costs no mana. A bump into a wall does.',
  ],
  map: [
    '#########',
    '#G..$.###',
    '#..$....#',
    '#...O...#',
    '#.$.....#',
    '#......$#',
    '#########',
  ],
  mana: 24,
  actionCap: 80,
  files: [
    main(`
from griblo import Griblo


class CarefulGriblo(Griblo):
    def __init__(self) -> None:
        super().__init__()

    def move(self, direction: str) -> None:
        # TODO: only step if the square is not a wall or a hole.
        super().move(direction)


griblo = CarefulGriblo()

# The sweep: right along a row, down, left along the next row, down...
# Leave this part alone and fix move() instead!
for row in range(5):
    side = "right" if row % 2 == 0 else "left"
    for _ in range(6):
        griblo.move(side)
    griblo.move("down")
`),
    lib('griblo.py'),
  ],
};

// ---------------------------------------------------------------------------
const nightWatch: LevelDef = {
  id: 'ch0-08',
  chapter: 0,
  number: 8,
  title: 'The Night Watch',
  intro: [
    'A guard walks back and forth along the corridor above.',
    'He can only see through the slits in the wall. If he spots Griblo, it is over.',
  ],
  outro: ['The guard walked right past. Griblo held his breath the whole time.'],
  hints: [
    'The shaded squares are what the guard can see right now. Walls block his view.',
    'level.guards() is a list of guards. level.guards()[0] is the first one.',
    'guard.would_see(square) says if he will see that square after the next tick.',
    'The square to my right is (griblo.x() + 1, griblo.y()).',
    'If he would see it, griblo.wait(). Otherwise, griblo.move("right"). Waiting costs no mana.',
  ],
  map: [
    '###########',
    '#!........#',
    '###.##.##.#',
    '#G.......$#',
    '###########',
  ],
  mana: 10,
  actionCap: 60,
  guards: [{ name: 'Gerald', vision: 2, patrol: [...steps('right', 8), ...steps('left', 8)] }],
  files: [
    main(`
from griblo import Griblo, Guard, level

griblo = Griblo()
guard: Guard = level.guards()[0]
print(guard.name, "can see", guard.vision(), "squares away.")

while griblo.look("right") != "wall":
    next_square = (griblo.x() + 1, griblo.y())
    # TODO: if the guard would see next_square, wait instead.
    griblo.move("right")
`),
    lib('griblo.py'),
    lib('guard.py'),
    lib('world.py'),
  ],
};

// ---------------------------------------------------------------------------
const twoGuards: LevelDef = {
  id: 'ch0-09',
  chapter: 0,
  number: 9,
  title: 'Two Guards',
  intro: [
    'Now there are two of them, walking towards each other.',
    'Checking one guard is not enough any more.',
  ],
  outro: ['Two guards, zero sightings.'],
  hints: [
    'level.guards() gives you a list, so "for guard in level.guards():" goes through every guard.',
    'guard.would_see(square) says if that guard will see the square after the next tick.',
    'is_safe() should return False as soon as one guard would see the square, and True if none would.',
    'Waiting costs no mana, so be patient.',
  ],
  map: [
    '###############',
    '#!..........!.#',
    '###.##.##.##.##',
    '#G...........$#',
    '###############',
  ],
  mana: 14,
  actionCap: 80,
  guards: [
    { name: 'Gerald', vision: 2, patrol: [...steps('right', 12), ...steps('left', 12)] },
    { name: 'Mabel', vision: 2, patrol: [...steps('left', 11), ...steps('right', 12), 'left'] },
  ],
  files: [
    main(`
from griblo import Griblo, level

griblo = Griblo()
for guard in level.guards():
    print(guard.name, "can see", guard.vision(), "squares away.")


def is_safe(square: tuple[int, int]) -> bool:
    # TODO: return False if any guard would see the square after the next tick.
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
    lib('world.py'),
  ],
};

// ---------------------------------------------------------------------------
const bigPouch: LevelDef = {
  id: 'ch0-10',
  chapter: 0,
  number: 10,
  title: 'The Big Pouch',
  intro: [
    'At the very back of the warehouse lies the biggest pouch of gold Griblo has ever seen.',
    'Two guards. Not enough mana. One last job.',
  ],
  outro: [
    'Griblo drags the huge bag of gold all the way to Wilbert\'s Wands and buys the most expensive staff in the shop.',
    'On the way out he sees a bounty poster: HILBERT THE HAT-THIEF, wearing a big purple hat.',
    'Griblo knows that hat. Chapter 0 complete!',
  ],
  hints: [
    'sneak() should wait until the square is safe, and then move. A while loop is perfect for that.',
    'STEPS["right"] is (1, 0). So the square to the right is (self.x() + 1, self.y() + 0).',
    'is_safe() is the same idea as in the last level, but now it is a method, so it gets self.',
    'The route is fine for the guards, but count the mana. Is there a potion nearby?',
    'Going down and back up to the potion costs 2 mana and gives 5.',
  ],
  map: [
    '###############',
    '#!.........####',
    '##.##.##.######',
    '#G.....$....#.#',
    '####m######.#.#',
    '###########...#',
    '###########$#!#',
    '###########...#',
    '###########$#.#',
    '###############',
  ],
  mana: 14,
  potionMana: 5,
  actionCap: 150,
  guards: [
    { name: 'Gerald', vision: 2, patrol: [...steps('right', 9), ...steps('left', 9)] },
    { name: 'Mabel', vision: 2, patrol: [...steps('down', 2), ...steps('up', 5), ...steps('down', 3)] },
  ],
  files: [
    main(`
from griblo import Griblo, level

STEPS: dict[str, tuple[int, int]] = {
    "up": (0, -1),
    "down": (0, 1),
    "left": (-1, 0),
    "right": (1, 0),
}


class SneakyGriblo(Griblo):
    def __init__(self) -> None:
        super().__init__()

    def is_safe(self, square: tuple[int, int]) -> bool:
        # TODO: return False if any guard would see the square after the next tick.
        return True

    def sneak(self, direction: str) -> None:
        dx, dy = STEPS[direction]
        square = (self.x() + dx, self.y() + dy)
        # TODO: wait until square is safe.
        self.move(direction)


griblo = SneakyGriblo()
route = ["right"] * 10 + ["down"] * 5
for direction in route:
    griblo.sneak(direction)
`),
    lib('griblo.py'),
    lib('guard.py'),
    lib('world.py'),
  ],
};

export const CHAPTER_0: LevelDef[] = [
  alley,
  aisles,
  nameTag,
  holes,
  corridor,
  potion,
  careful,
  nightWatch,
  twoGuards,
  bigPouch,
];
