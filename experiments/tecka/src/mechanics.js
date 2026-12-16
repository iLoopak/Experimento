// The same switch lends movement. No scene depends on frame count or input
// speed. Phase names are internal; the opening doesn't preview the rules.
export const clamp = (x,lo=0,hi=1) => Math.max(lo,Math.min(hi,x));
export const mix = (a,b,t) => a+(b-a)*t;
export const soft = x => (x=clamp(x),x*x*(3-2*x));
export const TAU = Math.PI*2;
export const DOT_GOALS = [.34,.58,.82];
export const RADIUS = .064;
export const TRACK_LO = .045, TRACK_HI = .955;
const centred = (x,target,r=RADIUS) => Math.abs(x-target)<=r;

export function rng(seed) {
  return () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
}

function advance(p,dt,goal,pace=.46) {
  // A deliberately slow readable approach. Input still owns the stop.
  const slow=goal==null?1:mix(.22,1,soft((Math.abs(p.x-goal)-RADIUS)/.146));
  p.x+=dt*pace*slow*p.v;
  if(p.x<TRACK_LO){p.v=1;p.x=2*TRACK_LO-p.x}
  if(p.x>TRACK_HI){p.v=-1;p.x=2*TRACK_HI-p.x}
}
const piece = (x,v=1)=>({x,v});
const phasesForTrace = new Set(['dot','lend','cross','align']);

