// 逐格播放：用 requestAnimationFrame 每一幀處理若干步，可調速度、暫停、取消

// 速度 1~10 → 每幀幾步：1 約每 8 幀一步，6 每幀 4 步，10 每幀 64 步
const rate = (speed) => 2 ** (speed - 4);

export class Animator {
  constructor() {
    this.speed = 6;
    this.steps = null;
    this.paused = false;
    this.raf = 0;
  }

  get playing() {
    return this.steps !== null;
  }

  setSpeed(speed) {
    this.speed = speed;
  }

  // steps：任意陣列；onStep(step) 處理每一步；全部播完呼叫 onDone()
  play(steps, onStep, onDone) {
    this.cancel();
    this.steps = steps;
    this.index = 0;
    this.budget = 0; // 累積的步數額度，速度慢時好幾幀才湊滿一步
    this.onStep = onStep;
    this.onDone = onDone;
    this.paused = false;
    this.raf = requestAnimationFrame(this.tick);
  }

  tick = () => {
    if (!this.steps || this.paused) return;
    this.budget += rate(this.speed);
    while (this.budget >= 1 && this.index < this.steps.length) {
      this.onStep(this.steps[this.index++]);
      this.budget -= 1;
    }
    if (this.index >= this.steps.length) {
      const done = this.onDone;
      this.steps = null;
      done?.();
    } else {
      this.raf = requestAnimationFrame(this.tick);
    }
  };

  pause() {
    if (!this.steps || this.paused) return;
    this.paused = true;
    cancelAnimationFrame(this.raf);
  }

  resume() {
    if (!this.steps || !this.paused) return;
    this.paused = false;
    this.raf = requestAnimationFrame(this.tick);
  }

  // 停止播放，不呼叫 onDone
  cancel() {
    cancelAnimationFrame(this.raf);
    this.steps = null;
    this.paused = false;
  }
}
