/**
 * Chapter 2 - The Astral Bank. The big heist. No new mechanics: every level
 * tests how well the player combines what they learned in chapters 0 and 1.
 * The starter code only sets the job; the player brings the techniques.
 */
import type { Dir, GuardDef, LevelDef, LevelFile } from '../engine/types';
import { LIB_FILES } from '../sim/files';

const lib = (name: string): LevelFile => ({ name, source: LIB_FILES[name], mode: 'locked' });
const main = (source: string): LevelFile => ({ name: 'main.py', source: source.trimStart(), mode: 'edit' });
const steps = (dir: Dir, n: number): GuardDef['patrol'] => Array<Dir>(n).fill(dir);
const pace = (dir: Dir, back: Dir, n: number): GuardDef['patrol'] => [...steps(dir, n), ...steps(back, n)];
const ALL_LIBS = ['griblo.py', 'golem.py', 'guard.py', 'world.py'].map(lib);

const job = (lines: string[], imports = 'Golem, Griblo, level') =>
  main(`
from griblo import ${imports}

# ${lines.join('\n# ')}

griblo = Griblo()
`);

// ---------------------------------------------------------------------------
const staffEntrance: LevelDef = {
  id: 'ch2-01',
  chapter: 2,
  number: 1,
  title: 'Staff Entrance',
  intro: [
    'The Astral Bank. Griblo, in his robe and hat, looks every bit the respectable wizard.',
    'Round the back is a door marked STAFF ONLY. The staff badges say "Banker".',
    'A guard walks the corridor above. Grab the gold and leave by the exit (D).',
  ],
  outro: ['Nobody looks twice at a Banker. Griblo is in.'],
  hints: [
    'Remember the warehouse door? It checks griblo.name.',
    'The guard sees through the slits, like in the Night Watch.',
    'The level is won when all the gold is collected AND Griblo stands on the exit.',
  ],
  map: [
    '##############',
    '#!...........#',
    '###.###.###.##',
    '#G..+...$...D#',
    '##############',
  ],
  mana: 14,
  actionCap: 80,
  doorName: 'Banker',
  needsExit: true,
  guards: [{ name: 'Bertram', vision: 2, patrol: pace('right', 'left', 11) }],
  files: [
    job(['Get through the staff door, grab the gold, and leave by the exit.', "Don't let the guard see you."]),
    ...ALL_LIBS,
  ],
};

// ---------------------------------------------------------------------------
const lobby: LevelDef = {
  id: 'ch2-02',
  chapter: 2,
  number: 2,
  title: 'The Lobby',
  intro: [
    'A long marble lobby. A guard stands at the far end, staring straight down it.',
    'Two launchers in the ceiling keep the floor nice and toasty.',
    'The gold and the exit are in a little gap halfway along.',
  ],
  outro: ['A golem makes a fine wall. The guard is still staring at it.'],
  hints: [
    'Golems block what guards can see, not just fireballs.',
    'A golem in front of you hides you from the guard. But it only covers the front.',
    'The launchers drop fire from above. level.will_hit() still works behind a golem.',
  ],
  map: [
    '####F####F####',
    '#G..........!#',
    '#######$######',
    '#######D######',
    '##############',
  ],
  mana: 12,
  actionCap: 80,
  needsExit: true,
  maxGolems: 1,
  guards: [{ name: 'Gwendolyn', vision: 11, patrol: ['wait'] }],
  launchers: [
    { dir: 'down', every: 3 },
    { dir: 'down', every: 2, offset: 1 },
  ],
  files: [job(['Grab the gold in the gap below the lobby, then leave by the exit under it.']), ...ALL_LIBS],
};

