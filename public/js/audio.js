// Procedural Web Audio API sound effects engine (zero external MP3 assets)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    const rawVol = typeof localStorage !== 'undefined' ? localStorage.getItem('craftweb_volume') : null;
    const savedVol = rawVol === null || rawVol === '' ? 1.0 : Number(rawVol);
    this.volume = Number.isFinite(savedVol) ? Math.max(0, Math.min(1, savedVol)) : 1.0;
    this.enabled = this.volume > 0;
    this.lastStep = 0;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    this.enabled = this.volume > 0;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('craftweb_volume', String(this.volume));
    }
  }

  ensure() {
    if (!this.enabled || this.volume <= 0) return null;
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playNoiseBurst(duration, freq, q, gainVal, pitchDrop = 0.65) {
    const ctx = this.ensure();
    if (!ctx) return;
    const scaledGain = Math.max(0.001, gainVal * this.volume);
    const now = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq * pitchDrop), now + duration);
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(scaledGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  playTone(freqStart, freqEnd, duration, type = 'sine', gainVal = 0.1) {
    const ctx = this.ensure();
    if (!ctx) return;
    const scaledGain = Math.max(0.001, gainVal * this.volume);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(scaledGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playBreak(material = 'stone') {
    const map = {
      grass: [0.13, 620, 1.3, 0.16],
      dirt: [0.13, 520, 1.2, 0.16],
      sand: [0.14, 1400, 1.8, 0.12],
      wood: [0.12, 420, 2.2, 0.2],
      stone: [0.13, 300, 2.0, 0.2],
      glass: [0.16, 2600, 4.5, 0.14],
      snow: [0.14, 1000, 1.5, 0.12],
    };
    const [d, f, q, g] = map[material] || map.stone;
    this.playNoiseBurst(d, f * (0.9 + Math.random() * 0.2), q, g, 0.5);
  }

  playPlace(material = 'stone') {
    const base = material === 'wood' ? 175 : material === 'grass' ? 130 : material === 'sand' ? 210 : 145;
    this.playTone(base * (0.95 + Math.random() * 0.1), base * 0.52, 0.085, material === 'stone' ? 'triangle' : 'sine', 0.14);
    this.playBreak(material);
  }

  playStep(material = 'grass', sprinting = false) {
    const nowMs = performance.now();
    const minInterval = sprinting ? 255 : 370;
    if (nowMs - this.lastStep < minInterval) return;
    this.lastStep = nowMs;
    const freq = material === 'stone' ? 380 : material === 'wood' ? 460 : material === 'sand' ? 1200 : 720;
    this.playNoiseBurst(0.06, freq * (0.88 + Math.random() * 0.24), 1.6, sprinting ? 0.06 : 0.04, 0.7);
  }

  playJump() {
    this.playTone(145, 240, 0.09, 'sine', 0.06);
  }

  playClick() {
    this.playTone(640, 420, 0.04, 'square', 0.03);
  }

  playPickup() {
    this.playTone(580 + Math.random() * 220, 1180, 0.075, 'sine', 0.08);
  }

  playEat() {
    this.playNoiseBurst(0.09, 980, 1.5, 0.11, 0.6);
    setTimeout(() => this.playNoiseBurst(0.08, 860, 1.5, 0.09, 0.55), 110);
  }

  playHurt() {
    this.playNoiseBurst(0.16, 480, 0.9, 0.22, 0.35);
    this.playTone(185, 85, 0.15, 'sawtooth', 0.11);
  }

  playHit() {
    this.playNoiseBurst(0.09, 720, 1.1, 0.16, 0.4);
    this.playTone(230, 110, 0.07, 'triangle', 0.12);
  }

  playCraft() {
    this.playTone(440, 660, 0.09, 'triangle', 0.08);
    setTimeout(() => this.playTone(660, 880, 0.1, 'triangle', 0.07), 70);
  }

  playExplode() {
    this.playNoiseBurst(0.65, 240, 0.6, 0.32, 0.25);
    this.playTone(110, 38, 0.5, 'sawtooth', 0.2);
  }

  playSplash() {
    this.playNoiseBurst(0.24, 1100, 1.2, 0.12, 0.4);
  }
}

export const sound = new SoundEngine();
