// Lightweight Web Audio API procedural sound effects (zero external assets)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastStep = 0;
  }

  ensure() {
    if (!this.enabled) return null;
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
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * duration);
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
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, freq * pitchDrop), now + duration);
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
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
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = material === 'wood' ? 175 : material === 'grass' ? 130 : material === 'sand' ? 210 : 145;
    const osc = ctx.createOscillator();
    osc.type = material === 'stone' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(base * (0.95 + Math.random() * 0.1), now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.52, now + 0.08);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
    this.playBreak(material);
  }

  playStep(material = 'grass', sprinting = false) {
    const nowMs = performance.now();
    const minInterval = sprinting ? 260 : 370;
    if (nowMs - this.lastStep < minInterval) return;
    this.lastStep = nowMs;
    const freq = material === 'stone' ? 380 : material === 'wood' ? 460 : material === 'sand' ? 1200 : 720;
    this.playNoiseBurst(0.06, freq * (0.88 + Math.random() * 0.24), 1.6, sprinting ? 0.06 : 0.04, 0.7);
  }

  playJump() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.09);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playClick() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.04);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}

export const sound = new SoundEngine();
