import {Board} from './board.js';
import {Sound} from './audio.js';
import {Game} from './mechanics.js';

const $=q=>document.querySelector(q);
const slab=$('#game'), prompt=$('#prompt'), hint=$('#hint'), stamp=$('#stamp');
const restart=$('#restart'), mute=$('#mute'), motion=$('#motion'), progress=$('#charge');
const media=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=media.matches,board=null,held=null,key=null,last=0,uiTime=-1,phaseBefore='none';
const sound=new Sound();
const model=new Game((key,value)=>{
  sound.event(key,value,model);
  if(board?.rows&&!reduced&&['pin','seam','cross'].includes(key)){
    const i=key==='cross'?value-1:key==='seam'?1:0;
    const x=board.translate(i===0?model.a.x:model.b.x);
    board.burst(x,board.rows[i],value*.61,key==='pin'?'#6c4a31':'#ffb875',model.total);
  }
});

const set=(el,text)=>{if(el.textContent!==text)el.textContent=text};
function panel(){
  const m=model,{phase,held:pressed,round,age}=m;
  const [a,b]=m.ready(),plain=phase==='dot',isEnd=phase==='done';
  const near=plain&&a;
  // Mirrored in the render. Values expose visible states, never hidden input or
  // a way to skip the story, and aid both regression tests and the readout.
  slab.dataset.onA=a?'yes':'no';slab.dataset.onB=b?'yes':'no';
  slab.dataset.count=String(m.nails.length);
  slab.dataset.seams=String(m.seams.length);
  slab.dataset.crossed=String(m.bridges.length);
  slab.dataset.held=String(pressed);
  const title2={
    fold:'…',lend:pressed?'Teď běží rub.':'Teď běží líc.',
    split:'Z úchytu je mezera.',turn:'Teď je na řadě rub.',
    align:!m.armed?'Pusť.':m.install>=1?'Teď pusť.':'Sevři oba kraje.',
    wake:'',done:'Z jedné tečky.'
  };
  let line=title2[phase]??'Zastav tečku v kroužku.', detail='';
  let meta='',value=0;
  if(plain) {
    if(pressed&&!a&&m.ring<.98)line='Mimo kroužek.';
    if(pressed&&m.ring>=.98)line='Sedí.';
    detail=pressed?(m.ring>=.98?'Pusť. Úchyt zůstane.':near?'Ještě chvíli drž.':'Pusť a počkej u dalšího kroužku.')
      :matchMedia('(pointer: coarse)').matches?'Podrž prst na ploše.':'Podrž mezerník nebo tlačítko myši.';
    meta=m.nails.length>0?'● '.repeat(m.nails.length)+'○ '.repeat(3-m.nails.length):'';
  }
  if(phase==='fold')line='Na druhé straně něco běží.';
  if(phase==='lend'){
    detail=pressed
      ?(b&&!a?'Pusť. Rub zůstane stát.':a?'Drž, ať rub dojede do pole.':'Pusť, chceš-li posunout líc.')
      :(a&&!b?'Podrž. Líc zůstane stát.':b?'Nech líc dojet do pole.':'Podrž, chceš-li posunout rub.');
    meta=round===1?'DRUHÝ SPOJ':'SPOJ OBA BODY';
  }
  if(phase==='cross'){
    const {aligned,stalled}=m.crossing();
    const top=m.chamber===0;
    const holdingBridge=pressed===top;
    slab.dataset.bridge=aligned?'in':'out';
    slab.dataset.stalled=String(stalled);
    line=aligned?'Most je na místě.':stalled?'Tečka čeká u mezery.':'Posuň most do výřezu.';
    detail=aligned
      ?(top?'Pusť. Tečka přejde.':'Podrž. Tečka přejde.')
      :(top?'Podrž a posuň most.':'Pusť a posuň most.');
    if(aligned&&!holdingBridge)detail='Nech ji přejít.';
    meta=top?'PŘECHÁZÍ LÍC':'PŘECHÁZÍ RUB';
  } else {
    slab.dataset.bridge='out';slab.dataset.stalled='false';
  }
  if(phase==='align') {
    detail=m.install>=1?'':'Podrž, dokud do sebe části nezapadnou.';
    if(!m.armed)detail='Obě části jsou volné.';
    value=m.install;
  }
  if(phase==='done')detail='Konec.';
  if(phaseBefore!==phase){
    document.body.dataset.phase=phase;
    restart.hidden=!isEnd;
    progress.hidden=phase!=='align';
    if(isEnd)restart.focus({preventScroll:true});
  }
  set(prompt,line);set(hint,detail);set(stamp,meta.trim());
  progress.style.setProperty('--charge',value.toFixed(3));progress.setAttribute('aria-valuenow',String(Math.round(value*100)));
  phaseBefore=phase;
}
function buttons(){
  mute.setAttribute('aria-pressed',String(sound.muted));
  mute.setAttribute('aria-label',sound.muted?'Zapnout zvuk (M)':'Vypnout zvuk (M)');
  motion.setAttribute('aria-pressed',String(reduced));
  motion.setAttribute('aria-label',reduced?'Povolit doprovodný pohyb':'Omezit doprovodný pohyb');
}
function resize(){board.resize(innerWidth,innerHeight)}
function input(down,commit=true){if(down)sound.start();model.input(down,commit);panel()}
function release(commit=true){held=null;key=null;input(false,commit)}
function draw(t){
  requestAnimationFrame(draw);
  if(document.hidden)return;
  const dt=(t-last)/1000;
  if(dt<(1/61))return;
  last=t;model.advance(dt,reduced);
  if(t-uiTime>58||phaseBefore!==model.phase){panel();uiTime=t}
  board.draw(model,model.total,reduced);
}
function boot(){
  try{
    board=new Board($('#back'),$('#world'),$('#ink'));
    resize();buttons();panel();board.draw(model,0,reduced);
  }catch(e){
    $('#warning').hidden=false;
    console.error(e);return;
  }
  slab.addEventListener('pointerdown',e=>{
    if(held!==null||key!==null||!e.isPrimary||e.button!==0||e.target.closest('button')||model.phase==='done')return;
    e.preventDefault();slab.focus({preventScroll:true});
    held=e.pointerId;slab.setPointerCapture(held);input(true);
  });
  slab.addEventListener('pointerup',e=>{if(held===e.pointerId)release()});
  for(const name of ['pointercancel','lostpointercapture'])slab.addEventListener(name,e=>{if(held===e.pointerId)release(false)});
  slab.addEventListener('contextmenu',e=>{if(!e.target.closest('button'))e.preventDefault()});
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key.toLowerCase()==='m'&&!e.repeat){mute.click();return}
    if(e.code!=='Space'&&e.key!=='Enter')return;
    if(e.target.closest?.('button')||e.repeat||held!==null||key!==null||model.phase==='done')return;
    e.preventDefault();key=e.code;input(true);
  });
  window.addEventListener('keyup',e=>{
    if(key!==null&&key===e.code){e.preventDefault();release()}
  });
  window.addEventListener('blur',()=>release(false));
  document.addEventListener('visibilitychange',()=>{
    last=performance.now();sound.pause(document.hidden);if(document.hidden)release(false);
  });
  window.addEventListener('resize',resize);
  media.addEventListener('change',()=>{reduced=media.matches;buttons()});
  mute.onclick=()=>{sound.toggle();buttons()};
  motion.onclick=()=>{reduced=!reduced;buttons()};
  restart.onclick=()=>{
    release(false);model.reset();board.particles=[];
    board.cosmos?.reset();slab.focus({preventScroll:true});panel();
  };
  last=performance.now();requestAnimationFrame(draw);
}
boot();
