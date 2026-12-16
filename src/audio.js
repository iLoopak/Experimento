import { BEATS, notesAt, clamp } from './score.js';

const hz = note => 440 * 2 ** ((note-69)/12);
const timbres = {
  bell: [1.9, .075, [[1,1],[2.005,.35],[3.994,.14],[6.79,.018]]],
  bass: [2.4, .11, [[1,1],[2,.14]]],
  tick: [.14, .027, [[1,1],[3.02,.16]]],
  pad: [5.1, .028, [[1,1],[1.003,.4],[2,.15]]]
};

// No samples or network. A celesta pin sounds only when it passes the reading head.
export class MusicBox {
  muted = false;
  last = -1;
  lastTime = -2;
  active = true;
  async unlock() {
    try {
      if (!this.ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return false;
        const c = new Audio();
        this.ctx = c;
        this.bus = c.createGain();
        this.bus.gain.value = this.muted ? 0 : .7;
        this.bus.connect(c.destination);
        const echo = c.createDelay(.6), gain = c.createGain();
        echo.delayTime.value = .35;
        gain.gain.value = .17;
        this.bus.connect(echo).connect(gain).connect(c.destination);
        gain.connect(echo);
      }
      if (this.ctx.state !== 'running') await this.ctx.resume();
      return this.ctx.state === 'running';
    } catch { return false; }
  }
  volume(muted, active = true) {
    this.muted = muted;
    this.active = active;
    if (this.ctx) this.bus.gain.setTargetAtTime(muted || !active ? 0 : .7, this.ctx.currentTime,.018);
  }
  tone(note, sound, delay=0, scale=1) {
    if (!this.ctx || this.muted || !this.active || this.ctx.state !== 'running') return;
    const c = this.ctx, start = c.currentTime + delay;
    const [dur,vol,partials] = timbres[sound];
    for (const [ratio,amp] of partials) {
      const osc = c.createOscillator(), gain = c.createGain();
      const onset = sound === 'pad' ? .45 : .008;
      osc.frequency.value = hz(note)*ratio;
      gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(vol*amp*scale,start+onset);
      gain.gain.exponentialRampToValueAtTime(.00001,start + dur / Math.max(1,ratio*.48));
      osc.connect(gain).connect(this.bus);
      osc.start(start);
      osc.stop(start+dur+.01);
    }
  }
  play(position) {
    const n = Math.min(BEATS-1,Math.floor(position*BEATS));
    if (n === this.last || !this.ctx || this.ctx.state !== 'running') return;
    this.last = n;
    if (this.ctx.currentTime-this.lastTime < .065) return;
    this.lastTime = this.ctx.currentTime;
    for (const [note,sound] of notesAt(n)) this.tone(note, sound);
  }
  whistle() {
    if (!this.ctx || this.muted || !this.active) return;
    const c = this.ctx;
    for (const [start, len, key] of [[0,.21,73],[.3,.58,74]]) {
      for (const k of [key,key-7,key+5]) {
        const t = c.currentTime + start;
        const osc = c.createOscillator(), gain = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(hz(k-3),t);
        osc.frequency.linearRampToValueAtTime(hz(k),t+.07);
        osc.frequency.linearRampToValueAtTime(hz(k-.6),t+len);
        gain.gain.setValueAtTime(0,t);
        gain.gain.linearRampToValueAtTime(.048,t+.06);
        gain.gain.linearRampToValueAtTime(0,t+len);
        osc.connect(gain).connect(this.bus);
        osc.start(t);
        osc.stop(t+len);
      }
    }
  }
  chime() {
    [38,50,57,62,66,69,74,81].forEach((n,i)=>this.tone(n, i<2 ? 'bass':'bell', i*.125,clamp(1.7-i*.09,1,1.5)));
  }
}
