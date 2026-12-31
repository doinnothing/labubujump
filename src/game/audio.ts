import { LoFiMusicPlayer, type MusicMode } from './music';

/**
 * Lightweight procedural Web Audio synthesizer for jump, bounce, coin,
 * crate bump, stomp, heart pickup, hurt, checkpoint, victory, defeat,
 * plus adaptive lo-fi background music across outdoor, castle, and boss zones.
 */
export class GameAudio {
  private ctx: AudioContext | null = null;
  private music = new LoFiMusicPlayer();
  private _muted = false;
  private noiseBuffer: AudioBuffer | null = null;
  private lavaGain: GainNode | null = null;
  private lavaSource: AudioBufferSourceNode | null = null;
  private lavaBubbleTimer = 0.2;
  private lavaActive = false;

  public get muted(): boolean {
    return this._muted;
  }

  public set muted(value: boolean) {
    this._muted = value;
    this.music.setMuted(value);
    if (value && this.lavaGain && this.ctx) {
      this.lavaGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      this.lavaActive = false;
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.music.attachContext(this.ctx);
    }
    if (this.muted) return null;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.6);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Soft pink-ish filtered noise for natural water & magma hiss
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.4));
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private jitter(): number {
    return 0.94 + Math.random() * 0.12;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setMusicMode(mode: MusicMode): void {
    this.music.setMode(mode);
  }

  public destroy(): void {
    this.music.destroy();
    if (this.lavaSource) {
      try {
        this.lavaSource.stop();
        this.lavaSource.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      this.lavaSource = null;
    }
    if (this.lavaGain) {
      try {
        this.lavaGain.disconnect();
      } catch {
        // Ignore
      }
      this.lavaGain = null;
    }
  }

  public playJump(isDouble = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const base = (isDouble ? 360 : 250) * this.jitter();
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.1, now + 0.13);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playBounce(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.2);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playDash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.12);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playCoin(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const j = this.jitter();
    [880 * j, 1320 * j].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.09, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.19);
    });
  }

  public playStomp(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.12);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playHurt(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.22);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playCheckpoint(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523, 659, 784].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.1, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.25);
    });
  }

  public playRevive(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 523, 659, 784, 1046].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 4 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.065);
      gain.gain.setValueAtTime(i === 4 ? 0.14 : 0.1, now + i * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.36);
    });
  }

  public playVictory(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523, 659, 784, 1046].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.12, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.36);
    });
  }

  public playDefeat(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [330, 294, 262, 196].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.11);
      gain.gain.setValueAtTime(0.1, now + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.28);
    });
  }

  public playLavaBurn(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.3);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.33);
  }

  public playBossRoar(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.linearRampToValueAtTime(92, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.45);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  public playBossHit(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [220, 145].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'square' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.04);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.42, now + 0.22);
      gain.gain.setValueAtTime(0.12, now + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.04);
      osc.stop(now + 0.26);
    });
  }

  public playCrystalShot(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [1180, 1560];
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.03);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.52, now + i * 0.03 + 0.22);
      gain.gain.setValueAtTime(i === 0 ? 0.11 : 0.07, now + i * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.03 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.03);
      osc.stop(now + i * 0.03 + 0.25);
    });
  }

  public playCottonShot(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = 390 * this.jitter();
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.14);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playFlyTelegraph(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(275, now + 0.72);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.8);
  }

  public playFlyBuzzDash(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.28);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playBossDefeat(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [180, 130, 88, 523, 659, 784, 1046].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i < 3 ? 'sawtooth' : 'triangle';
      const t0 = now + (i < 3 ? i * 0.11 : 0.34 + (i - 3) * 0.085);
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(i < 3 ? 0.11 : 0.12, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.34);
    });
  }

  public playHeartPickup(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523, 659, 784, 1046].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.095, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.26);
    });
  }

  /** Ceremonial brass-and-chime triumph fanfare after defeating the dragon boss */
  public playBossVictoryFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Deep boss collapse rumble first
    [160, 110, 72].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const t0 = now + i * 0.1;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.55, t0 + 0.28);
      gain.gain.setValueAtTime(0.1, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.32);
    });
    // Triumphant ascending C-major brass fanfare + bright shimmer chord
    const fanfare = [
      { f: 392, t: 0.32, d: 0.16, a: 0.12 },
      { f: 523, t: 0.48, d: 0.16, a: 0.13 },
      { f: 659, t: 0.64, d: 0.16, a: 0.13 },
      { f: 784, t: 0.80, d: 0.34, a: 0.15 },
      { f: 659, t: 1.08, d: 0.16, a: 0.11 },
      { f: 1046, t: 1.24, d: 0.62, a: 0.15 },
      { f: 784, t: 1.24, d: 0.62, a: 0.09 },
      { f: 523, t: 1.24, d: 0.62, a: 0.08 },
    ];
    for (const n of fanfare) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + n.t;
      osc.frequency.setValueAtTime(n.f, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(n.a, t0 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + n.d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + n.d + 0.04);
    }
  }

  public playGemPickup(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const j = this.jitter();
    [784 * j, 1175 * j, 1568 * j].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.042;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.085, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.22);
    });
  }

  public playShopBuy(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [659, 880, 1175, 1319].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.11, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.24);
    });
  }

  /** Natural layered water splash using pink-ish filtered noise, low plop, and subtle droplets */
  public playSplash(intensity = 1): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const j = this.jitter();
    const vol = Math.max(0.25, Math.min(1.25, intensity));

    // 1. Filtered water-spray burst (organic whitewater swish)
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(920 * j, now);
    bp.frequency.exponentialRampToValueAtTime(420 * j, now + 0.28);
    bp.Q.setValueAtTime(1.15, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.11 * vol, now + 0.018);
    nGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now, Math.random() * 0.6, 0.38);

    // 2. Soft low resonant water cavity plop
    const plop = ctx.createOscillator();
    const pGain = ctx.createGain();
    plop.type = 'sine';
    plop.frequency.setValueAtTime(215 * j, now);
    plop.frequency.exponentialRampToValueAtTime(78 * j, now + 0.14);
    pGain.gain.setValueAtTime(0.0001, now);
    pGain.gain.linearRampToValueAtTime(0.095 * vol, now + 0.012);
    pGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.17);
    plop.connect(pGain);
    pGain.connect(ctx.destination);
    plop.start(now);
    plop.stop(now + 0.19);

    // 3. Two soft natural water droplets falling back into the river
    for (let i = 0; i < 2; i++) {
      const dt = 0.075 + i * 0.07 + Math.random() * 0.03;
      const drop = ctx.createOscillator();
      const dGain = ctx.createGain();
      drop.type = 'sine';
      const f0 = (390 + Math.random() * 190) * j;
      drop.frequency.setValueAtTime(f0, now + dt);
      drop.frequency.exponentialRampToValueAtTime(f0 * 1.48, now + dt + 0.055);
      dGain.gain.setValueAtTime(0.0001, now + dt);
      dGain.gain.linearRampToValueAtTime(0.032 * vol, now + dt + 0.008);
      dGain.gain.exponentialRampToValueAtTime(0.0008, now + dt + 0.075);
      drop.connect(dGain);
      dGain.connect(ctx.destination);
      drop.start(now + dt);
      drop.stop(now + dt + 0.085);
    }
  }

  /** Crisp natural wet jaw-snap when a leaping piranha bites Labubu */
  public playPiranhaBite(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const j = this.jitter();

    // Wet crunch/snap transient
    const snap = ctx.createBufferSource();
    snap.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650 * j, now);
    bp.frequency.exponentialRampToValueAtTime(520 * j, now + 0.085);
    bp.Q.setValueAtTime(2.0, now);
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.18, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    snap.connect(bp);
    bp.connect(sGain);
    sGain.connect(ctx.destination);
    snap.start(now, Math.random() * 0.5, 0.11);

    // Quick jaw thump
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(260 * j, now);
    thump.frequency.exponentialRampToValueAtTime(68, now + 0.09);
    tGain.gain.setValueAtTime(0.14, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    thump.connect(tGain);
    tGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.12);

    // Trailing water splash
    this.playSplash(0.75);
  }

  /** Soft continuous low magma rumble + sporadic viscous bubble pops scaled by proximity (0..1) */
  public updateLavaAmbience(proximity: number, dt: number): void {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') {
      if (this.lavaGain && this.ctx && this.lavaActive) {
        this.lavaGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
        this.lavaActive = false;
      }
      return;
    }

    const p = Math.max(0, Math.min(1, proximity));
    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (p <= 0.02) {
      if (this.lavaGain && this.lavaActive) {
        this.lavaGain.gain.setTargetAtTime(0, now, 0.18);
        this.lavaActive = false;
      }
      return;
    }

    if (!this.lavaSource || !this.lavaGain) {
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(165, now);
      lp.Q.setValueAtTime(1.4, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now);

      src.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);

      this.lavaSource = src;
      this.lavaGain = gain;
    }

    const rumbleLevel = p * p * 0.11;
    this.lavaGain.gain.setTargetAtTime(rumbleLevel, now, 0.16);
    this.lavaActive = true;

    this.lavaBubbleTimer -= dt;
    if (this.lavaBubbleTimer <= 0) {
      this.playLavaBubble(p);
      // Closer to lava = slightly denser bubbling rhythm
      const minGap = 0.2 + (1 - p) * 0.35;
      const maxGap = 0.48 + (1 - p) * 0.55;
      this.lavaBubbleTimer = minGap + Math.random() * (maxGap - minGap);
    }
  }

  private playLavaBubble(proximity: number): void {
    const ctx = this.ctx;
    if (!ctx || this.muted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const vol = Math.max(0.02, proximity * proximity * 0.12);

    // Thick low-frequency pitch-bent molten bubble pop
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const baseF = 58 + Math.random() * 68;
    const dur = 0.08 + Math.random() * 0.09;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseF, now);
    osc.frequency.exponentialRampToValueAtTime(baseF * (2.2 + Math.random() * 0.8), now + dur * 0.72);
    osc.frequency.exponentialRampToValueAtTime(baseF * 1.45, now + dur);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340 + proximity * 260, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur + 0.03);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.04);

    // Brief warm crust-pop sizzle on bigger bubbles
    if (Math.random() < 0.45 && proximity > 0.3) {
      const hiss = ctx.createBufferSource();
      hiss.buffer = this.getNoiseBuffer(ctx);
      const hbp = ctx.createBiquadFilter();
      hbp.type = 'bandpass';
      hbp.frequency.setValueAtTime(520 + Math.random() * 380, now + dur * 0.4);
      hbp.Q.setValueAtTime(1.8, now + dur * 0.4);
      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(0.0001, now + dur * 0.4);
      hGain.gain.linearRampToValueAtTime(vol * 0.55, now + dur * 0.55);
      hGain.gain.exponentialRampToValueAtTime(0.0008, now + dur + 0.09);
      hiss.connect(hbp);
      hbp.connect(hGain);
      hGain.connect(ctx.destination);
      hiss.start(now + dur * 0.4, Math.random() * 0.8, 0.12);
    }
  }
}
