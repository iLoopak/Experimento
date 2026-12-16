// Angles, rail joints, the score and the camera share a single, reversible transport.
export const TAU = 2 * Math.PI;
export const R = 26;
export const LENGTH = R * TAU;
export const BEATS = 192;
export const DURATION = 92;
export const CODA = 9;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export function ease(a,b,x) {
  const t = clamp((x-a)/(b-a));
  return t*t*(3-2*t);
}
export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export const places = [
  [0, 'Městečko'], [20, 'Větrná luka'], [45, 'Na samotě'], [64, 'Jezerní lázně'],
  [85, 'Vysoký les'], [106, 'Severní průsmyk'], [130, 'Hvězdárna'], [151, 'Návrat']
];

export function station(p) {
  return places.findLast(([at]) => at <= p * LENGTH)[1];
}
export function civilTime(p) {
  const t = Math.floor(clamp(p) * 1080) + 360;
  return [Math.floor(t / 60) % 24, t % 60].map(n => String(n).padStart(2, '0')).join(':');
}

export class Ride {
  phase = 'ready';
  position = 0;
  endTime = 0;
  paused = false;
  scrubbing = false;
  start() {
    this.position = this.endTime = 0;
    this.paused = this.scrubbing = false;
    this.phase = 'playing';
  }
  seek(p) {
    if (this.phase !== 'playing') return;
    this.position = clamp(p);
  }
  advance(seconds) {
    if (this.paused || this.scrubbing) return;
    if (this.phase === 'playing') {
      this.seek(this.position + seconds/DURATION);
      if (this.position === 1) this.phase = 'coda';
    } else if (this.phase === 'coda') {
      this.endTime = clamp(this.endTime+seconds,0,CODA);
      if (this.endTime === CODA) this.phase = 'done';
    }
  }
}

const chords = [
  [50,57,62,66,69,74,76,81], [47,54,59,62,66,69,74,78],
  [43,50,59,62,67,71,74,78], [45,52,57,61,64,69,73,76],
  [42,49,57,61,66,69,73,76], [43,50,55,59,62,67,71,74],
  [40,47,55,59,64,67,71,76], [45,52,57,62,64,69,73,76],
];
const tunes = [
  '425345613-42', '52342-3-5432', '4-2563456543', '35-4234-2-1-',
  '4235645-6-75', '62-3546-53-4', '3534526-5342', '4-5-3-2-1---',
  '3254-35-6342', '4235-36-5323', '4-5265756354', '32-4354-3-2-',
  '2453675-4323', '4-653-524-32', '4235-67-6543', '4-32-53-2---'
];

export function notesAt(tick) {
  if (tick < 0 || tick >= BEATS) return [];
  const bar = Math.floor(tick/12), beat = tick%12;
  const c = chords[[0,1,2,3,4,5,6,7,1,4,5,0,6,2,7,0][bar]];
  const key = tunes[bar][beat];
  const notes = [];
  if (key !== '-') notes.push([c[+key], 'bell']);
  if (beat%6 === 0) notes.push([c[beat/6], 'bass']);
  if (beat === 0) notes.push([c[2], 'pad'], [c[3], 'pad']);
  if (beat%3 === 1) notes.push([c[1+beat%2], 'tick']);
  return notes;
}