// ---------------------------------------------------------------------------
const countingRoom: LevelDef = {
  id: 'ch2-03',
  chapter: 2,
  number: 3,
  title: 'The Counting Room',
  intro: [
    'Gold pouches everywhere, and nobody counting. But Griblo is low on mana.',
    'Picking them up in any old order will not do. He needs a plan.',
  ],
  outro: ['Every pouch, and not a step wasted.'],
  hints: [
    'level.what_is((x, y)) works on ANY square. Loop over level.width() and level.height() to find every "gold".',
    'Write walk_to(square): move left or right until x matches, then up or down until y matches.',
    'Going for the pouches from top to bottom costs too much mana.',
    'Always go for the NEAREST pouch next. Distance is abs(x1 - x2) + abs(y1 - y2).',
    'min(a_list, key=a_function) finds the item that gives the smallest answer. Try it with a function that works out the distance.',
  ],
  map: [
    '###########',
    '#G...$....#',
    '#.......$.#',
    '#.$.......#',
    '#......$..#',
    '#.$......D#',
    '###########',
  ],
  mana: 28,
  actionCap: 120,
  needsExit: true,
  files: [
    job(['Collect every pouch, then leave by the exit.', 'There is just enough mana if you take the shortest route.'], 'Griblo, level'),
    lib('griblo.py'),
    lib('world.py'),
  ],
};

// ---------------------------------------------------------------------------
const pettyCash: LevelDef = {
  id: 'ch2-04',
  chapter: 2,
  number: 4,
  title: 'Petty Cash',
  intro: [
    'The petty cash office. Pouches lie around on the desks, and somebody has left two mana potions out.',
    'Griblo is running low again. Grabbing the nearest pouch every time will leave him stranded.',
  ],
  outro: ['Griblo drank exactly when he needed to, and not a sip before. A proper planner.'],
  hints: [
    'Start like in the Counting Room: find every pouch, and walk to the nearest one.',
    'Find the potions the same way: level.what_is() says "potion".',
    'Before going for a pouch, ask: if I walk there, will I have enough mana left to reach a potion afterwards?',
    'Need = distance to the pouch + distance from that pouch to its nearest potion. If griblo.mana() is less than that, drink first.',
    'Walking over a pouch or a potion picks it up, even on the way somewhere else. Scan the map again each time round the loop, so your lists stay right.',
  ],
  map: [
    '#############',
    '#G..........#',
    '#.........$.#',
    '#.$.......$.#',
    '#.....$.....#',
    '#...........#',
    '#...m.m.....#',
    '#...$.......#',
    '#############',
  ],
  mana: 15,
  potionMana: 5,
  actionCap: 150,
  files: [
    job(['Collect every pouch.', 'There is not enough mana without the potions, and no mana to waste on them either.'], 'Griblo, level'),
    lib('griblo.py'),
    lib('world.py'),
  ],
};

// ---------------------------------------------------------------------------
const vaultDoor: LevelDef = {
  id: 'ch2-05',
  chapter: 2,
  number: 5,
  title: 'The Vault Door',
  intro: [
    'The vault door only opens for the "Astral Banker" himself.',
    'Behind it: a hole, a launcher at the far end, and the gold. The exit is back where Griblo came in.',
    'Once the door is open, fire can fly all the way down the corridor.',
  ],
  outro: ['The first pouch from the vault. There is plenty more further in.'],
  hints: [
    'Opening the door lets the fire through. Find somewhere to hide while the golem works.',
    'After the golem steps off the square it was summoned on, that square is a nice safe alcove.',
    'Fill the hole, then park the golem right in front of the launcher.',
    'Fireballs that were already flying keep going. will_hit() all the way.',
  ],
  map: [
    '##############',
    '#DG+....O..$.F',
    '####.###C#####',
    '####^^^^^#####',
    '##############',
  ],
  mana: 25,
  actionCap: 150,
  doorName: 'Astral Banker',
  needsExit: true,
  maxGolems: 1,
  launchers: [{ dir: 'left', every: 3 }],
  files: [job(['Open the vault, take the gold, and get back out to the exit.']), ...ALL_LIBS],
};

