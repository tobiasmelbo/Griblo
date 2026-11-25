import type { LevelDef } from '../engine/types';
import { CHAPTER_0 } from './ch0';
import { CHAPTER_1 } from './ch1';
import { CHAPTER_2 } from './ch2';

export interface Chapter {
  title: string;
  levels: LevelDef[];
}

export const CHAPTERS: Chapter[] = [
  { title: 'The Warehouse', levels: CHAPTER_0 },
  { title: 'The Sewers', levels: CHAPTER_1 },
  { title: 'The Astral Bank', levels: CHAPTER_2 },
];

export const ALL_LEVELS: LevelDef[] = CHAPTERS.flatMap((c) => c.levels);
