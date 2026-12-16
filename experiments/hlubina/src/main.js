import { Stage } from './stage.js';
import { Sound } from './sound.js';
import { add, calls, miss, record, sample, scoreLine, staff } from './voice.js';
import { answer, archive, carry, signals, response } from './trails.js';
import { sizeCanvas, grain, clamp, smooth } from './sea.js';

const $=q=>document.querySelector(q);
const canvas=$('#echo'), sound=new Sound();
const mute=$('#mute'), still=$('#still'), replay=$('#replay');
const prompt=words=>{$('#prompt').textContent=words};
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=motion.matches;
let width,height,c,stage;
let phase='title',age=0,clock=0,dive=0,stamp=0;
let round=0,grid,score,recordings=[],stroke=[],missed=-1;
let held=null,key=null,lastTone=0;

function resize(){
  width=innerWidth;height=innerHeight;
  const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(4e6/(width*height)));
  stage.resize(width,height,dpr);
  c=sizeCanvas(canvas,width,height,dpr);
  grid=staff(calls[round],width,height);
}
function change(to){
  age=0;phase=to;document.body.dataset.phase=to;
  replay.hidden=to!=='draw'||grid.free;
}
function resetBrush(){
  sound.lift();held=null;key=null;lastTone=0;stroke=[];missed=-1;
}
function updateLabels(){
  still.setAttribute('aria-pressed',String(reduced));
  mute.setAttribute('aria-pressed',String(sound.muted));
  mute.setAttribute('aria-label',(sound.muted?'Zapnout':'Vypnout')+' zvuk (M)');
  still.setAttribute('aria-label',reduced?'Povolit pohyb':'Omezit pohyb');
}
function mark(filled){
  $('#marks').replaceChildren(...calls.map((_,i)=>{
    const step=document.createElement('i');
    step.className=i<filled?'done':i===filled?'current':'';
    return step;
  }));
}
function listen(){
  if(held!==null||phase==='sing')return;
  resetBrush();
  canvas.focus({preventScroll:true});
  grid=staff(calls[round],width,height);
  score=scoreLine(calls[round].notes);
  document.body.dataset.round=round+1;
  $('#guide').hidden=$('#progress').hidden=false;
  $('#songTitle').textContent=(round+1)+' / '+calls.length+'   '+calls[round].name.toUpperCase();
  mark(round);
  if(grid.free)return draw();
  change('sing');prompt(round===0?'Poslouchej. Sleduj světla.':'Poslouchej…');
  sound.sing(score,duration(),{soft:true});
}
function duration(){return .51*(score.length-1)+.47}
function draw(){
  change('draw');
  if(grid.free)prompt('Táhni od zlata k proudu. Melodii vymysli ty.');
  else if(round===0)prompt('Táhni ze zlatého bodu přes ostatní světla.');
  else if(grid.direction<0)prompt('Tentokrát zprava doleva.');
  else prompt('Odpověz jedním tahem.');
}
function begin(){
  if(phase!=='title'&&phase!=='done')return;
  sound.start();updateLabels();
  $('#cover').hidden=$('#end').hidden=true;
  round=0;recordings=[];resetBrush();dive=0;
  canvas.focus({preventScroll:true});
  sound.chime(2,.13,0,174.61);
  change('dive');
}
function judge(){
  sound.lift();held=null;
  missed=miss(stroke,grid);
  if(missed>=0){
    sound.chime(0,.1,0,98,.68);
    if(grid.free)prompt('Táhni až ke světlu úplně vpravo.');
    else if(stroke.at(-1)[0]+.06<missed/(score.length-1))prompt('Ještě jednou, až k poslednímu světlu.');
    else {
      const high=sample(stroke,missed/(score.length-1))<score[missed][1];
      prompt(high?'Zkus to znovu. U růžového světla výš.':'Zkus to znovu. U růžového světla níž.');
    }
    return;
  }
  key=null;
  stroke=record(stroke);change('carry');
  prompt(grid.free?'…':'');mark(round+1);
  sound.sing(stroke,1.52,{base:146.83,volume:.18});
  sound.chime(4,.085,.93);
}
function finish(){
  $('#guide').hidden=$('#progress').hidden=true;
  change('reunion');
  reply();
}
function reply(){
  sound.sing(recordings.at(-1),3.7,{base:87.31,volume:.22,delay:.71});
  for(const [i,p] of [0,2.34,4,6.34].entries())sound.chime(p,.096,2+i*.55,174.61,3.8);
}

function paint(dt){
  clock+=dt;age+=dt;
  const t=reduced?.52:clock;
  if(phase==='dive'){
    dive=reduced?1:smooth(age/1.53);
    if(dive===1)listen();
  } else if(phase==='sing'&&age>=duration())draw();
  else if(phase==='carry'&&age>=1.72){
    recordings.push(stroke);resetBrush();
    if(round===calls.length-1)finish();
    else {round++;listen()}
  } else if((phase==='reunion'||phase==='reply')&&age>=4.72){
    change('done');$('#end').hidden=false;
  }
  const returning=phase==='reunion'||phase==='done'||phase==='reply';
  const duet=returning?(phase!=='reunion'||reduced?1:smooth((age-.37)/3.7)):0;
  const shine=phase==='carry'?smooth(age*1.35)*(1-smooth((age-1.11)*1.71)):
    phase==='sing'?.15+.08*Math.sin(t*5):0;
  const charged=reduced?0:shine;
  stage.paint(t,{arrival:dive,duet,charge:charged,progress:recordings.length/calls.length,still:reduced});
  c.clearRect(0,0,width,height);
  stage.glow(c,t,charged);archive(c,stage,recordings);
  if(phase==='draw'||phase==='sing'){
    const listening=phase==='sing';
    signals(c,grid,score,stroke,t,{listening,fraction:listening?clamp(age/duration()):1,missed,key,held:held!==null});
  }
  if(phase==='carry')carry(c,stage,round,grid,stroke,clamp(age/1.15),reduced);
  if(returning && duet>0)response(c,stage,recordings.at(-1),phase==='done'?1:(age-.72)/3.7);
  if((phase==='reunion'||phase==='reply')&&age>.72&&age<4.64){
    answer(c,recordings.at(-1),width,height,(age-.72)/3.7,reduced);
  }
}
function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden)return;
  const dt=(now-stamp)*.001;
  if(dt<(phase==='draw'&&!reduced?1/64:1/35))return;
  stamp=now;paint(dt);
}