// ---------------------------------------------------------------------------
const depositBoxes: LevelDef = {
  id: 'ch2-06',
  chapter: 2,
  number: 6,
  title: 'Deposit Boxes',
  intro: [
    'Two holes in the vault floor. Two heavy deposit boxes in the room below.',
    'The boxes are not underneath the holes. The golem will have to think.',
  ],
  outro: ['Two boxes, two holes, zero falls.'],
  hints: [
    'A golem can only push. To push a crate up, the golem must be BELOW it.',
    'So first push each crate sideways until it is under a hole, then get below it.',
    'The spikes along the bottom are a handy walkway for a golem.',
    'Draw it on paper first! A WalkingGolem like the one in A Better Golem saves a lot of typing.',
  ],
  map: [
    '###########',
    '#G..O..O$D#',
    '#.##.##.###',
    '#..C..C..##',
    '#^^^^^^^^##',
    '###########',
  ],
  mana: 12,
  actionCap: 100,
  needsExit: true,
  maxGolems: 1,
  files: [job(['Fill both holes, grab the gold and leave by the exit.']), ...ALL_LIBS],
};

// ---------------------------------------------------------------------------
const maze: LevelDef = {
  id: 'ch2-07',
  chapter: 2,
  number: 7,
  title: 'The Vault Maze',
  intro: [
    'The vault is a maze, built to confuse robbers. Four pouches are hidden in its dead ends.',
    'The corridor trick from the warehouse gets stuck at the first dead end.',
  ],
  outro: ['Keep one hand on the wall and you never get lost. Griblo will remember that.'],
  hints: [
    'Imagine walking with your right hand always touching the wall. In a maze like this, you visit every corner.',
    'Keep track of which way you are facing. Try turning right first, then straight on, then left, then back.',
    'CLOCKWISE = ["up", "right", "down", "left"]. Turning right is the next one in the list.',
    'CLOCKWISE[(i + 1) % 4] is "turn right" from CLOCKWISE[i].',
  ],
  map: [
    '#############',
    '#G....#.....#',
    '#####.#.###.#',
    '#$..#.#.#$#.#',
    '###.#...#.#.#',
    '#...###.#.#.#',
    '#.#.....#...#',
    '#$#####.###$#',
    '#############',
  ],
  mana: 70,
  actionCap: 200,
  files: [job(['Find all four pouches in the maze.'], 'Griblo, level'), lib('griblo.py'), lib('world.py')],
};

// ---------------------------------------------------------------------------
const sortingVault: LevelDef = {
  id: 'ch2-08',
  chapter: 2,
  number: 8,
  title: 'The Sorting Vault',
  intro: [
    'Four holes in the vault floor, and four deposit boxes scattered in the room below.',
    'Doing it box by box, step by step, would take all night. Griblo needs a golem that knows how to do it for ANY box and ANY hole.',
  ],
  outro: ['Four boxes, four holes, one very organised golem.'],
  hints: [
    'Scan the map for every "hole" and every "crate", like in the Counting Room.',
    'Which box goes in which hole? If two boxes cross paths, one gets stuck behind the other.',
    'Pair them up from left to right: sorted() the lists, then zip(crates, holes).',
    'Write a Golem subclass. Give it walk_to(x, y) that travels along the spike row, where nothing is in the way.',
    'Then push_crate_to(crate, hole): stand beside the box and push it sideways under the hole, then go below it and push up.',
  ],
  map: [
    '###############',
    '#G..O.O..O.O.$#',
    '#.##.#.##.#.###',
    '#..C.C....C.C.#',
    '#^^^^^^^^^^^^^#',
    '###############',
  ],
  mana: 16,
  actionCap: 200,
  maxGolems: 1,
  files: [job(['Fill all four holes, then get the gold.']), ...ALL_LIBS],
};

