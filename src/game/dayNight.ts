export interface DayNightState {
  /** 0 = full bright day, 1 = full night */
  nightFactor: number;
  /** 0 = none, 1 = peak golden sunset/dawn warmth */
  sunsetFactor: number;
  /** 0..1 vertical progress of sun above horizon */
  sunHeight: number;
  /** 0..1 visibility of moon & stars */
  moonAlpha: number;
  phaseLabel: 'day' | 'sunset' | 'night' | 'dawn';
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  hillFar: string;
  hillMid: string;
  hillNear: string;
}

const DAY_TOP = '#5eb8e8';
const DAY_MID = '#9cd8f5';
const DAY_BOT = '#e9f7e5';
const DAY_HF = '#9cc7a1';
const DAY_HM = '#7cb57e';
const DAY_HN = '#5c9d60';

const SUNSET_TOP = '#3b4e8f';
const SUNSET_MID = '#d97b66';
const SUNSET_BOT = '#fcd195';
const SUNSET_HF = '#6e7391';
const SUNSET_HM = '#57616e';
const SUNSET_HN = '#415249';

const NIGHT_TOP = '#0d1b36';
const NIGHT_MID = '#182f59';
const NIGHT_BOT = '#2b436e';
const NIGHT_HF = '#233b4a';
const NIGHT_HM = '#1b313d';
const NIGHT_HN = '#14262e';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(a: string, b: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const r = Math.round(ar + (br - ar) * clamped);
  const g = Math.round(ag + (bg - ag) * clamped);
  const bl = Math.round(ab + (bb - ab) * clamped);
  return `rgb(${r}, ${g}, ${bl})`;
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Computes day/night atmosphere state from elapsed gameplay time (seconds).
 * Cycle length = 120s:
 *  - 0..42s: Bright sunny day
 *  - 42..60s: Smooth transition through golden sunset into night (night arrives at 60s!)
 *  - 60..102s: Starry night with glowing moon
 *  - 102..120s: Smooth dawn back into bright day
 */
export function getDayNightState(elapsedSeconds: number): DayNightState {
  const cycleLen = 120;
  const t = ((elapsedSeconds % cycleLen) + cycleLen) % cycleLen;

  let nightFactor = 0;
  let sunsetFactor = 0;
  let phaseLabel: DayNightState['phaseLabel'] = 'day';

  if (t < 42) {
    nightFactor = 0;
    sunsetFactor = 0;
    phaseLabel = 'day';
  } else if (t < 51) {
    const p = smoothstep((t - 42) / 9);
    nightFactor = p * 0.45;
    sunsetFactor = p;
    phaseLabel = 'sunset';
  } else if (t < 60) {
    const p = smoothstep((t - 51) / 9);
    nightFactor = 0.45 + p * 0.55;
    sunsetFactor = 1 - p;
    phaseLabel = 'sunset';
  } else if (t < 102) {
    nightFactor = 1;
    sunsetFactor = 0;
    phaseLabel = 'night';
  } else if (t < 111) {
    const p = smoothstep((t - 102) / 9);
    nightFactor = 1 - p * 0.55;
    sunsetFactor = p;
    phaseLabel = 'dawn';
  } else {
    const p = smoothstep((t - 111) / 9);
    nightFactor = 0.45 * (1 - p);
    sunsetFactor = 1 - p;
    phaseLabel = 'dawn';
  }

  let skyTop: string;
  let skyMid: string;
  let skyBottom: string;
  let hillFar: string;
  let hillMid: string;
  let hillNear: string;

  if (t < 42) {
    skyTop = DAY_TOP;
    skyMid = DAY_MID;
    skyBottom = DAY_BOT;
    hillFar = DAY_HF;
    hillMid = DAY_HM;
    hillNear = DAY_HN;
  } else if (t < 51) {
    const p = smoothstep((t - 42) / 9);
    skyTop = lerpColor(DAY_TOP, SUNSET_TOP, p);
    skyMid = lerpColor(DAY_MID, SUNSET_MID, p);
    skyBottom = lerpColor(DAY_BOT, SUNSET_BOT, p);
    hillFar = lerpColor(DAY_HF, SUNSET_HF, p);
    hillMid = lerpColor(DAY_HM, SUNSET_HM, p);
    hillNear = lerpColor(DAY_HN, SUNSET_HN, p);
  } else if (t < 60) {
    const p = smoothstep((t - 51) / 9);
    skyTop = lerpColor(SUNSET_TOP, NIGHT_TOP, p);
    skyMid = lerpColor(SUNSET_MID, NIGHT_MID, p);
    skyBottom = lerpColor(SUNSET_BOT, NIGHT_BOT, p);
    hillFar = lerpColor(SUNSET_HF, NIGHT_HF, p);
    hillMid = lerpColor(SUNSET_HM, NIGHT_HM, p);
    hillNear = lerpColor(SUNSET_HN, NIGHT_HN, p);
  } else if (t < 102) {
    skyTop = NIGHT_TOP;
    skyMid = NIGHT_MID;
    skyBottom = NIGHT_BOT;
    hillFar = NIGHT_HF;
    hillMid = NIGHT_HM;
    hillNear = NIGHT_HN;
  } else if (t < 111) {
    const p = smoothstep((t - 102) / 9);
    skyTop = lerpColor(NIGHT_TOP, SUNSET_TOP, p);
    skyMid = lerpColor(NIGHT_MID, SUNSET_MID, p);
    skyBottom = lerpColor(NIGHT_BOT, SUNSET_BOT, p);
    hillFar = lerpColor(NIGHT_HF, SUNSET_HF, p);
    hillMid = lerpColor(NIGHT_HM, SUNSET_HM, p);
    hillNear = lerpColor(NIGHT_HN, SUNSET_HN, p);
  } else {
    const p = smoothstep((t - 111) / 9);
    skyTop = lerpColor(SUNSET_TOP, DAY_TOP, p);
    skyMid = lerpColor(SUNSET_MID, DAY_MID, p);
    skyBottom = lerpColor(SUNSET_BOT, DAY_BOT, p);
    hillFar = lerpColor(SUNSET_HF, DAY_HF, p);
    hillMid = lerpColor(SUNSET_HM, DAY_HM, p);
    hillNear = lerpColor(SUNSET_HN, DAY_HN, p);
  }

  const sunHeight = Math.max(0, 1 - nightFactor * 1.15);
  const moonAlpha = Math.max(0, Math.min(1, (nightFactor - 0.35) / 0.65));

  return {
    nightFactor,
    sunsetFactor,
    sunHeight,
    moonAlpha,
    phaseLabel,
    skyTop,
    skyMid,
    skyBottom,
    hillFar,
    hillMid,
    hillNear,
  };
}
