import { Ride, BEATS, DURATION, LENGTH, places, civilTime, station, clamp } from './score.js';
import { MusicBox } from './audio.js';
import { makeStage } from './stage.js';

const $ = id => document.getElementById(id);
const {body} = document;
const canvas = $('world');
const ride = new Ride(), music = new MusicBox();
const keys = new Set();
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
let stage, drag, reduced=motionPreference.matches, guide=true, whistle=0, toast;
let last=performance.now(), t=0, lastP=0, velocity=0, lastToot=-Infinity, raf;

function caption(msg) {
  $('notice').textContent=msg;
  clearTimeout(toast);
  toast=setTimeout(()=>$('notice').textContent='',1650);
}

function icon(node, href, label, active) {
  node.querySelector('use').setAttribute('href','#'+href);
  node.title=label;
  node.setAttribute('aria-label',label);
  if(active!==undefined) node.setAttribute('aria-pressed',String(active));
}

function applyOptions() {
  body.dataset.still=String(reduced);
  icon($('motionControl'),reduced?'still':'motion',reduced?'Povolit plný pohyb':'Omezit pohyb',reduced);
  icon($('sound'),music.muted?'muted':'speaker',music.muted?'Zapnout zvuk (M)':'Ztlumit zvuk (M)',music.muted);
}

async function unlock() {
  if(!music.muted && !(await music.unlock())) {
    music.volume(true);
    applyOptions();
    caption('Zvuk není dostupný');
  }
}

function syncPausing() {
  music.volume(music.muted,!ride.paused && !document.hidden);
  icon($('toggle'),ride.paused?'play':'pause',ride.paused?'Pokračovat (mezerník)':'Pozastavit (mezerník)');
}

function setPhase() {
  const phase=ride.phase;
  body.dataset.phase=phase;
  $('intro').hidden=$('start').parentElement.hidden=phase!=='ready';
  $('now').hidden=$('controls').hidden=phase!=='playing';
  $('outro').hidden=phase!=='done';
  if(phase==='done') $('restart').focus({preventScroll:true});
  if(phase==='coda') {
    keys.clear();
    music.chime();
  }
}

function start() {
  ride.start();
  music.last=-1;
  lastP=0;
  velocity=0;
  setPhase();
  guide=true;
  updateReadout();
  syncPausing();
  unlock();
  last=performance.now();
  $('start').blur();
}
function pause() {
  if(ride.phase!=='playing') return;
  ride.paused=!ride.paused;
  syncPausing();
  if(!ride.paused) unlock();
}

function toot() {
  if(ride.phase!=='playing' || performance.now()-lastToot<700) return;
  lastToot=performance.now();
  whistle=1;
  if(!ride.paused) music.whistle();
}

function sound() {
  music.volume(!music.muted,!ride.paused && !document.hidden);
  applyOptions();
  if(!music.muted) unlock();
  caption(music.muted?'Zvuk vypnutý':'Zvuk zapnutý');
}

function move(p) {
  ride.seek(p);
  guide=false;
}
function release() {
  drag=undefined;
  ride.scrubbing=false;
  canvas.classList.remove('dragging');
}

function bind() {
  for(const [at] of places) {
    const mark=document.createElement('i');
    mark.style.left=(100*at/LENGTH)+'%';
    $('marks').append(mark);
  }
  $('sound').addEventListener('click',sound);
  $('motionControl').addEventListener('click',()=>{
    reduced=!reduced;
    applyOptions();
    caption(reduced?'Omezený pohyb':'Plný pohyb');
  });
  $('start').addEventListener('click',start);
  $('restart').addEventListener('click',start);
  $('toggle').addEventListener('click',pause);
  $('toot').addEventListener('click',toot);
  $('position').addEventListener('input',e=>move(Number(e.currentTarget.value)/1000));
  $('position').addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0) return;
    ride.scrubbing=true;
    $('position').setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointerdown',e=>{
    if(ride.phase!=='playing' || !e.isPrimary || e.button!==0) return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:ride.position,moved:false};
    canvas.setPointerCapture(e.pointerId);
    ride.scrubbing=true;
    canvas.classList.add('dragging');
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId) return;
    const dx=e.clientX-drag.x;
    if(Math.abs(dx)>5) drag.moved=true;
    if(drag.moved) move(drag.start-dx/Math.min(innerWidth,innerHeight*1.72)*.158);
  });
  canvas.addEventListener('pointerup',e=>{
    if(drag && !drag.moved && stage.onTrain(e.clientX,e.clientY)) toot();
  });
  for (const evt of ['pointerup','pointercancel','lostpointercapture']) {
    window.addEventListener(evt,e=>{if(e.isPrimary && (!drag||e.pointerId===drag.id)) release();});
  }
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey) return;
    if(e.code==='KeyM'&&!e.repeat) return sound();
    if(e.code==='KeyH'&&!e.repeat) return toot();
    if(e.code==='Space'||e.code==='Enter') {
      if(e.target instanceof HTMLButtonElement && e.code==='Enter') return;
      if(e.code==='Space' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return;
      e.preventDefault();
      if(e.repeat) return;
      if(ride.phase==='ready'||ride.phase==='done') start();
      else if(ride.phase==='playing') pause();
    } else if(ride.phase==='playing' && ['ArrowLeft','ArrowRight'].includes(e.code)) {
      e.preventDefault();
      if(!e.repeat) move(ride.position+(e.code==='ArrowLeft'?-1:1)/BEATS);
      keys.add(e.code);
    }
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{keys.clear();release();});
  document.addEventListener('visibilitychange',()=>{
    last=performance.now();
    keys.clear();
    release();
    syncPausing();
  });
  motionPreference.addEventListener('change',e=>{reduced=e.matches;applyOptions();});
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    fail();
  });
}

function updateReadout() {
  const p=ride.position;
  if(ride.phase!==body.dataset.phase) setPhase();
  $('guide').hidden=!(guide&&ride.phase==='playing'&&p<.081);
  if(ride.phase==='ready'||ride.phase==='done') return;
  const time=civilTime(p), location=station(p);
  if($('clock').textContent!==time) {
    $('clock').textContent=time;
    $('position').setAttribute('aria-valuetext',time);
  }
  if($('place').textContent!==location) $('place').textContent=location;
  const value=Math.round(p*1000);
  if(Number($('position').value)!==value) $('position').value=String(value);
  $('marks').style.setProperty('--distance',(p*100)+'%');
}

function frame(now) {
  const dt=clamp((now-last)/1000,0,.25);
  last=now;
  raf=requestAnimationFrame(frame);
  if(document.hidden) return;
  if(!reduced&&!ride.paused&&!ride.scrubbing) t+=dt;
  whistle=Math.max(0,whistle-dt*1.12);
  const direction=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
  if(direction && ride.phase==='playing') move(ride.position+direction*dt*.073);
  if(!direction || ride.position===1) ride.advance(dt);
  const speed=(ride.position-lastP)*DURATION/Math.max(.001,dt);
  velocity+=(clamp(speed,-2,2)-velocity)*clamp(dt*7);
  lastP=ride.position;
  if(ride.phase==='playing') music.play(ride.position);
  updateReadout();
  stage.frame(ride,t,velocity,whistle,reduced);
}

function fail() {
  cancelAnimationFrame(raf);
  music.volume(true);
  $('error').hidden=false;
  $('reload').onclick=()=>location.reload();
}

try {
  stage=makeStage(canvas);
  bind();
  applyOptions();
  $('start').disabled=false;
  $('start').querySelector('span').textContent='Natáhnout strojek';
  frame(performance.now());
} catch(error) {
  console.error(error);
  fail();
}
