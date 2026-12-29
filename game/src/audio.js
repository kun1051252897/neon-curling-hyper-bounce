// Synthesized sound kit: ice slide, sweeping swish, stone clacks, bumper
// chimes that climb with the combo, and little score jingles. No audio files.

export class SoundKit {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.slideGain = null;
    this.sweepGain = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const noise = this.noiseBuffer();
    this.slideGain = this.loopNoise(noise, 420, 0);
    this.sweepGain = this.loopNoise(noise, 2400, 0);
  }

  noiseBuffer() {
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28; // soften toward ice rumble
      data[i] = last * 1.6;
    }
    return buf;
  }

  loopNoise(buffer, freq, gain) {
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.7;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start();
    return g;
  }

  setSlide(level) {
    if (!this.ctx || !this.slideGain) return;
    const target = this.muted ? 0 : Math.min(0.16, level);
    this.slideGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  setSweep(on) {
    if (!this.ctx || !this.sweepGain) return;
    const target = this.muted || !on ? 0 : 0.05;
    this.sweepGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
  }

  tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  clack(strength) {
    const v = Math.min(0.5, 0.08 + strength / 700);
    this.tone(1900 + Math.random() * 500, 0.07, 'triangle', v);
    this.tone(340, 0.09, 'sine', v * 0.8);
  }

  bumper(combo) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7];
    const note = scale[Math.min(combo - 1, scale.length - 1)];
    this.tone(note, 0.34, 'sine', 0.32);
    this.tone(note * 2, 0.2, 'sine', 0.12);
  }

  release() {
    this.tone(220, 0.16, 'sine', 0.14, 0, 130);
  }

  score(good) {
    const notes = good ? [523.25, 659.25, 783.99, 1046.5] : [392, 329.63, 261.63];
    notes.forEach((n, i) => this.tone(n, 0.3, 'triangle', 0.22, i * 0.11));
  }

  whistle() {
    this.tone(2093, 0.22, 'sine', 0.1);
    this.tone(2093, 0.3, 'sine', 0.1, 0.3);
  }
}