// ---------------------------------------------------------------------------
const pillarHall: LevelDef = {
  id: 'ch2-09',
  chapter: 2,
  number: 9,
  title: 'The Pillar Hall',
  intro: [
    'A grand hall full of marble pillars, with holes where the floor has given way.',
    'Five pouches are tucked away behind them. Walking straight at a pouch will not work here.',
  ],
  outro: ['Breadth-first search: try every square one step away, then two, then three... Griblo never takes a wrong turn again.'],
  hints: [
    'Walking straight at a pouch, like in the Counting Room, hits a pillar or falls in a hole. find_path() has to find a way around.',
    'Breadth-first search: start with a queue holding just the start square. Take squares off the front, and add their neighbours to the back.',
    'Only add a neighbour if it is not a "wall" or a "hole", and you have not seen it before.',
    'Keep a dict came_from[neighbour] = (square, direction). When you reach the goal, follow it back to the start.',
    'Following came_from back gives the directions in reverse order. .reverse() them, then griblo.move() each one.',
    'from collections import deque gives you a fast queue: queue.append(...) and queue.popleft().',
  ],
  map: [
    '###############',
    '#G....#....O.$#',
    '#..O..#..#....#',
    '#.#####..#.##.#',
    '#....$#..O..#.#',
    '#.##..O..##.#.#',
    '#$#......#$...#',
    '#....O.#.....$#',
    '###############',
  ],
  mana: 33,
  actionCap: 150,
  files: [
    main(`
from collections import deque

from griblo import Griblo, level

# Collect every pouch in the hall. Mind the pillars and the holes!

griblo = Griblo()


def find_path(start: tuple[int, int], goal: tuple[int, int]) -> list[str]:
    """The directions to walk from start to goal, going around walls and holes."""
    # TODO
    return []
`),
    lib('griblo.py'),
    lib('world.py'),
  ],
};

// ---------------------------------------------------------------------------
const escape: LevelDef = {
  id: 'ch2-10',
  chapter: 2,
  number: 10,
  title: 'The Great Escape',
  intro: [
    'The alarm bells are ringing. One last corridor to the street.',
    'Guards above, a hole in the floor, a launcher under the last pouch, and the exit at the end.',
    'Everything Griblo has learned, all at once.',
  ],
  outro: [
    'Griblo bursts out into the night with sacks of gold, a robe, a hat and a staff.',
    'Somewhere, Hilbert the Hat-Thief reads about it in the morning paper and sighs.',
    'THE END. Griblo is the greediest - and now the richest - goblin wizard in all the land.',
  ],
  hints: [
    'Break it into parts: first the hole, then the corridor.',
    'The golem fills the hole from below. Griblo can wait where he starts - the guards cannot see him there.',
    'In the corridor, a square is safe if no guard would see it AND no fireball will hit it.',
    'Combine your is_safe() from the Two Guards level with will_hit() from the sewers.',
  ],
  map: [
    '#################',
    '#....!....!.....#',
    '###.####.####.###',
    '#G.....O....$..D#',
    '#.#####C####F####',
    '#^^^^^^^#########',
    '#################',
  ],
  mana: 18,
  actionCap: 200,
  needsExit: true,
  maxGolems: 1,
  guards: [
    { name: 'Bertram', vision: 2, patrol: [...steps('right', 10), ...steps('left', 14), ...steps('right', 4)] },
    { name: 'Gwendolyn', vision: 2, patrol: [...steps('left', 9), ...steps('right', 14), ...steps('left', 5)] },
  ],
  launchers: [{ dir: 'up', every: 4, offset: 2 }],
  files: [job(['Fill the hole, grab the gold, dodge the guards and the fire, and escape!']), ...ALL_LIBS],
};

export const CHAPTER_2: LevelDef[] = [
  staffEntrance,
  lobby,
  countingRoom,
  pettyCash,
  vaultDoor,
  depositBoxes,
  maze,
  sortingVault,
  pillarHall,
  escape,
];