canvas.addEventListener('pointerdown',e=>{
  if(phase!=='draw'||held!==null||!e.isPrimary||e.button!==0)return;
  const [x,y]=grid.points[0];
  const distance=Math.hypot(e.clientX-x,e.clientY-y);
  if(distance>Math.max(grid.radius*1.93,39)){
    prompt('Začni tažením ze zlatého světla.');return;
  }
  resetBrush();canvas.focus({preventScroll:true});
  held=e.pointerId;canvas.setPointerCapture(held);
  stroke=[[0,score[0][1]]];
  prompt(grid.free?'Výš a níž, jak chceš.':'');
  sound.start();sound.brush(stroke[0][1]);sound.chime(stroke[0][1],.1);
});
function track(e){
  const u=clamp(grid.fraction(e.clientX)),p=grid.pitch(e.clientY);
  if(u===0)return;
  add(stroke,u,p);sound.brush(p);
  const i=Math.round(u*(score.length-1));
  if(!grid.free&&i>lastTone&&Math.abs(p-score[i][1])<.52){
    sound.chime(p,.095);lastTone=i;
  }
}
canvas.addEventListener('pointermove',e=>{
  if(held!==e.pointerId)return;
  const path=e.getCoalescedEvents?.();
  if(path?.length)for(const step of path)track(step);
  else track(e);
});
canvas.addEventListener('pointerup',e=>{
  if(held!==e.pointerId)return;
  track(e);judge();
});
function cancel(){
  if(held===null)return;
  resetBrush();draw();
}
for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,cancel);
window.addEventListener('blur',cancel);

// No timing or pointer precision is needed to play on a keyboard.
function keys(code){
  if(!key){
    resetBrush();key={i:0,pitch:score[0][1]};
  }
  if(code==='ArrowUp')key.pitch=Math.min(4,key.pitch+1);
  if(code==='ArrowDown')key.pitch=Math.max(0,key.pitch-1);
  if(code==='ArrowLeft'&&key.i>0)key.pitch=stroke[--key.i][1],stroke.pop();
  if(code==='Enter'||code===' '||code==='ArrowRight'){
    if((!grid.free||key.i===0)&&key.pitch!==score[key.i][1]){
      prompt((key.pitch>score[key.i][1]?'↓ Níž':'↑ Výš')+' · Enter potvrzuje tón.');
      return;
    }
    add(stroke,key.i/(score.length-1),key.pitch);
    if(++key.i===score.length)return judge();
  }
  sound.chime(key.pitch,.101,0,174.61,.64);
  const goal=score[key.i][1];
  const word=grid.free&&key.i>0?'Tón podle tebe':goal===key.pitch?'Sedí':goal>key.pitch?'Výš':'Níž';
  prompt(word+' · ↑ ↓ tón · Enter potvrdit');
}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const code=e.key;
  if(code==='m'||code==='M'){if(!e.repeat)mute.click();return}
  if((code==='Enter'||code===' ')&&e.target.matches('button'))return;
  const confirm=code==='Enter'||code===' ';
  if(e.repeat&&confirm)return;
  if(confirm&&(phase==='title'||phase==='done')){e.preventDefault();begin();return}
  if(phase!=='draw'||held!==null)return;
  if(code==='Escape'){resetBrush();draw();return}
  if(!grid.free&&(code==='r'||code==='R')){listen();return}
  if(!confirm&&!code.startsWith('Arrow'))return;
  e.preventDefault();canvas.focus({preventScroll:true});
  keys(code);
});
document.addEventListener('visibilitychange',()=>{
  stamp=performance.now();sound.pause(document.hidden);if(document.hidden)cancel();
});
function boot(){
  canvas.tabIndex=-1;
  try {
    stage=new Stage($('#water'),$('#creatures'));grain($('#grain'));
    resize();updateLabels();paint(0);
  } catch(error) {
    console.error(error);
    $('#error').hidden=false;return;
  }
  still.onclick=()=>{reduced=!reduced;updateLabels();still.blur()};
  mute.onclick=()=>{sound.toggle();updateLabels();mute.blur()};
  replay.onclick=()=>{if(phase==='draw')listen()};
  $('#again').onclick=()=>{
    if(phase!=='done')return;
    sound.start();$('#end').hidden=true;canvas.focus({preventScroll:true});
    change('reply');reply();
  };
  $('#go').disabled=false;
  $('#go').onclick=$('#restart').onclick=begin;
  window.addEventListener('resize',()=>{cancel();resize()});
  motion.addEventListener('change',()=>{reduced=motion.matches;updateLabels()});
  stamp=performance.now();requestAnimationFrame(frame);
}
boot();
