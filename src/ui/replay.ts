/** Plays back a finished run frame by frame: play, pause, step, scrub. */
import type { Frame } from '../engine/types';

export class Replay {
  private frames: Frame[] = [];
  private index = 0;
  private timer = 0;
  delayMs = 250;
  onFrame: (frame: Frame, index: number, frames: Frame[]) => void = () => {};
  onEnd: () => void = () => {};
  onPlayingChange: (playing: boolean) => void = () => {};

  load(frames: Frame[]) {
    this.pause();
    this.frames = frames;
    this.index = 0;
    this.emit();
  }

  get length() {
    return this.frames.length;
  }

  get position() {
    return this.index;
  }

  get playing() {
    return this.timer !== 0;
  }

  play() {
    if (this.playing || !this.frames.length) return;
    if (this.index >= this.frames.length - 1) this.seek(0);
    this.onPlayingChange(true);
    const tick = () => {
      if (this.index >= this.frames.length - 1) {
        this.pause();
        this.onEnd();
        return;
      }
      this.index++;
      this.emit();
      this.timer = window.setTimeout(tick, this.delayMs);
    };
    this.timer = window.setTimeout(tick, this.delayMs);
  }

  pause() {
    if (!this.timer) return;
    clearTimeout(this.timer);
    this.timer = 0;
    this.onPlayingChange(false);
  }

  step(by: number) {
    this.pause();
    this.seek(this.index + by);
    if (this.index === this.frames.length - 1) this.onEnd();
  }

  seek(i: number) {
    if (!this.frames.length) return;
    this.index = Math.max(0, Math.min(this.frames.length - 1, i));
    this.emit();
  }

  toEnd() {
    this.pause();
    this.seek(this.frames.length - 1);
    this.onEnd();
  }

  private emit() {
    if (this.frames.length) this.onFrame(this.frames[this.index], this.index, this.frames);
  }
}