export class Game {
  constructor(emit=()=>{}){this.emit=emit;this.reset()}
  reset(){
    this.phase='dot';
    this.age=0;this.total=0;this.held=false;this.edgeAt=0;this.round=0;
    this.a=piece(.176);this.b=piece(.177,-1);
    this.nails=[];this.seams=[];this.bridges=[];this.tape=[];
    this.ring=0;this.loose=0;this.install=0;this.chamber=0;
    this.launched=false;this.between=0;this.armed=false;this.stitch=null;
  }
  to(phase){this.phase=phase;this.age=0;this.ring=0;this.edgeAt=this.total;this.emit('phase',phase)}
  input(held,commit=true){
    if(this.held===held)return;
    const run = this.total-this.edgeAt;
    if(phasesForTrace.has(this.phase) && run>=.035 && this.tape.length<360){
      this.tape.push([this.phase,this.held?1:0,clamp(run,.04,4.8),this.a.x,this.b.x]);
    }
    this.edgeAt=this.total;this.held=held;
    this.emit(held?'down':'up',{phase:this.phase,a:this.a.x,b:this.b.x});
    if(!held){
      if(this.phase==='dot' && this.ring>0 && this.ring<.98) this.loose=.75;
      if(this.phase==='align' && this.install>=1 && commit) this.release();
    }
  }
  release(){
    this.launched=true;this.stitch=this.pattern();
    this.to('wake');
  }
  lens(){
    // The positions of the original physical marks become the apertures, rather
    // than being thrown away after the input tutorial. The rub mirrors the fold.
    if(this.chamber===0)return this.nails[1]?.x??.58;
    return 1-(this.nails[0]?.x??.34);
  }
  goals(){
    if(this.phase==='dot')return [DOT_GOALS[this.round]??DOT_GOALS.at(-1),null];
    if(this.phase==='lend'||this.phase==='fold'){
      return this.round===0
        ?[this.nails[2]?.x??.81, .26+.46*(this.nails[1]?.x??.58)]
        :[this.nails[0]?.x??.34, .18+.27*(this.nails[2]?.x??.82)];
    }
    if(['split','cross','turn'].includes(this.phase))return [this.lens(),this.lens()];
    return [null,null];
  }
  ready(){
    const [a,b]=this.goals();
    return [a!=null&&centred(this.a.x,a),b!=null&&centred(this.b.x,b)];
  }
  crossing(){
    const gap=this.lens();
    const [walker,carrier,step] = this.chamber===0 ? [this.a,this.b,1] : [this.b,this.a,-1];
    const aligned=centred(carrier.x,gap,.073);
    const from = step*(walker.x-(gap-.081*step));
    const across=from>=-1e-6&&from<.162;
    return {gap,walker,carrier,step,aligned,across,stalled:across&&!aligned};
  }
  setCross(which){
    this.chamber=which;
    this.a=which===0?piece(.175):piece(.242);
    this.b=which===0?piece(.253):piece(.888,-1);
  }
  advance(dt,reduced=false){
    // Keep the non-interactive finale synchronized with the audio clock even
    // under software rendering. The rules below use smaller bounded steps.
    if(this.phase==='wake'||this.phase==='done'){this.step(Math.min(dt,.85),reduced);return}
    // Accumulate small steps for exact collisions and deterministic latch time.
    for(let n=Math.min(dt,.13);n>1e-8;n-=.016){
      const step=Math.min(n,.016);
      this.step(step,reduced);
    }
  }
  step(dt,reduced){
    this.age+=dt;this.total+=dt;this.loose=Math.max(0,this.loose-dt);
    this.between=Math.max(0,this.between-dt);
    if(this.phase==='dot'){
      const point=DOT_GOALS[this.round];
      if(!this.held) {
        this.ring=0;advance(this.a,dt,point,.36);
      } else if(centred(this.a.x,point)&&this.ring<1){
        this.ring=Math.min(1,this.ring+dt/.36);
        if(this.ring===1){
          this.nails.push({x:this.a.x,goal:point});
          this.emit('pin',this.nails.length);
          if(++this.round===DOT_GOALS.length){
            this.round=0;this.b=piece(.272);
            this.to('fold');
          }
        }
      }
    } else if(this.phase==='fold'){
      if(this.age>(reduced?.16:1.55))this.to('lend');
    } else if(this.phase==='lend'){
      if(this.between>0)return;
      const [a,b]=this.goals();
      if(this.held)advance(this.b,dt,b,.53);else advance(this.a,dt,a,.48);
      const [okA,okB]=this.ready();
      this.ring=okA&&okB?clamp(this.ring+dt/.24):0;
      if(this.ring>=1) {
        this.seams.push({a:this.a.x,b:this.b.x});
        this.emit('seam',this.seams.length);
        if(++this.round===2){this.setCross(0);this.to('split')}
        else {this.ring=0;this.between=.65;this.a.v=-1;this.b.v=-1}
      }
    } else if(this.phase==='split'||this.phase==='turn'){
      if(this.age>(reduced?.16:this.phase==='split'?1.7:1.18))this.to('cross');
    } else if(this.phase==='cross'){
      const {gap,walker,carrier,step,aligned}=this.crossing();
      const movingWalker=(this.chamber===0)!==this.held;
      if(!movingWalker) {advance(carrier,dt,gap,.53);return}
      const proposed=walker.x+step*.48*dt;
      const edge=gap-.081*step,far=gap+.081*step;
      walker.x=!aligned&&step*(walker.x-far)<0&&step*(proposed-edge)>0?edge:proposed;
      const limit=this.chamber===0?.89:.115;
      if((walker.x-limit)*step>=0){
        walker.x=limit;
        this.bridges.push({gap,heel:carrier.x,direction:step});
        this.emit('cross',this.chamber+1);
        if(this.chamber===0){this.setCross(1);this.to('turn')}
        else {this.to('align');this.install=0;this.chamber=2;this.stitch=this.pattern()}
      }
    } else if(this.phase==='align'){
      if(!this.held) this.armed=true;
      if(this.age>(reduced?.2:1.16) && this.held && this.armed) {
        const old=this.install;
        this.install=clamp(this.install+dt/2.5);
        if((this.install*10|0)>(old*10|0))this.emit('ratchet',this.install);
      }
    } else if(this.phase==='wake'){
      if(this.age>(reduced?6.6:8.45))this.to('done');
    }
  }
  pattern(){
    // Every actual transfer shapes a ribbon. Length and displacement encode
    // held time and positions; calibration marks and crossed apertures set the
    // ring axes and the shape of the closure. No per-run randomness here.
    const tape=this.tape.slice(-60);
    const seed=this.nails.reduce((v,p,i)=>Math.imul(v^Math.round(p.x*32768),7351+i),63073);
    const flow=tape.map((entry,i)=>{
      const [,held,span,a,b]=entry;
      return {angle:TAU*(i/Math.max(1,tape.length)+(a-b)*.067),
        rise:held?1:-1,length:.82+.57*Math.sqrt(span),
        twist:(a+b-1)*.92,force:clamp(.17+span*.43,.2,1.3)};
    });
    const orbits=this.nails.map((p,i)=>(p.x-DOT_GOALS[i])*.89);
    return {seed,flow,orbits,links:this.bridges.map(b=>b.heel), gates:this.bridges.map(b=>b.gap)};
  }
}
