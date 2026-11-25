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
    'The launchers drop fire from above. level.will_burn() still works behind a golem.',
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
    'min(pouches, key=...) finds the one with the smallest distance.',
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
const depositBoxes: LevelDef = {
  id: 'ch2-04',
  chapter: 2,
  number: 4,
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
    'Draw it on paper first! Then write it as walk() calls.',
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
const shiftChange: LevelDef = {
  id: 'ch2-05',
  chapter: 2,
  number: 5,
  title: 'Shift Change',
  intro: [
    'One guard walks the corridor above. Another stands in a cubby below, looking up.',
    'The one below never moves and never blinks.',
  ],
  outro: ['The cubby guard spent the whole time staring at a golem. He seemed happy enough.'],
  hints: [
    'You cannot wait for the cubby guard to look away. He never does.',
    'But a golem in the gap blocks his view for good.',
    'Then deal with the walking guard like before: check would_see for every guard.',
  ],
  map: [
    '##############',
    '#......!.....#',
    '###.####.###.#',
    '#G..........$#',
    '######.#######',
    '######!#######',
    '##############',
  ],
  mana: 15,
  actionCap: 100,
  maxGolems: 1,
  guards: [
    { name: 'Hamish', vision: 2, patrol: [...steps('left', 6), ...steps('right', 11), ...steps('left', 5)] },
    { name: 'Dorothy', vision: 3, patrol: ['wait'] },
  ],
  files: [job(['Get the gold without either guard seeing you.']), ...ALL_LIBS],
};

// ---------------------------------------------------------------------------
const maze: LevelDef = {
  id: 'ch2-06',
  chapter: 2,
  number: 6,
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
const fireHall: LevelDef = {
  id: 'ch2-07',
  chapter: 2,
  number: 7,
  title: 'The Fire Hall',
  intro: [
    'Four launchers, all firing at different speeds. And Griblo is low on mana again.',
    'There is a potion tucked away in a side alcove.',
  ],
  outro: ['Through the fire and out the other side. Griblo smells faintly of toast.'],
  hints: [
    'You wrote sneak(direction) before: wait while the next square will burn, then move.',
    'Every move costs mana, even sneaky ones. Count them.',
    'The potion is in the alcove below the corridor. Sneak down and back up.',
  ],
  map: [
    '##F##F###F##F##',
    '##.##.###.##.##',
    '#G...........$#',
    '##.##.##m.##.##',
    '###############',
  ],
  mana: 11,
  potionMana: 4,
  actionCap: 120,
  launchers: [
    { dir: 'down', every: 3 },
    { dir: 'down', every: 4, offset: 1 },
    { dir: 'down', every: 3, offset: 2 },
    { dir: 'down', every: 5, offset: 3 },
  ],
  files: [job(['Get to the gold at the end of the hall.'], 'Griblo, level'), lib('griblo.py'), lib('world.py')],
};

// ---------------------------------------------------------------------------
const squad: LevelDef = {
  id: 'ch2-08',
  chapter: 2,
  number: 8,
  title: 'Golem Squad',
  intro: [
    'Three launchers pouring fire non-stop. No gaps, ever.',
    "Griblo's staff is at full power now: three golems at once.",
  ],
  outro: ['Three golems, standing to attention. Griblo salutes them on the way past.'],
  hints: [
    'A golem standing in the gap under a launcher plugs it.',
    'Doing the same thing three times? Use a loop - and keep the golems in a list.',
    'golems: list[Golem] = [] and then golems.append(golem)',
    'The lanes are at x = 3, 7 and 11. Stop just before each one and summon a golem into it.',
  ],
  map: [
    '###F###F###F###',
    '###.###.###.###',
    '#G...........$#',
    '###############',
  ],
  mana: 22,
  actionCap: 100,
  maxGolems: 3,
  launchers: [
    { dir: 'down', every: 1 },
    { dir: 'down', every: 1 },
    { dir: 'down', every: 1 },
  ],
  files: [job(['Get past all three launchers to the gold.']), ...ALL_LIBS],
};

// ---------------------------------------------------------------------------
const vaultDoor: LevelDef = {
  id: 'ch2-09',
  chapter: 2,
  number: 9,
  title: 'The Vault Door',
  intro: [
    'The vault door only opens for the "Astral Banker" himself.',
    'Behind it: a hole, a launcher at the far end, and the gold. The exit is back where Griblo came in.',
    'Once the door is open, fire can fly all the way down the corridor.',
  ],
  outro: ['The vault is empty. Well - it is now.'],
  hints: [
    'Opening the door lets the fire through. Find somewhere to hide while the golem works.',
    'After the golem steps off the square it was summoned on, that square is a nice safe alcove.',
    'Fill the hole, then park the golem right in front of the launcher.',
    'Fireballs that were already flying keep going. will_burn() all the way.',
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
    'In the corridor, a square is safe if no guard would see it AND it will not burn.',
    'Combine your is_safe() from the Two Guards level with will_burn() from the sewers.',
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
  depositBoxes,
  shiftChange,
  maze,
  fireHall,
  squad,
  vaultDoor,
  escape,
];
