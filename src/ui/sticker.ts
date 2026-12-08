/**
 * The Griblo sticker in the bottom-right corner. Click him for a hint;
 * he also pipes up on his own when things go well or badly.
 *
 * Art: public/assets/griblo-<name>.png, made by scripts/sticker_art.py.
 * Griblo's look changes with the story (see setArt). If a picture is
 * missing, the ASCII placeholder shows instead.
 */
const ASCII_GRIBLO = String.raw`
__        __
\ '.____.' /
 \ ( o O ) /
    \ ww /
     '--'
`;

export type Mood = 'normal' | 'happy' | 'cross';

/**
 * How Griblo looks in each chapter: no staff in the warehouse, then the
 * staff, then the staff with his robe and hat back.
 */
const CHAPTER_ART = ['basic1', 'staff1', 'full1'];

/** How many screen pixels wide each pixel of the picture is drawn. */
const PIXEL_SCALE = 2;

export class Sticker {
  private bubble: HTMLElement;
  private face: HTMLElement;
  private hints: string[] = [];
  private hintIndex = 0;
  private hideTimer = 0;
  /** Set by offer(): clicking Griblo or his bubble does this instead of a hint. */
  private action: (() => void) | null = null;
  private art = '';

  constructor(root: HTMLElement) {
    this.face = root.querySelector('.sticker-face')!;
    this.bubble = root.querySelector('.sticker-bubble')!;
    this.face.addEventListener('click', () => (this.action ? this.takeAction() : this.nextHint()));
    this.bubble.addEventListener('click', () => (this.action ? this.takeAction() : this.hide()));
  }

  /** Dress Griblo for this chapter. */
  setChapter(chapter: number) {
    this.setArt(CHAPTER_ART[Math.min(chapter, CHAPTER_ART.length - 1)]);
  }

  setArt(name: string) {
    if (name === this.art) return;
    this.art = name;
    const img = new Image();
    img.alt = 'Griblo';
    img.onerror = () => {
      if (this.art !== name) return;
      const pre = document.createElement('pre');
      pre.textContent = ASCII_GRIBLO.slice(1);
      this.face.replaceChildren(pre);
      this.face.classList.add('ascii');
    };
    img.onload = () => {
      if (this.art !== name) return;
      // Each picture pixel becomes an exact PIXEL_SCALE x PIXEL_SCALE block: chunky, old-style pixels.
      img.width = img.naturalWidth * PIXEL_SCALE;
      img.height = img.naturalHeight * PIXEL_SCALE;
      this.face.replaceChildren(img);
      this.face.classList.remove('ascii');
    };
    img.src = `${import.meta.env.BASE_URL}assets/griblo-${name}.png`;
  }

  setHints(hints: string[]) {
    this.hints = hints;
    this.hintIndex = 0;
  }

  nextHint() {
    if (!this.hints.length) return this.say('No hints for this one.');
    const n = this.hintIndex % this.hints.length;
    this.hintIndex++;
    this.say(`(${n + 1}/${this.hints.length}) ${this.hints[n]}`);
  }

  /** Say something that clicking Griblo (or the bubble) acts on, like "go to the next level". */
  offer(text: string, mood: Mood, action: () => void) {
    this.say(text, mood);
    this.action = action;
    this.face.title = 'Click Griblo to go';
    this.bubble.classList.add('clickable');
  }

  private takeAction() {
    const action = this.action;
    this.hide();
    action?.();
  }

  say(text: string, mood: Mood = 'normal', ms = 0) {
    clearTimeout(this.hideTimer);
    this.clearAction();
    this.bubble.textContent = text;
    this.bubble.hidden = false;
    this.face.dataset.mood = mood;
    if (ms) this.hideTimer = window.setTimeout(() => this.hide(), ms);
  }

  hide() {
    this.bubble.hidden = true;
    this.face.dataset.mood = 'normal';
    this.clearAction();
  }

  private clearAction() {
    this.action = null;
    this.face.title = 'Click Griblo for a hint';
    this.bubble.classList.remove('clickable');
  }
}
