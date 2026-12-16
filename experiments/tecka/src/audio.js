import {clamp} from './mechanics.js';
const note=(n)=>110*2**(n/12);

export class Sound{
  muted=false;
  start(){
    if(this.muted)return;
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    if(!this.ctx){
      try {
        this.ctx=new AC();
        const c=this.ctx, volume=this.volume=c.createGain(),limit=c.createDynamicsCompressor();
        volume.gain.value=.433;
        limit.threshold.value=-16;limit.knee.value=19;limit.ratio.value=5;
        volume.connect(limit).connect(c.destination);
        const delay=c.createDelay(.95),back=c.createGain(),low=c.createBiquadFilter(),amount=c.createGain();
        delay.delayTime.value=.288;low.type='lowpass';low.frequency.value=1700;
        back.gain.value=.227;amount.gain.value=.137;
        volume.connect(delay).connect(low).connect(back).connect(delay);low.connect(amount).connect(limit);
      } catch {
        this.muted=true;return;
      }
    }
    this.ctx.resume().catch(()=>{});
  }
  toggle(){
    this.muted=!this.muted;
    if(!this.muted)this.start();
    if(this.ctx?.state==='running')this.volume?.gain.setTargetAtTime(this.muted?0:.433,this.ctx.currentTime,.034);
  }
  pause(away){
    if(!this.ctx)return;
    (away?this.ctx.suspend():this.ctx.resume()).catch(()=>{});
  }
  tone({pitch=12,dur=.42,gain=.091,pan=0,delay=0,sweep=0,timbre='sine',attack=.02}={}){
    const c=this.ctx;
    if(this.muted||!this.volume||!c)return;
    const at=c.currentTime+delay, osc=c.createOscillator(),g=c.createGain(),p=c.createStereoPanner();
    p.pan.value=clamp(pan,-1,1);
    osc.type=timbre;
    osc.frequency.setValueAtTime(note(pitch),at);
    if(sweep)osc.frequency.exponentialRampToValueAtTime(note(pitch+sweep),at+dur*.91);
    g.gain.setValueAtTime(.0001,at);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002,gain),at+attack);
    g.gain.exponentialRampToValueAtTime(.0001,at+dur);
    osc.connect(g).connect(p).connect(this.volume);
    osc.start(at);osc.stop(at+dur+.065);
  }
  event(key,value,m){
    const play=args=>this.tone(args);
    const layer=['lend','cross'].includes(m.phase);
    if(key==='down'||key==='up') {
      if(!['dot','lend','cross'].includes(m.phase))return;
      const is=key==='down',pan=(value.a-.5)*.49;
      if(is||layer)play({pitch:is?(layer?8:21):19,pan,dur:layer?.22:.11,gain:layer?.093:.046,
        attack:.009,sweep:is?-2:1,timbre:layer?'triangle':'sine'});
    }
    if(key==='pin'||key==='seam'||key==='cross'){
      const base=key==='pin'?26:key==='seam'?21:10;
      play({pitch:base+2*value,dur:key==='pin'?.42:.85,gain:.141,pan:-.36+value*.21});
      play({pitch:base+9+2*value,dur:1.02,gain:.055,delay:.05,pan:.28});
      if(key!=='pin')play({pitch:base-16+value*2,dur:1.29,gain:.118,delay:.11,timbre:'triangle',sweep:-2.3});
    }
    if(key==='ratchet'){
      play({pitch:11+Math.floor(value*8),dur:.3,gain:.10,pan:.21*Math.sin(value*14),sweep:-1.6});
    }
    if(key==='phase'){
      if(['fold','split','align'].includes(value)){
        const n=value==='fold'?2:value==='split'?5:0;
        play({pitch:n-12,sweep:7.8,dur:1.48,gain:.131,attack:.21,timbre:'triangle'});
        play({pitch:n+16,sweep:-4.8,dur:1.16,gain:.072,attack:.18,pan:-.31});
        play({pitch:n+17,sweep:4.7,dur:1.31,gain:.064,attack:.21,pan:.36});
      }
      if(value==='wake'){
        for(const [i,p] of [-14,-7,0,9,16,19,23,26,31].entries()){
          play({pitch:p,dur:4.9+i*.157,gain:i<3?.158:.084,delay:.11+i*i*.045,attack:.28+i*.08,
            timbre:i<3?'triangle':'sine',pan:i%2===0?.34:-.34, sweep:i<2?2:0});
        }
        // The performance is synthesized from the recorded switches.
        const flow=m.stitch.flow.slice(-18), scale=[14,16,19,21,24,26,31];
        let time=.98;
        for(const [i,s] of flow.entries()){
          const p=scale[Math.max(0,Math.min(6,Math.round((s.twist*.5+.5)*6)))]+(s.rise<0?-12:0);
          play({pitch:p,dur:.76+s.force*.75,delay:time,gain:.045+s.force*.066,
            pan:s.rise*.61,timbre:i%5===0?'triangle':'sine',attack:.09});
          time+=4.2/Math.max(1,flow.length);
        }
      }
    }
  }
}
