// All audio is synthesized locally. Time comes from the audio clock, not the
// render loop: even on a slow GPU a call retains its pace and legato.
import {clamp} from './sea.js';
import {sample} from './voice.js';

const hz = (pitch,base=174.61) => base*Math.pow(2,pitch/4);

export class Sound {
  muted=false;
  start(){
    if(!window.AudioContext||this.muted)return;
    try {
      if(!this.ctx){
        const c=this.ctx=new AudioContext();
        const bus=this.bus=c.createGain();
        bus.gain.value=.61;
        bus.connect(c.destination);
        const delay=c.createDelay(),echo=c.createGain();
        delay.delayTime.value=.34;echo.gain.value=.235;
        bus.connect(delay).connect(echo).connect(delay);
        echo.connect(c.destination);
        // An almost inaudible, slow, beating water column.
        for(const f of [58.27,58.56,87.31]){
          const g=c.createGain(),o=c.createOscillator();
          o.frequency.value=f;g.gain.value=.026;o.connect(g).connect(bus);o.start();
        }
      }
      this.ctx.resume().catch(()=>{});
    } catch {this.muted=true}
  }
  toggle(){
    this.muted=!this.muted;
    if(!this.muted)this.start();
    if(this.bus)this.bus.gain.setTargetAtTime(this.muted?0:.61,this.ctx.currentTime,.025);
  }
  pause(away) {
    if(!this.ctx)return;
    (away?this.ctx.suspend():this.ctx.resume()).catch(()=>{});
  }
  // The brush controls an analogue whistle and its faint glassy overtone.
  brush(pitch) {
    if(!this.bus||this.muted)return;
    const c=this.ctx,t=c.currentTime;
    if(!this.pen){
      this.pen=[1,2.01].map((n,i)=>{
        const o=c.createOscillator(),g=c.createGain();
        o.frequency.value=hz(pitch)*n;g.gain.value=0;
        g.gain.setTargetAtTime(i?.028:.117,t,.05);
        o.connect(g).connect(this.bus);o.start();
        return {o,g,n};
      });
    }
    for(const {o,n} of this.pen)o.frequency.setTargetAtTime(hz(pitch)*n,t,.035);
  }
  lift(){
    if(!this.pen)return;
    const t=this.ctx.currentTime;
    for(const {o,g} of this.pen){g.gain.setTargetAtTime(0,t,.073);o.stop(t+.54)}
    this.pen=null;
  }
  chime(pitch,amp=.16,delay=0,base=349.22,length=1.6){
    if(!this.bus||this.muted)return;
    const c=this.ctx,t=c.currentTime+delay;
    for(const [n,gain] of [[1,amp],[2.013,amp*.12],[3.02,amp*.049]]){
      const o=c.createOscillator(),g=c.createGain();
      o.frequency.value=hz(pitch,base)*n;
      g.gain.setValueAtTime(0,t);
      g.gain.linearRampToValueAtTime(gain,t+.014);
      g.gain.exponentialRampToValueAtTime(.0001,t+length/n);
      o.connect(g).connect(this.bus);o.start(t);o.stop(t+length/n+.03);
    }
  }
  sing(stroke,seconds,{base=116.54,volume=.25,delay=0,soft=false}={}){
    if(!this.bus||this.muted)return;
    const c=this.ctx,t=c.currentTime+delay;
    for(const [n,ratio] of [[1,1],[2,.25],[2.995,.081],[1.008,.26]]){
      const o=c.createOscillator(),g=c.createGain();
      const f=part=>n*hz(sample(stroke,part,soft),base)*(1+.007*Math.sin(part*57));
      o.frequency.setValueAtTime(f(0)*.91,t);
      for(let j=1;j<=96;j++)o.frequency.exponentialRampToValueAtTime(f(j/96),t+j/96*seconds);
      const peak=ratio*clamp(volume,0,.24);
      g.gain.setValueAtTime(0,t);
      g.gain.linearRampToValueAtTime(peak,t+.16);
      g.gain.linearRampToValueAtTime(peak*.73,t+seconds*.8);
      g.gain.exponentialRampToValueAtTime(.0001,t+seconds+.35);
      o.connect(g).connect(this.bus);o.start(t);o.stop(t+seconds+.4);
    }
  }
}
