import {CARDS,DROPS,FOES,META,STYLES,WAVES,ARENAS,SPEEDS,arenaForWave,LIMIT,advance,newRun,getStats,sharpenCost,mendCost,sharpen,mend,
 startWave,pickCard,drain,pulse,take,buyNode,record,restoreArchive} from './sim.mjs';
import {SketchRenderer,CanvasSketch} from './ink.mjs';

const $=(id)=>document.getElementById(id);
const field=$('field'), sheet=$('sheet'), hardware=$('hardware');
const SAVE_PREFIX='experimento-mimo-linky-v1';
function load(key){try{return JSON.parse(localStorage.getItem(SAVE_PREFIX+key));}catch{return null;}}
function save(key,d){try{localStorage.setItem(SAVE_PREFIX+key,JSON.stringify(d));}catch{/* File storage can be disabled. */}}
const prefs=load(':prefs')??{};
let muted=prefs.muted===true, reduced=typeof prefs.reduced==='boolean'?prefs.reduced:matchMedia('(prefers-reduced-motion: reduce)').matches;
let archive=restoreArchive(load(':archive'));
const u=new URL(location.href), seeded=u.searchParams.get('list');
const fixed=seeded!==null&&/^\d{1,10}$/.test(seeded)?Number(seeded)>>>0:null;
const randomSeed=()=>{try{return crypto.getRandomValues(new Uint32Array(1))[0];}catch{return Date.now()>>>0;}};
let run=newRun(fixed??randomSeed(),archive.nodes), paused=false, speed=1, book=false, archiveGain=0, firstStain=false;
let lastSignature='',pickSignature=null, attrSig='', calloutTime=0, flashTime=0, focusChoice=false;
const di=(n,d=1)=>Number(n).toLocaleString('cs-CZ',{maximumFractionDigits:d});
const pad=(n)=>String(n).padStart(2,'0');
const pretty=(n)=>pad(Math.floor(n/60))+':'+pad(Math.floor(n%60));
const active=()=>run.phase==='wave'&&!paused&&!book;
function updatePrefs(){
 $('sound').setAttribute('aria-pressed',String(!muted));$('sound').querySelector('span').textContent=muted?'vyp':'zap';
 $('motion').setAttribute('aria-pressed',String(reduced));$('motion').querySelector('span').textContent=reduced?'méně':'plný';
 save(':prefs',{muted,reduced});
}
updatePrefs();
let art;
try{art=new SketchRenderer(field);document.body.dataset.renderer='three';}
catch{art=new CanvasSketch(field);document.body.dataset.renderer='canvas';}

