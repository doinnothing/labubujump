import type { GamePhase } from './types';

export type MusicMode = 'off' | 'meadow' | 'castle' | 'boss' | 'forest' | 'mines' | 'candy' | 'candy_storm' | 'paradise';

/**
 * Maps current game state and zone to the adaptive lo-fi soundtrack mood:
 * - title / paused / gameover -> silent ('off')
 * - active boss fight -> intense & ominous ('boss')
 * - paradise gardens biome -> serene celestial Lydian harp & flute ('paradise')
 * - candy storm biome -> tense, fast minor-key storm-candy electro ('candy_storm')
 * - candy clouds level -> bright, sparkly pastel music-box pop ('candy')
 * - deep crystal mines -> moody subterranean crystalline lo-fi ('mines')
 * - mystic forest past castle exit -> dreamy, mysterious lo-fi ('forest')
 * - inside dark-fantasy castle -> darker moody lo-fi ('castle')
 * - outdoors -> warm, chill lo-fi ('meadow')
 */
export function selectMusicMode(
  phase: GamePhase,
  inCastle: boolean,
  bossActive: boolean,
  inForest = false,
  inMines = false,
  inCandy = false,
  inCandyStorm = false,
  inParadise = false
): MusicMode {
  if (phase !== 'playing') return 'off';
  if (bossActive) return 'boss';
  if (inParadise) return 'paradise';
  if (inCandyStorm) return 'candy_storm';
  if (inCandy) return 'candy';
  if (inMines) return 'mines';
  if (inForest) return 'forest';
  if (inCastle) return 'castle';
  return 'meadow';
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface ChordBar {
  bass: number;
  chord: number[];
  lead: number[];
}

// Warm Fmaj7 - Em7 - Dm7 - Cmaj7 outdoor chill lo-fi progression
const MEADOW_BARS: ChordBar[] = [
  { bass: 41, chord: [57, 60, 64, 67], lead: [72, -1, 76, -1, 74, 72, -1, 69] },
  { bass: 40, chord: [55, 59, 62, 67], lead: [71, -1, -1, 74, 72, -1, 67, -1] },
  { bass: 38, chord: [53, 57, 60, 64], lead: [69, -1, 72, -1, 74, -1, 72, 69] },
  { bass: 36, chord: [52, 55, 59, 62], lead: [67, -1, 69, -1, 71, -1, -1, -1] },
];

// Dark gothic Dm9 - Bbmaj7 - Gm7 - A7(b9) interior castle lo-fi
const CASTLE_BARS: ChordBar[] = [
  { bass: 38, chord: [53, 57, 60, 64], lead: [69, -1, -1, 72, -1, 70, -1, -1] },
  { bass: 34, chord: [50, 53, 57, 62], lead: [65, -1, -1, -1, 69, -1, 67, -1] },
  { bass: 31, chord: [50, 53, 58, 62], lead: [67, -1, 65, -1, 62, -1, -1, -1] },
  { bass: 33, chord: [49, 55, 58, 61], lead: [64, -1, -1, 67, -1, 65, -1, 61] },
];

// Urgent Phrygian Dm - Eb - Dm - A7(b9) boss battle ostinato
const BOSS_BARS: ChordBar[] = [
  { bass: 38, chord: [50, 53, 57, 62], lead: [62, 65, 69, 65, 62, 68, 69, 65] },
  { bass: 39, chord: [51, 55, 58, 63], lead: [63, 67, 70, 67, 63, 69, 70, 67] },
  { bass: 38, chord: [50, 53, 57, 62], lead: [69, 65, 62, 65, 74, 70, 69, 65] },
  { bass: 33, chord: [49, 52, 55, 58], lead: [61, 64, 67, 64, 70, 69, 67, 64] },
];

// Mysterious enchanted Em9 - Cmaj7(#11) - Am9 - B7sus4 mystic forest lo-fi
const FOREST_BARS: ChordBar[] = [
  { bass: 40, chord: [55, 59, 62, 66], lead: [71, -1, 74, -1, 78, -1, 76, -1] },
  { bass: 36, chord: [55, 59, 64, 66], lead: [74, -1, -1, 71, 72, -1, 69, -1] },
  { bass: 33, chord: [52, 55, 59, 60], lead: [72, -1, 76, -1, 74, -1, 71, -1] },
  { bass: 35, chord: [52, 57, 59, 63], lead: [69, -1, 71, -1, 75, -1, -1, 71] },
];

// Moody dark-violet subterranean Cm9 - Abmaj7 - Fm9 - G7(b9) crystal mines lo-fi
const MINES_BARS: ChordBar[] = [
  { bass: 36, chord: [51, 55, 58, 62], lead: [74, -1, 79, -1, -1, 75, -1, 72] },
  { bass: 32, chord: [48, 51, 55, 60], lead: [72, -1, -1, 75, 74, -1, 70, -1] },
  { bass: 29, chord: [48, 51, 56, 60], lead: [70, -1, 72, -1, 75, -1, -1, 68] },
  { bass: 31, chord: [47, 53, 56, 59], lead: [71, -1, -1, 74, -1, 72, -1, 67] },
];

// Sparkly pastel cotton-candy Gmaj7 - D6 - Em7 - Cmaj7 music-box lo-fi pop
const CANDY_BARS: ChordBar[] = [
  { bass: 43, chord: [59, 62, 66, 71], lead: [79, 83, 81, -1, 78, -1, 74, 79] },
  { bass: 38, chord: [57, 62, 66, 69], lead: [81, -1, 78, 74, 78, 81, 86, -1] },
  { bass: 40, chord: [55, 59, 62, 67], lead: [83, -1, 79, 76, 79, -1, 74, 76] },
  { bass: 36, chord: [55, 59, 60, 64], lead: [76, 79, 83, -1, 84, 83, 79, -1] },
];

// Stormy dark-candy Em - Cmaj7 - Am7 - B7 fast minor thunder-bells progression
const CANDY_STORM_BARS: ChordBar[] = [
  { bass: 40, chord: [52, 55, 59, 64], lead: [76, -1, 79, 78, 76, 71, 74, -1] },
  { bass: 36, chord: [48, 52, 55, 59], lead: [72, 76, 79, -1, 78, 76, 72, -1] },
  { bass: 33, chord: [48, 52, 55, 60], lead: [72, -1, 76, 74, 72, 69, 71, -1] },
  { bass: 35, chord: [47, 51, 57, 59], lead: [71, 75, 78, -1, 79, 78, 75, 71] },
];

// Serene celestial Fmaj7#11 - G6 - Em7 - Am9 Paradise Gardens harp & flute progression
const PARADISE_BARS: ChordBar[] = [
  { bass: 41, chord: [57, 60, 64, 71], lead: [76, -1, 79, 83, -1, 81, 79, -1] },
  { bass: 43, chord: [59, 62, 64, 67], lead: [79, -1, 83, -1, 86, 83, -1, 79] },
  { bass: 40, chord: [55, 59, 62, 67], lead: [79, 76, -1, 74, 76, -1, 79, -1] },
  { bass: 33, chord: [52, 55, 59, 60], lead: [81, -1, 79, -1, 76, 74, 72, -1] },
];

interface ModeConfig {
  bpm: number;
  filterHz: number;
  masterVol: number;
  bars: ChordBar[];
  swing: number;
}

const MODE_CONFIGS: Record<Exclude<MusicMode, 'off'>, ModeConfig> = {
  meadow: {
    bpm: 78,
    filterHz: 1650,
    masterVol: 0.22,
    bars: MEADOW_BARS,
    swing: 0.045,
  },
  castle: {
    bpm: 70,
    filterHz: 880,
    masterVol: 0.24,
    bars: CASTLE_BARS,
    swing: 0.03,
  },
  boss: {
    bpm: 118,
    filterHz: 2250,
    masterVol: 0.26,
    bars: BOSS_BARS,
    swing: 0.0,
  },
  forest: {
    bpm: 74,
    filterHz: 1380,
    masterVol: 0.23,
    bars: FOREST_BARS,
    swing: 0.05,
  },
  mines: {
    bpm: 66,
    filterHz: 1020,
    masterVol: 0.24,
    bars: MINES_BARS,
    swing: 0.025,
  },
  candy: {
    bpm: 98,
    filterHz: 2650,
    masterVol: 0.22,
    bars: CANDY_BARS,
    swing: 0.055,
  },
  candy_storm: {
    bpm: 118,
    filterHz: 1950,
    masterVol: 0.24,
    bars: CANDY_STORM_BARS,
    swing: 0.02,
  },
  paradise: {
    bpm: 86,
    filterHz: 2950,
    masterVol: 0.22,
    bars: PARADISE_BARS,
    swing: 0.038,
  },
};

/**
 * Self-contained procedural Web Audio lo-fi soundtrack player.
 * Uses a lookahead step scheduler for rock-solid timing and shares
 * the game's single AudioContext to stay light on browser resources.
 */
export class LoFiMusicPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private delaySend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private mode: MusicMode = 'off';
  private muted = false;
  private timerId: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;

  public attachContext(ctx: AudioContext): void {
    if (this.ctx === ctx) return;
    this.ctx = ctx;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1650;
    filter.Q.value = 0.85;

    const master = ctx.createGain();
    master.gain.value = 0.0001;

    // Gentle lo-fi room echo bus
    const delay = ctx.createDelay(0.6);
    delay.delayTime.value = 0.31;
    const delayFb = ctx.createGain();
    delayFb.gain.value = 0.3;
    const delayFilt = ctx.createBiquadFilter();
    delayFilt.type = 'lowpass';
    delayFilt.frequency.value = 1200;
    const delaySend = ctx.createGain();
    delaySend.gain.value = 0.28;

    delaySend.connect(delay);
    delay.connect(delayFilt);
    delayFilt.connect(delayFb);
    delayFb.connect(delay);
    delayFilt.connect(filter);

    filter.connect(master);
    master.connect(ctx.destination);

    // Pre-generate 0.35s soft noise buffer for brushed hats/snare & faint vinyl warmth
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 0.35);
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.masterFilter = filter;
    this.masterGain = master;
    this.delaySend = delaySend;
    this.noiseBuffer = buf;

    this.syncGainAndFilter(true);
    if (this.mode !== 'off' && !this.muted) {
      this.startLoop();
    }
  }

  public setMuted(muted: boolean): void {
    if (this.muted === muted) return;
    this.muted = muted;
    this.syncGainAndFilter(false);
    if (muted) {
      this.stopLoop();
    } else if (this.mode !== 'off' && this.ctx) {
      this.startLoop();
    }
  }

  public setMode(mode: MusicMode): void {
    if (this.mode === mode) return;
    const prev = this.mode;
    this.mode = mode;

    // Reset groove cleanly when crossing between moods (e.g., entering castle or waking dragon)
    if (mode !== 'off' && prev !== mode) {
      this.stepIndex = 0;
      if (this.ctx) {
        this.nextStepTime = Math.max(this.ctx.currentTime + 0.05, this.nextStepTime);
      }
    }

    this.syncGainAndFilter(false);
    if (mode === 'off' || this.muted) {
      this.stopLoop();
    } else if (this.ctx) {
      this.startLoop();
    }
  }

  public destroy(): void {
    this.stopLoop();
    this.mode = 'off';
  }

  private syncGainAndFilter(immediate: boolean): void {
    if (!this.ctx || !this.masterGain || !this.masterFilter) return;
    const now = this.ctx.currentTime;
    const targetGain =
      this.muted || this.mode === 'off' ? 0.0001 : MODE_CONFIGS[this.mode].masterVol;
    const targetHz =
      this.mode === 'off' ? 1200 : MODE_CONFIGS[this.mode].filterHz;

    this.masterGain.gain.cancelScheduledValues(now);
    this.masterFilter.frequency.cancelScheduledValues(now);
    if (immediate) {
      this.masterGain.gain.setValueAtTime(targetGain, now);
      this.masterFilter.frequency.setValueAtTime(targetHz, now);
    } else {
      this.masterGain.gain.setTargetAtTime(targetGain, now, this.mode === 'off' || this.muted ? 0.06 : 0.25);
      this.masterFilter.frequency.setTargetAtTime(targetHz, now, 0.35);
    }
  }

  private startLoop(): void {
    if (this.timerId !== null || typeof window === 'undefined' || !this.ctx) return;
    this.nextStepTime = this.ctx.currentTime + 0.06;
    this.timerId = window.setInterval(() => this.schedulerTick(), 65);
  }

  private stopLoop(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private schedulerTick(): void {
    if (!this.ctx || !this.masterFilter || this.muted || this.mode === 'off') return;
    if (this.ctx.state !== 'running') return;

    const cfg = MODE_CONFIGS[this.mode];
    // 8 eighth-note steps per bar
    const stepDur = 60 / cfg.bpm / 2;
    const lookahead = 0.18;

    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      const swingOffset = this.stepIndex % 2 === 1 ? stepDur * cfg.swing : 0;
      this.scheduleStep(this.stepIndex, this.nextStepTime + swingOffset, stepDur, this.mode, cfg);
      this.nextStepTime += stepDur;
      this.stepIndex = (this.stepIndex + 1) % (cfg.bars.length * 8);
    }
  }

  private scheduleStep(
    globalStep: number,
    time: number,
    stepDur: number,
    mode: Exclude<MusicMode, 'off'>,
    cfg: ModeConfig
  ): void {
    const barIdx = Math.floor(globalStep / 8);
    const step = globalStep % 8;
    const bar = cfg.bars[barIdx];

    // 1. Chords (warm Rhodes outdoors, brooding organ/pad in castle, pulsing stab in boss fight, ethereal pad in forest, sparkly pad in candy, tense thunder pad in candy_storm)
    if (mode === 'meadow') {
      if (step === 0 || step === 4) {
        this.playChordPad(bar.chord, time, stepDur * 3.8, 0.085, 'triangle', true);
      }
    } else if (mode === 'candy') {
      if (step === 0 || step === 4) {
        this.playChordPad(bar.chord, time, stepDur * 3.4, 0.082, 'sine', true);
      }
      // Subtle sparkly arpeggio shimmer on off-beats
      if (step === 2 || step === 6) {
        const arpNote = bar.chord[(step === 2 ? 1 : 3) % bar.chord.length] + 12;
        this.playPluck(arpNote, time, stepDur * 1.4, 0.032, 'sine', true);
      }
    } else if (mode === 'candy_storm') {
      if (step === 0 || step === 4) {
        this.playChordPad(bar.chord, time, stepDur * 2.2, 0.072, 'sawtooth', true);
      }
      if (step === 2 || step === 6) {
        const arpNote = bar.chord[(step === 2 ? 2 : 3) % bar.chord.length] + 12;
        this.playPluck(arpNote, time, stepDur * 0.9, 0.036, 'square', true);
      }
    } else if (mode === 'paradise') {
      // Lush radiant heavenly pad + flowing celestial harp cascade
      if (step === 0) {
        this.playChordPad(bar.chord, time, stepDur * 7.8, 0.088, 'sine', true);
      }
      const harpNote = bar.chord[step % bar.chord.length] + (step >= 4 ? 12 : 0);
      this.playPluck(harpNote, time, stepDur * 2.1, 0.042, 'triangle', true);
    } else if (mode === 'forest') {
      if (step === 0) {
        this.playChordPad(bar.chord, time, stepDur * 7.6, 0.078, 'sine', true);
      }
    } else if (mode === 'castle') {
      if (step === 0) {
        this.playChordPad(bar.chord, time, stepDur * 7.6, 0.075, 'sawtooth', true);
      }
    } else {
      // Boss: urgent staccato dark hits on beats
      if (step === 0 || step === 3 || step === 6) {
        this.playChordPad(bar.chord, time, stepDur * 1.15, 0.065, 'sawtooth', false);
      }
    }

    // 2. Bassline
    if (mode === 'meadow') {
      if (step === 0) this.playBass(bar.bass, time, stepDur * 3.5, 0.24, 'sine');
      if (step === 5) this.playBass(bar.bass + 7, time, stepDur * 1.8, 0.16, 'sine');
    } else if (mode === 'candy') {
      if (step === 0) this.playBass(bar.bass, time, stepDur * 2.2, 0.22, 'sine');
      if (step === 2) this.playBass(bar.bass + 12, time, stepDur * 1.0, 0.09, 'triangle');
      if (step === 4) this.playBass(bar.bass + 7, time, stepDur * 2.1, 0.18, 'sine');
      if (step === 6) this.playBass(bar.bass + 12, time, stepDur * 1.0, 0.08, 'triangle');
    } else if (mode === 'candy_storm') {
      const bassNote = step % 2 === 0 ? bar.bass : bar.bass + 12;
      this.playBass(bassNote, time, stepDur * 0.78, step % 2 === 0 ? 0.25 : 0.12, 'sawtooth');
    } else if (mode === 'paradise') {
      if (step === 0) this.playBass(bar.bass, time, stepDur * 4.5, 0.2, 'sine');
      if (step === 4) this.playBass(bar.bass + 7, time, stepDur * 3.4, 0.14, 'sine');
    } else if (mode === 'forest') {
      if (step === 0) this.playBass(bar.bass, time, stepDur * 4.8, 0.21, 'sine');
      if (step === 5) this.playBass(bar.bass + 5, time, stepDur * 2.2, 0.12, 'triangle');
    } else if (mode === 'castle') {
      if (step === 0) this.playBass(bar.bass, time, stepDur * 6.5, 0.26, 'triangle');
      if (step === 6) this.playBass(bar.bass - 1, time, stepDur * 1.7, 0.15, 'triangle');
    } else {
      // Driving 8th-note menacing boss bass ostinato
      const bassNote = step % 2 === 0 ? bar.bass : bar.bass + 12;
      this.playBass(bassNote, time, stepDur * 0.72, step % 2 === 0 ? 0.26 : 0.13, 'sawtooth');
    }

    // 3. Lead melody / atmospheric bells / ominous riff / enchanting flute-chimes / celesta music-box / storm bells
    const leadNote = bar.lead[step];
    if (leadNote > 0) {
      if (mode === 'meadow') {
        this.playPluck(leadNote, time, stepDur * 1.7, 0.075, 'triangle', true);
      } else if (mode === 'candy') {
        this.playPluck(leadNote, time, stepDur * 1.9, 0.072, 'triangle', true);
        // Music-box harmonic overtone bell an octave higher
        this.playPluck(leadNote + 12, time + 0.008, stepDur * 1.2, 0.036, 'sine', true);
      } else if (mode === 'candy_storm') {
        this.playPluck(leadNote, time, stepDur * 1.05, 0.078, 'square', true);
        this.playPluck(leadNote + 12, time + 0.01, stepDur * 0.85, 0.03, 'triangle', true);
      } else if (mode === 'paradise') {
        // Airy sunlit flute lead with soft sparkling chime octave shimmer
        this.playPluck(leadNote, time, stepDur * 2.8, 0.072, 'sine', true);
        if (step % 2 === 0) {
          this.playPluck(leadNote + 12, time + 0.025, stepDur * 1.9, 0.026, 'sine', true);
        }
      } else if (mode === 'forest') {
        this.playPluck(leadNote, time, stepDur * 2.6, 0.065, 'sine', true);
        if (step % 4 === 0) {
          this.playPluck(leadNote + 12, time + 0.04, stepDur * 1.8, 0.028, 'sine', true);
        }
      } else if (mode === 'castle') {
        this.playPluck(leadNote, time, stepDur * 2.4, 0.06, 'sine', true);
      } else {
        this.playPluck(leadNote, time, stepDur * 0.75, 0.085, 'square', false);
      }
    }

    // 4. Percussion groove
    if (mode === 'meadow') {
      if (step === 0 || step === 5) this.playKick(time, 0.24, 118, 42);
      if (step === 2 || step === 6) this.playSnare(time, 0.065, 1100);
      this.playHat(time, step % 2 === 0 ? 0.025 : 0.015);
      // Soft vinyl tick texture occasionally
      if (step === 3 && Math.random() < 0.35) this.playHat(time + 0.04, 0.012);
    } else if (mode === 'candy') {
      // Bouncy upbeat pop-lo-fi pulse with airy shaker
      if (step === 0 || step === 4) this.playKick(time, 0.2, 132, 48);
      if (step === 2 || step === 6) this.playSnare(time, 0.042, 2400);
      this.playHat(time, step % 2 === 0 ? 0.02 : 0.028);
    } else if (mode === 'candy_storm') {
      // Urgent storm-candy pulse with crisp driving hats
      if (step === 0 || step === 3 || step === 4) this.playKick(time, 0.28, 148, 40);
      if (step === 2 || step === 6) this.playSnare(time, 0.095, 2100);
      this.playHat(time, step % 2 === 0 ? 0.032 : 0.02);
    } else if (mode === 'paradise') {
      // Gentle breeze pulse with soft wind-chime shaker
      if (step === 0) this.playKick(time, 0.14, 108, 44);
      if (step === 4) this.playKick(time, 0.1, 98, 46);
      if (step % 2 === 1) this.playHat(time, 0.018);
    } else if (mode === 'forest') {
      if (step === 0 || step === 6) this.playKick(time, 0.18, 102, 38);
      if (step === 4) this.playSnare(time, 0.04, 1600);
      if (step % 2 === 1) this.playHat(time, 0.016);
    } else if (mode === 'castle') {
      if (step === 0 || step === 4) this.playKick(time, 0.26, 92, 34);
      if (step === 6) this.playSnare(time, 0.045, 750);
      if (step === 2 || step === 6) this.playHat(time, 0.014);
    } else {
      if (step === 0 || step === 2 || step === 4 || step === 6) {
        this.playKick(time, 0.3, 145, 40);
      }
      if (step === 2 || step === 6) this.playSnare(time, 0.11, 1800);
      this.playHat(time, step % 2 === 0 ? 0.036 : 0.022);
    }
  }

  private playChordPad(
    notes: number[],
    time: number,
    dur: number,
    amp: number,
    type: OscillatorType,
    sendEcho: boolean
  ): void {
    if (!this.ctx || !this.masterFilter) return;
    const perNote = amp / Math.max(1, notes.length);
    for (const midi of notes) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      // Slight lo-fi tape detune warmth
      osc.frequency.setValueAtTime(midiToFreq(midi), time);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 8, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(perNote, time + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(gain);
      gain.connect(this.masterFilter);
      if (sendEcho && this.delaySend) gain.connect(this.delaySend);
      osc.start(time);
      osc.stop(time + dur + 0.04);
    }
  }

  private playBass(
    midi: number,
    time: number,
    dur: number,
    amp: number,
    type: OscillatorType
  ): void {
    if (!this.ctx || !this.masterFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(midiToFreq(midi), time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(amp, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(gain);
    gain.connect(this.masterFilter);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  private playPluck(
    midi: number,
    time: number,
    dur: number,
    amp: number,
    type: OscillatorType,
    sendEcho: boolean
  ): void {
    if (!this.ctx || !this.masterFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(midiToFreq(midi), time);
    osc.detune.setValueAtTime((Math.random() - 0.5) * 5, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(amp, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(gain);
    gain.connect(this.masterFilter);
    if (sendEcho && this.delaySend) gain.connect(this.delaySend);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  private playKick(time: number, amp: number, startHz: number, endHz: number): void {
    if (!this.ctx || !this.masterFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, time);
    osc.frequency.exponentialRampToValueAtTime(endHz, time + 0.14);
    gain.gain.setValueAtTime(amp, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
    osc.connect(gain);
    gain.connect(this.masterFilter);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  private playSnare(time: number, amp: number, hpHz: number): void {
    if (!this.ctx || !this.masterFilter || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = hpHz;
    filter.Q.value = 1.1;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(amp, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterFilter);
    src.start(time);
    src.stop(time + 0.15);
  }

  private playHat(time: number, amp: number): void {
    if (!this.ctx || !this.masterFilter || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(amp, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterFilter);
    src.start(time);
    src.stop(time + 0.055);
  }
}
