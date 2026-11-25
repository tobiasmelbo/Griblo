/**
 * The Griblo sticker in the bottom-left corner. Click him for a hint;
 * he also pipes up on his own when things go well or badly.
 *
 * Art: drop an image at public/assets/griblo.png (or .gif) and it replaces
 * the ASCII placeholder automatically.
 */
const ASCII_GRIBLO = String.raw`
__        __
\ '.____.' /
 \ ( o O ) /
    \ ww /
     '--'
`;

export type Mood = 'normal' | 'happy' | 'cross';

export class Sticker {
  private bubble: HTMLElement;
  private face: HTMLElement;
  private hints: string[] = [];
  private hintIndex = 0;
  private hideTimer = 0;

  constructor(root: HTMLElement) {
    this.face = root.querySelector('.sticker-face')!;
    this.bubble = root.querySelector('.sticker-bubble')!;
    this.face.addEventListener('click', () => this.nextHint());
    this.bubble.addEventListener('click', () => this.hide());

    const img = new Image();
    img.alt = 'Griblo';
    img.onload = () => this.face.replaceChildren(img);
    img.onerror = () => {
      const pre = document.createElement('pre');
      pre.textContent = ASCII_GRIBLO.slice(1);
      this.face.replaceChildren(pre);
    };
    img.src = `${import.meta.env.BASE_URL}assets/griblo.png`;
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

  say(text: string, mood: Mood = 'normal', ms = 0) {
    clearTimeout(this.hideTimer);
    this.bubble.textContent = text;
    this.bubble.hidden = false;
    this.face.dataset.mood = mood;
    if (ms) this.hideTimer = window.setTimeout(() => this.hide(), ms);
  }

  hide() {
    this.bubble.hidden = true;
    this.face.dataset.mood = 'normal';
  }
}