let audio=null, gain=null, fired=-Infinity;
const previousSfx=new Map();
function wakeAudio(){
 if(muted)return;
 try{
  if(!audio){audio=new AudioContext();gain=audio.createGain();gain.gain.value=.14;gain.connect(audio.destination);}
  if(audio.state==='suspended')audio.resume().catch(()=>{});
 }catch{/* not needed for play */}
}
function ping(freq,kind,dur,volume,delay=0,to=0){
 if(muted||!audio||audio.state!=='running')return;
 const t=audio.currentTime+delay,osc=audio.createOscillator(),g=audio.createGain();
 osc.type=kind;osc.frequency.value=freq; if(to)osc.frequency.exponentialRampToValueAtTime(to,t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 osc.connect(g).connect(gain);osc.start(t);osc.stop(t+dur+.01);
}
function play(kind,detail){
 if(audio&&['fire','kill','pickup','pulse','hurt','wind'].includes(kind)){
  const interval=kind==='kill'?.072:kind==='hurt'?.12:kind==='wind'?.4:.034;
  if(audio.currentTime-(previousSfx.get(kind)??-Infinity)<interval)return;
  previousSfx.set(kind,audio.currentTime);
 }
 if(kind==='fire'){if(!audio||audio.currentTime-fired<.19)return;fired=audio.currentTime;ping(detail?.style==='pruraz'?215:302,'triangle',.067,.32,0,86);}
 if(kind==='kill')ping(460,'sine',.051,.15,0,345);
 if(kind==='hurt')ping(93,'triangle',.24,.42,0,45);
 if(kind==='clear'||kind==='draft'||kind==='tune')for(let i=0;i<3;i++)ping([392,465,587][i],'sine',.34,.25,i*.11);
 if(kind==='pickup')for(let i=0;i<3;i++)ping([392,587,784][i],'triangle',.19,.25,i*.06);
 if(kind==='pulse'){ping(171,'triangle',.30,.53,0,67);ping(303,'sine',.38,.22,.025,187);}
 if(kind==='boss')for(let i=0;i<2;i++)ping([98,138][i],'triangle',.42,.34,i*.14);
 if(kind==='wind')for(let i=0;i<3;i++)ping([176,185,197][i],'sine',.25,.25,i*.19);
 if(kind==='won')for(let i=0;i<6;i++)ping([261,392,523,659,784,1046][i],'sine',.93,.35,i*.12);
 if(kind==='lost')for(let i=0;i<3;i++)ping([349,261,175][i],'sine',.56,.26,i*.16);
}
function say(text){$('announce').textContent=text;}
function message(text,seconds=1.6){
 $('field-callout').textContent=text;$('field-callout').hidden=false;calloutTime=seconds;say(text);
}
function flash(name,secs){
 $('field-flash').className='field-flash '+name;flashTime=secs;
}
function feed(events){
  if(!events.length)return;
  art.events(events,reduced);
  for(const a of events){
   play(a.kind,a.detail);
   if(a.kind==='hurt')flash('damage',.19);
   if(a.kind==='start')say('Vlna '+run.wave+' z '+WAVES.length+'. '+arenaForWave(run.wave).name+'.');
   if(a.kind==='blot'&&!firstStain){firstStain=true;message('Zničený nepřítel zanechal skvrnu.',1.9);}
   if(a.kind==='pulse'){flash('pulse',.26);message(a.detail?'Odpálené skvrny: '+a.detail:'Zásah kolem věže.',1.15);}
   if(a.kind==='pickup'){message(DROPS[a.detail].name+' · '+DROPS[a.detail].caption,1.7);}
   if(a.kind==='pickupSpawn')say('Bonus k sebrání. Stiskni C.');
   if(a.kind==='boss')message('Pozor: '+FOES[a.detail].name+'.',1.8);
   if(a.kind==='interrupt')message('Úder přerušen.',1.25);
   if(a.kind==='bossDown')message('Boss poražen.',1.8);
   if(a.kind==='clear'){calloutTime=0;$('field-callout').hidden=true;say('Vlna '+run.wave+' ubráněna. Vyber vylepšení.');}
   if(a.kind==='lost'||a.kind==='won'){
    archiveGain=record(archive,run);save(':archive',archive);
    message(a.kind==='won'?'Všech 9 vln ubráněno.':'Věž padla.',2.15);
   }
  }
}

const enemyGlyph={tecka:'●',sipka:'➤',roj:'⋮',spona:'⬡',skrt:'✚',delivec:'◧',savac:'⊙',prelud:'◇',razitko:'▤',guma:'▰'};
const enemyTags=w=>{
 const row=WAVES[Math.max(0,Math.min(WAVES.length-1,w-1))];
 return '<div class="tags">'+[...new Set([...row.mix,...row.boss?[row.boss]:[]])].map(k=>'<span class="tag"><i aria-hidden="true">'+enemyGlyph[k]+'</i>'+FOES[k].name+'</span>').join('')+'</div>';
};
const actionBtn=(id,label,cls='primary',more='')=>'<button type="button" class="'+cls+'" data-action="'+id+'" '+more+'>'+label+'</button>';
const overline=txt=>'<div class="overline">'+txt+'</div>';
function note(w){
 const id=Math.max(1,Math.min(WAVES.length,w));
 return '<div class="note-block"><b>Vlna '+id+' / '+WAVES.length+'</b>'+WAVES[id-1].note+enemyTags(id)+'</div>';
}
function mapView(w,help=true){
 const a=arenaForWave(w), which=ARENAS.indexOf(a)+1;
 const P=([x,z])=>[39+x*2.35,31+z*2.35].map(x=>x.toFixed(2)).join(',');
 const contour='<circle cx="39" cy="31" r="26" fill="#faf0d3" stroke="#142936" stroke-width="1.5"/>';
 const routes=(a.gates.length?a.gates:[{a:0,turns:[]},{a:1.6,turns:[]},{a:3.14,turns:[]},{a:4.7,turns:[]}]).map(k=>{
   const start=[Math.cos(k.a)*LIMIT,Math.sin(k.a)*LIMIT];
   return '<polyline points="'+[P(start),...k.turns.map(P),P([0,0])].join(' ')+'" fill="none" stroke="'+(a===ARENAS[2]?'#25646a':'#bd3723')+'" stroke-width="'+(a.gates.length?3:2)+'" stroke-linecap="round" stroke-linejoin="round"/><circle cx="'+P(start).split(',')[0]+'" cy="'+P(start).split(',')[1]+'" r="2.8" fill="#142936"/>';
 }).join('');
 const svg='<svg aria-hidden="true" viewBox="0 0 78 62">'+contour+routes+'<path d="M34 28h10v9H34z" fill="#142936"/></svg>';
 return '<div class="arena-map" data-map="'+a.id+'">'+svg+'<div><strong>Aréna '+which+'/3 · '+a.name+'</strong><p>'+a.map+'</p>'+
   (help?'<p>'+a.help+'</p>':'')+'</div></div>';
}
function nodeSheet(){
 return overline('Platí pro příští hru')+
  '<h2>Trvalá vylepšení</h2><p class="deck">Body získáš při prvním dokončení 2., 4., 6. a 9. vlny a při první výhře s každým typem střelby. Inkoust z jednotlivých her se nepřenáší.</p>'+
  '<div class="nodes-header">BODY: '+archive.notes+' · NEJLEPŠÍ VÝSLEDEK: '+archive.best+'/'+WAVES.length+'</div>'+
  '<div class="tree">'+Object.entries(META).map(([id,node])=>{
    const owned=archive.nodes.includes(id),locked=node.requires&&!archive.nodes.includes(node.requires);
    const ok=!owned&&!locked&&archive.notes>=node.cost;
    return '<button type="button" class="node'+(node.requires?' child':'')+(owned?' owned':'')+'" data-node="'+id+'" '+(ok?'':'disabled')+'><b>'+
      node.name+'</b><span class="node-cost">'+(owned?'Odemčeno':locked?'Vyžaduje: '+META[node.requires].name:node.cost+(node.cost===1?' bod':' body'))+
      '</span><span class="diff">'+node.form+' '+di(node.from)+' → '+di(node.to)+(id==='stopa'?' s':'')+'</span></button>';
  }).join('')+'</div>'+
  '<div class="actionline">'+actionBtn('book','Zpět','primary','id="back-to-run"')+'</div>';
}
function phaseSheet(){
 if(book)return nodeSheet();
 const here=arenaForWave(run.wave), ai=ARENAS.indexOf(here)+1;
 switch(run.phase){
  case 'ready':return overline('3 arény · 9 vln')+
    '<h2>Ubraň věž.</h2><p class="intro-p">Věž střílí sama. Mezi vlnami vybíráš střelbu a utrácíš inkoust za poškození nebo opravy.</p>'+
    mapView(1,false)+'<div class="actionline">'+actionBtn('go','Začít','primary','id="go"')+actionBtn('book','Trvalá vylepšení','secondary')+'</div>';
  case 'wave':return overline('Aréna '+ai+'/3 · '+here.name)+'<h2>'+(WAVES[run.wave-1].boss?FOES[WAVES[run.wave-1].boss].name:'Vlna '+run.wave+' z '+WAVES.length)+'</h2>'+
    '<p class="deck">'+WAVES[run.wave-1].note+'</p>'+
    '<div class="statusline"><span>NEPŘÁTELÉ</span><output id="waveprogress"></output></div><div class="progress" aria-hidden="true"><span id="wavefill"></span></div>'+
    (run.wave>=2?
      '<button class="pulse-btn" type="button" id="pulse" data-action="pulse" aria-keyshortcuts="E" disabled><span class="fill"></span><b>Odpálit skvrny</b><span id="charge">00 %</span><kbd>E</kbd></button>'+
      '<p class="deck" style="margin-top:6px">Zasáhne nepřátele u skvrn i těsně kolem věže.</p>'+
      '<div id="pickup-ui" hidden></div><div id="buff" class="buff" hidden></div>':
      '<p class="deck" style="margin-top:10px">První typ střelby vybereš, až ubráníš vlnu.</p>')+
    '<div class="actionline arena-select" aria-label="Ovládání vlny">'+actionBtn('pause','Pauza <kbd>P</kbd>','tiny','id="pause-button" aria-keyshortcuts="P"')+
    '<span class="sr-only" id="speed-label">Rychlost simulace</span>'+
    SPEEDS.map(v=>actionBtn('speed',v+'×','tiny rate','data-rate="'+v+'" aria-pressed="'+(speed===v)+'" aria-label="Rychlost '+v+'×" aria-keyshortcuts="'+v+'"')).join('')+'</div>';
  case 'draft':{
   const first=run.wave===1;
   return overline('Vlna '+run.wave+' ubráněna')+'<h2>'+ (first?'Vyber střelbu.':'Vyber vylepšení.')+'</h2>'+
    '<p class="deck">Jeden výběr zdarma. Platí do konce této hry.</p>'+
    '<div class="card-grid">'+run.offers.map((id,i)=>{
      const card=CARDS[id];
      return '<button type="button" class="draft-card" data-card="'+id+'" aria-keyshortcuts="'+(i+1)+'">'+
       '<i aria-hidden="true">'+card.glyph+'</i><span class="card-lines"><span class="card-title">'+card.name+'<small>'+card.tag+' · '+(i+1)+'</small></span>'+
       '<span class="card-body">'+card.text+'</span><span class="card-detail">'+card.effect+'</span></span></button>';
    }).join('')+'</div><div class="actionline">'+actionBtn('skip','Vynechat za +6 inkoustu','tiny')+'</div>';
  }
  case 'prep':{
   const next=run.wave+1,a=arenaForWave(next), crossed=here!==a;
   return overline(crossed?'Nová aréna':'Před vlnou '+next)+'<h2>'+(crossed?a.name:'Připrav se na vlnu '+next+'.')+'</h2>'+
    '<p class="deck">'+(crossed?'Životy, inkoust i střelba zůstávají z předchozí arény.':'Před startem ještě můžeš zaplatit za poškození nebo doplnit životy.')+'</p>'+
    (crossed?mapView(next):'')+note(next)+'<div class="actionline">'+actionBtn('go','Spustit vlnu '+next,'primary','id="go"')+'</div>';
  }
  case 'won':
  case 'lost':{
   const won=run.phase==='won';
   return overline(won?'Výhra':'Konec hry')+'<h2>'+(won?'Věž vydržela.':'Věž padla.')+'</h2>'+
    '<p class="intro-p">'+(won?'Ubránil jsi všechny tři arény.':'Dokončené vlny se počítají i při prohře.')+'</p>'+
    '<div class="note-block"><b>Výsledek hry</b>Dokončené vlny: '+run.stats.waves+'/'+WAVES.length+' · zničeno: '+run.stats.kills+'<br>Herní čas: '+pretty(run.elapsed)+' · body pro trvalá vylepšení: +'+archiveGain+'</div>'+
    '<div class="actionline">'+actionBtn('restart','Hrát znovu','primary','id="go"')+actionBtn('book','Trvalá vylepšení','secondary')+'</div>';
  }
 }
}
function techSheet(st){
 const shopping=['draft','prep'].includes(run.phase)&&!book, cost=sharpenCost(run), max=!Number.isFinite(cost);
 const after=max?st.damage:getStats({...run,upgrade:run.upgrade+1}).damage;
 return '<header><b>Střelba věže</b><span>'+STYLES[run.style].name+'</span></header>'+
  '<div class="statgrid"><div><small>Poškození střely</small><strong>'+di(st.damage)+'</strong></div>'+
  '<div><small>Dávek za sekundu</small><strong>'+di(st.rate,2)+'</strong></div>'+
  '<div><small>Dostřel</small><strong>'+di(st.range,2)+'</strong></div></div>'+
  '<p class="deck">'+STYLES[run.style].description+(run.style==='vidle'?' · střel v dávce: '+st.projectiles:'')+
  (run.style==='pruraz'?' · nanejvýš '+st.pass+' cíle na střelu':'')+'</p>'+
  (shopping?'<div class="actionline">'+
    actionBtn('sharpen',max?'Maximální poškození':'Poškození '+di(st.damage)+' → '+di(after)+' · '+cost,'secondary','id="sharp" title="Cena v inkoustu" '+(max||run.ink<cost?'disabled':''))+
    actionBtn('mend',run.health>=run.maxHealth?'Životy plné':'Doplnit '+Math.min(18,run.maxHealth-run.health)+' životů · '+mendCost(run),'secondary','id="mend" title="Cena v inkoustu" '+(run.ink<mendCost(run)||run.health>=run.maxHealth?'disabled':''))+
    '</div>':'');
}
function renderPanels(force=false){
 const sig=[run.phase,run.wave,book].join('/');
 if(force||sig!==lastSignature){
   sheet.innerHTML=phaseSheet();lastSignature=sig;attrSig='';pickSignature=null;
   if(focusChoice){focusChoice=false;(sheet.querySelector('.draft-card')||$('go')||sheet.querySelector('button'))?.focus();}
 }
 const shop=['draft','prep'].includes(run.phase);
 const state=[run.phase,run.style,run.upgrade,shop?run.ink:0,shop?run.health:0,run.maxHealth,run.overlays.pretisk>0,book,JSON.stringify(run.cards)].join('/');
 if(force||state!==attrSig){hardware.innerHTML=techSheet(getStats(run));attrSig=state;}
}
function updateHUD(){
 const viewWave=Math.max(1,run.wave+(run.phase==='prep'?1:0)),a=arenaForWave(viewWave);
 document.body.dataset.phase=book?'archive':run.phase;document.body.dataset.wave=run.wave;document.body.dataset.speed=speed;
 field.dataset.arena=a.id;
 $('field-wave').textContent=pad(viewWave);$('field-note').textContent=a.name;
 $('field-stage').textContent='ARÉNA '+(ARENAS.indexOf(a)+1)+'/3';
 $('field-style').textContent=STYLES[run.style].name.toUpperCase();
 $('hp').textContent=run.health+'/'+run.maxHealth;$('hpbar').firstElementChild.style.transform='scaleX('+run.health/run.maxHealth+')';
 $('ink').textContent=run.ink;$('kills').textContent=run.stats.kills;$('field-time').textContent=pretty(run.elapsed);
 $('still').hidden=!paused||run.phase!=='wave'||book;
 const boss=run.enemies.find(e=>e.boss);
 $('bossfield').hidden=!boss||run.phase!=='wave';
 if(boss){
  $('bossname').textContent=FOES[boss.k].name;
  $('bosstell').textContent=boss.cast>0?(boss.k==='razitko'?'nabíjí úder':'maže skvrny ve výseči'):!boss.started?'vstupní štít':boss.armorBuff>0?'má štít':'v pohybu';
  $('bossfill').style.transform='scaleX('+boss.hp/boss.maxHp+')';
 }
 if(run.phase!=='wave'||book)return;
 const w=$('waveprogress');
 const left=run.enemies.length+run.spawn.length;
 if(w){
  w.textContent='Zbývá '+left;
  $('wavefill').style.transform='scaleX('+Math.min(.97,run.t/(WAVES[run.wave-1].time+7))+')';
 }
 const pp=$('pulse');if(pp){
  const can=run.charge>=.9999&&!paused;
  pp.classList.toggle('ready',can);
  pp.disabled=!can;
  pp.querySelector('.fill').style.transform='scaleX('+run.charge+')';
  $('charge').textContent=can?'Připraveno':(Math.floor(100*run.charge)+' %');
  const label=run.blots.length?('Odpálit skvrny ('+run.blots.length+')'):'Odpálit skvrny';
  if(pp.querySelector('b').textContent!==label)pp.querySelector('b').textContent=label;
 }
 const pick=$('pickup-ui');
 if(pick){
  const p=run.pickups[0], k=p?p.k+'/'+p.id+'/':'';
  if(k!==pickSignature){
   pickSignature=k;
   pick.hidden=!k;
   if(p){pick.innerHTML='<button type="button" class="pickup" data-action="pickup" aria-keyshortcuts="C"><b>Sebrat: '+DROPS[p.k].name+'</b><span class="sub">'+DROPS[p.k].caption+'</span><kbd>C</kbd></button>';}
  }
  if(p&&pick.firstElementChild)pick.firstElementChild.disabled=paused;
 }
 const buff=$('buff');
 if(buff){
   const b=Object.entries(run.overlays);
   buff.hidden=!b.length;
   if(b.length)buff.textContent=b.map(([k,t])=>DROPS[k].name+' '+Math.ceil(t)+' s').join(' · ');
 }
 if($('pause-button'))$('pause-button').innerHTML=paused?'Pokračovat <kbd>P</kbd>':'Pauza <kbd>P</kbd>';
 for(const b of sheet.querySelectorAll('[data-rate]'))b.setAttribute('aria-pressed',String(Number(b.dataset.rate)===speed));
}
function fresh(){
 run=newRun(fixed??randomSeed(),archive.nodes); paused=false; speed=1; book=false; firstStain=false;archiveGain=0;
 calloutTime=0;flashTime=0;$('field-callout').hidden=true;$('field-flash').className='field-flash';
}
function pressed(event){return event?.detail===0;}
function control(action,e){
 wakeAudio();
 switch(action){
  case 'go':if(!book){if(run.phase==='ready')run=newRun(run.seed,archive.nodes);if(startWave(run))feed(drain(run));}break;
  case 'restart':if(['won','lost'].includes(run.phase)){fresh();focusChoice=pressed(e);}break;
  case 'book':if(run.phase!=='wave'){book=!book;focusChoice=pressed(e);}break;
  case 'skip':if(!book&&pickCard(run,'skip'))focusChoice=pressed(e);break;
  case 'pulse':if(active())pulse(run);break;
  case 'pickup':if(active())take(run);break;
  case 'sharpen':if(!book&&sharpen(run)){message('Poškození zvýšeno na '+di(getStats(run).damage)+' za střelu.',1.15);focusChoice=false;}break;
  case 'mend':if(!book&&mend(run)){message('Životy doplněny.',1.25);}break;
  case 'pause':if(run.phase==='wave'){paused=!paused;say(paused?'Pauza.':'Hra pokračuje.');if(paused&&pressed(e))$('still').querySelector('button')?.focus();}break;
  case 'speed':{
   if(run.phase!=='wave')break;
   const byKey=Number(e?.key), byButton=Number(e?.target?.closest?.('[data-rate]')?.dataset.rate);
   speed=e?.type==='keydown'?(SPEEDS.includes(byKey)?byKey:SPEEDS[(SPEEDS.indexOf(speed)+1)%SPEEDS.length]):(SPEEDS.includes(byButton)?byButton:speed);
   say('Rychlost '+speed+'×.');break;
  }
  case 'motion':reduced=!reduced;updatePrefs();break;
  case 'sound':muted=!muted;if(!muted)wakeAudio();updatePrefs();break;
  default:return;
 }
 feed(drain(run));renderPanels(action==='book');updateHUD();
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button');
 if(!button||button.disabled)return;
 if(button.dataset.action)control(button.dataset.action,e);
 if(button.dataset.card&&!book){wakeAudio();if(pickCard(run,button.dataset.card)){focusChoice=pressed(e);feed(drain(run));renderPanels();updateHUD();}}
 if(button.dataset.node&&book&&buyNode(archive,button.dataset.node)){save(':archive',archive);say('Odemčeno: '+META[button.dataset.node].name+'.');if(run.phase==='ready')run=newRun(run.seed,archive.nodes);focusChoice=pressed(e);renderPanels(true);updateHUD();}
});
field.addEventListener('pointerup',e=>{
 if(!active()||!run.pickups.length||e.target.closest('button'))return;
 const [x,z]=art.worldPoint(e.clientX,e.clientY);
 const p=run.pickups.find(k=>Math.hypot(x-k.x,z-k.z)<(e.pointerType==='touch'?1.65:1.0));
 if(p){wakeAudio();take(run,p.id);feed(drain(run));updateHUD();}
});
document.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
 const k=e.key.toLowerCase(), isButton=e.target instanceof HTMLButtonElement;
 if(k===' '&&!book&&!isButton&&['ready','prep','won','lost'].includes(run.phase)){e.preventDefault();control(['won','lost'].includes(run.phase)?'restart':'go',e);}
 if(run.phase==='draft'&&!book&&/^[1-3]$/.test(k)){
   const id=run.offers[Number(k)-1];
   if(id){e.preventDefault();wakeAudio();if(pickCard(run,id)){focusChoice=true;feed(drain(run));renderPanels();updateHUD();}}
 }
 if(run.phase==='wave'&&['1','2','4','r'].includes(k)){e.preventDefault();control('speed',e);}
 const hot={e:'pulse',c:'pickup',p:'pause',escape:'pause',m:'sound'};
 if(hot[k]&&(k==='m'||run.phase==='wave')){e.preventDefault();control(hot[k],e);}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active()){paused=true;updateHUD();}});

let now=performance.now(),carry=0,uiTime=0;
function tick(t){
 const dt=Math.max(0,Math.min(.125,(t-now)/1000));now=t;
 if(active())carry=advance(run,carry,dt,speed);else carry=0;
 feed(drain(run));
 if(calloutTime>0&&!(paused&&run.phase==='wave')){calloutTime-=dt;if(calloutTime<=0)$('field-callout').hidden=true;}
 if(flashTime>0){flashTime-=dt;if(flashTime<=0)$('field-flash').className='field-flash';}
 art.draw(run,getStats(run),paused?0:dt,reduced);
 if(t-uiTime>90||lastSignature!==[run.phase,run.wave,book].join('/')){
   uiTime=t;renderPanels();updateHUD();
 }
 requestAnimationFrame(tick);
}
renderPanels(true);updateHUD();requestAnimationFrame(tick);
