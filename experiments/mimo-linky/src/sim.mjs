/* A fixed-step, DOM-free experiment. Values use world units and simulated seconds. */
export const STEP = 1/30;
export const LIMIT = 12.2;
export const ARENAS = [
  { id:'kruh',name:'Kruh',range:[1,3],map:'Kruhová aréna · útoky ze všech stran.',help:'Věž musí pokrýt celý obvod. Sleduj, která strana je právě pod tlakem.',gates:[] },
  { id:'prusmyk',name:'Průsmyk',range:[4,6],map:'Dvě brány · úzké dráhy zleva a zprava.',help:'Přímé dráhy využije průraz. Více střel zase pokryje obě strany naráz.',
    gates:[{a:Math.PI-.085,turns:[[-7.5,1.05],[-4.75,.28]]},{a:-.085,turns:[[7.5,-1.05],[4.75,-.28]]}] },
  { id:'zakruty',name:'Zákruty',range:[7,9],map:'Dvě vstupní trasy · nepřátelé se stáčí před věží.',help:'V ohybech se cíle seskupují. Dovnitř útočí z jiných směrů, než odkud přišli.',
    gates:[{a:.68,turns:[[6.5,6.35],[.85,5.25]]},{a:.68+Math.PI,turns:[[-6.5,-6.35],[-.85,-5.25]]}] },
];
export function arenaForWave(w){return ARENAS[Math.max(0,Math.min(ARENAS.length-1,Math.floor((Math.max(1,w)-1)/3)))];}
export const WAVES = [
  { n:13,time:19,mix:['tecka'],note:'Věž míří a střílí automaticky.' },
  { n:24,time:29,mix:['tecka','tecka','sipka','roj'],note:'Rychlí útočníci doběhnou k věži dřív. Roje přicházejí ve skupinkách.' },
  { n:29,time:31,mix:['roj','sipka','tecka','spona','delivec'],intro:[10,'delivec'],note:'Pancéřník část poškození odfiltruje. Dělivec po zničení vypustí dva malé útočníky.' },
  { n:29,time:34,mix:['tecka','roj','spona','sipka','delivec'],boss:'razitko',note:'Razítko při příchodu kryje štít. Po jeho zhasnutí lze připravovaný úder přerušit poškozením.' },
  { n:38,time:36,mix:['spona','roj','tecka','sipka','skrt','savac'],intro:[11,'savac'],note:'Ochránce zmenší poškození sousedům. Sávač se při nasátí skvrny vyléčí.' },
  { n:44,time:38,mix:['roj','roj','sipka','spona','tecka','skrt','savac','delivec'],note:'Sávač vstřebá jen jednu skvrnu. Odpálením skvrny mu ji můžeš vzít.' },
  { n:49,time:41,mix:['spona','sipka','roj','skrt','sipka','tecka','prelud'],intro:[12,'prelud'],note:'Když Přelud zprůhlední, střely jím proletí. Poškození ze skvrn dál funguje.' },
  { n:55,time:43,mix:['sipka','spona','roj','skrt','roj','spona','prelud','delivec','savac'],note:'Obě trasy jsou hustší. Plošné zásahy pomůžou v místech, kde se nepřátelé potkávají.' },
  { n:57,time:46,mix:['roj','tecka','spona','sipka','skrt','spona','prelud','savac'],boss:'guma',note:'Po zhasnutí štítu Guma míří do vyznačené výseče. Odpálit skvrny můžeš dřív, než je smaže.' },
];
export const FOES = {
 tecka:{name:'Základní útočník',hp:6,speed:1.04,r:.25,armor:0,hurt:4,value:1},
 sipka:{name:'Rychlý útočník',hp:5.2,speed:2.08,r:.25,armor:0,hurt:4,value:1},
 roj:{name:'Roj',hp:3.1,speed:1.42,r:.18,armor:0,hurt:2,value:1},
 spona:{name:'Pancéřník',hp:14.5,speed:.89,r:.34,armor:.42,hurt:8,value:3},
 skrt:{name:'Ochránce',hp:9.5,speed:1.1,r:.33,armor:0,hurt:5,value:2},
 delivec:{name:'Dělivec',hp:8.7,speed:1.04,r:.29,armor:0,hurt:5,value:1},
 savac:{name:'Sávač',hp:11.4,speed:1.20,r:.29,armor:.05,hurt:5,value:2},
 prelud:{name:'Přelud',hp:8.25,speed:1.20,r:.29,armor:0,hurt:5,value:2},
 razitko:{name:'Razítko',hp:117,speed:.95,r:.78,armor:.22,hurt:0,value:17},
 guma:{name:'Guma',hp:227,speed:1.04,r:.83,armor:.14,hurt:0,value:26},
};
export const STYLES = {
  hrot:{name:'Základní',glyph:'│',description:'Přímá střelba na nejbližšího nepřítele.',shot:1,damage:1,rate:1.05},
  vidle:{name:'Vidlice',glyph:'⋔',description:'Střely míří na různé nepřátele, když jsou v dosahu.',shot:3,damage:.61,rate:1.03},
  pruraz:{name:'Průraz',glyph:'⇥',description:'Těžká střela prochází dalšími cíli v cestě.',shot:1,damage:1.92,rate:.73},
  rozliv:{name:'Rozliv',glyph:'✳',description:'Zásah poškodí i okolí a vytvoří skvrnu.',shot:1,damage:1.48,rate:.85},
};
export const CARDS={
  vidle:{name:'Vidlice',tag:'STŘELBA',glyph:'⋔',group:'style',text:'Tři slabší střely míří na různé nepřátele.',effect:'3 střely v dávce'},
  pruraz:{name:'Průraz',tag:'STŘELBA',glyph:'⇥',group:'style',text:'Střílí pomaleji, ale prorazí až tři cíle a část pancíře.',effect:'Až 3 zasažení nepřátelé na střelu'},
  rozliv:{name:'Rozliv',tag:'STŘELBA',glyph:'✳',group:'style',text:'Střela zasáhne cíl i jeho okolí a po zásahu zůstane skvrna.',effect:'Plošné poškození při každém zásahu'},
  vejir:{name:'Další střela',tag:'VIDLICE',glyph:'⋔',group:'pattern',style:'vidle',max:2,text:'Přidá jednu střelu za dávku. Pokud je v dosahu další nepřítel, vystřelí na něj.',effect:'+1 střela v dávce'},
  naboj:{name:'Soustředěná palba',tag:'VIDLICE',glyph:'╏',group:'pattern',style:'vidle',max:1,text:'Když je v dosahu jediný nepřítel, míří na něj i vedlejší střely.',effect:'Vedlejší střely mají při soustředění 42 % síly'},
  dirka:{name:'Lepší průraz',tag:'PRŮRAZ',glyph:'⇥',group:'pattern',style:'pruraz',max:2,text:'Střela projde o jednoho nepřítele dál. Pancíř ji méně oslabí.',effect:'+1 průchod; ignoruje o 10 b. víc pancíře'},
  drzet:{name:'Zpomalení po zásahu',tag:'PRŮRAZ',glyph:'⌙',group:'pattern',style:'pruraz',max:1,text:'Průrazný zásah zpomalí nepřítele.',effect:'−42 % rychlosti pohybu na 1,4 s'},
  kruh:{name:'Větší zásah',tag:'ROZLIV',glyph:'⊙',group:'pattern',style:'rozliv',max:2,text:'Rozliv zasáhne nepřátele dál od místa dopadu. Skvrny jsou větší.',effect:'+0,35 poloměru zásahu; +0,16 poloměru skvrny'},
  savy:{name:'Lepivé skvrny',tag:'SKVRNY',glyph:'░',group:'ink',max:1,text:'Nepřítel se zpomalí, dokud stojí ve skvrně.',effect:'−42 % rychlosti pohybu ve skvrně'},
  spoj:{name:'Žíravé skvrny',tag:'SKVRNY',glyph:'≋',group:'ink',max:1,text:'Skvrny poškozují nepřátele, kteří přes ně jdou.',effect:'1,8 poškození za sekundu před úpravou pancířem'},
  pist:{name:'Silnější exploze',tag:'SKVRNY',glyph:'◌',group:'ink',max:2,text:'Odpálené skvrny zasáhnou dál a za víc poškození.',effect:'+0,35 poloměru a +3 základního poškození'},
  rez:{name:'Rychlejší střelba',tag:'TEMPO',glyph:'»',group:'tune',max:3,text:'Věž střílí častěji.',effect:'+18 % základní rychlosti střelby'},
  linka:{name:'Delší dostřel',tag:'DOSAH',glyph:'⟷',group:'tune',max:2,text:'Věž začne střílet na vzdálenější cíle.',effect:'+0,85 dostřelu'},
  tlak:{name:'Silnější střely',tag:'POŠKOZENÍ',glyph:'◆',group:'tune',max:3,text:'Všechny střely mají vyšší poškození. Tempo se nemění.',effect:'+4 základního poškození před typem střelby'},
  kompas:{name:'Prioritní cíle',tag:'MÍŘENÍ',glyph:'⌖',group:'aim',max:1,text:'Věž v dosahu zamíří přednostně na Ochránce, pak na bosse.',effect:'Ochránce → boss → nejbližší nepřítel'},
  folie:{name:'Odolnější věž',tag:'OBRANA',glyph:'◩',group:'tune',max:2,text:'Zvýší maximum životů a stejný počet rovnou doplní.',effect:'+16 maximálních i aktuálních životů'},
};
export const META={
  pevnost:{name:'Více životů',form:'Maximum životů',from:72,to:84,cost:1},
  start:{name:'Počáteční inkoust',form:'Inkoust na začátku',from:0,to:10,cost:1},
  navyk:{name:'Silnější základ',form:'Základní poškození',from:12,to:13,cost:2,requires:'pevnost'},
  stopa:{name:'Trvanlivé skvrny',form:'Doba skvrny',from:5.6,to:6.6,cost:2,requires:'start'},
};
export const DROPS={
  pretisk:{name:'Rychlá palba',caption:'+55 % rychlosti střelby na 9 s',letter:'R',duration:9},
  lazura:{name:'Silnější skvrny',caption:'+65 % poškození skvrn a Rozlivu na 10 s',letter:'S',duration:10},
  oprava:{name:'Oprava',caption:'+15 životů ihned',letter:'+',duration:0},
};

export function rng(seed) { let t=(seed>>>0)||0x61aa; return ()=>{ t=(t+0x6D2B79F5)|0; let h=Math.imul(t^(t>>>15),1|t); h=(h+Math.imul(h^(h>>>7),61|h))^h; return ((h^(h>>>14))>>>0)/4294967296; }; }
const TAU=Math.PI*2;
const cap=(x,a,b)=>Math.max(a,Math.min(x,b));
const d2=(x,z)=>x*x+z*z;
function gapAngle(start,target){return Math.atan2(Math.sin(target-start),Math.cos(target-start));}
function scaledHp(key,w) { return FOES[key].hp*(key==='razitko'||key==='guma'?1:1+.105*(w-1)+.022*Math.max(0,w-4)**2); }
function choose(pool,rand){ return pool[Math.floor(rand()*pool.length)]; }

export function newRun(seed=1,meta=[]){
  const pk=new Set(meta.filter(x=>Object.hasOwn(META,x)));
  const hp=pk.has('pevnost')?84:72;
  return {seed:seed>>>0,rng:rng(seed),meta:pk,phase:'ready',wave:0,t:0,elapsed:0,health:hp,maxHealth:hp,charge:0,
    ink:pk.has('start')?10:0,style:'hrot',cards:{},upgrade:0,aim:0,enemies:[],bullets:[],blots:[],pickups:[],
    spawn:[],shotReady:0,dropIndex:0,dropAt:Infinity,overlays:{},offers:[],paid:false,patches:0,phaseDelay:0,reason:'',
    nextId:1,events:[],stats:{kills:0,kinds:{},waves:0,shots:0,terrainTicks:0,skillUses:0,skillHits:0,
      drops:0,splits:0,sipped:0,ghostSeconds:0,bossCasts:0,bossHits:0,bossInterrupts:0,erased:0,damageTaken:0}};
}
const count=(s,c)=>s.cards[c]||0;
export function getStats(s){
  const m=STYLES[s.style], isFork=s.style==='vidle', isPierce=s.style==='pruraz', isSplash=s.style==='rozliv';
  const base=(s.meta.has('navyk')?13:12)+3.6*s.upgrade+4*count(s,'tlak');
  return {damage:base*m.damage,rate:m.rate*(1+.18*count(s,'rez'))*(s.overlays.pretisk>0?1.55:1),
    range:9.25+.85*count(s,'linka'),projectiles:m.shot+(isFork?count(s,'vejir'):0),
    pass:isPierce?3+count(s,'dirka'):1,armorPierce:isPierce?.33+.1*count(s,'dirka'):0,
    aoe:isSplash?.90+.35*count(s,'kruh'):0,pulse:9.4+3.4*s.upgrade+3*count(s,'pist'),
    blotTime:s.meta.has('stopa')?6.6:5.6,blotRadius:.88+.16*count(s,'kruh'),spread:1.28+.35*count(s,'pist'),
    spotMul:s.overlays.lazura>0?1.65:1};
}
export function sharpenCost(s){return [13,20,29,41,58,77,101,132][s.upgrade]??Infinity;}
export function mendCost(s){return 9+4*s.patches;}
export function sharpen(s){
  if(!['draft','prep'].includes(s.phase)||s.ink<sharpenCost(s)||!Number.isFinite(sharpenCost(s)))return false;
  s.ink-=sharpenCost(s);s.upgrade++;emit(s,'tune',0,0,'hrot');return true;
}
export function mend(s){
  if(!['draft','prep'].includes(s.phase)||s.ink<mendCost(s)||s.health===s.maxHealth)return false;
  s.ink-=mendCost(s);s.patches++;s.health=cap(s.health+18,0,s.maxHealth);emit(s,'tune',0,0,'oprava');return true;
}
function emit(s,kind,x=0,z=0,detail=null){s.events.push({kind,x,z,detail});}
export function drain(s){ const list=s.events;s.events=[];return list; }
function schedule(s,w){
  const {n,time,mix,boss,intro}=WAVES[w-1], out=[], arena=arenaForWave(w);
  const baseAngle=s.rng()*TAU;
  for(let i=0;i<n;i++){
    const t=.4+i*time/n + (i===0?0:(s.rng()-.5)*Math.min(.7,time/n*.8));
    let key=choose(mix,s.rng);
    if(intro){
      if(i===intro[0])key=intro[1];
      else if(i<intro[0]&&key===intro[1])key='tecka';
    }
    const wedge = w>=5 ? (i%2===0 ? Math.sin(i*.25)*.43 : Math.PI+Math.cos(i*.28)*.47) : (i%3)*1.95;
    const spread=s.rng()-.5;
    let track=-1;
    let a=baseAngle+wedge+i*.085+spread*.8;
    if(arena.gates.length){
      track=arena===ARENAS[1]?(i+Math.floor(w/2))%2:((Math.floor(i/4)+w)%2);
      a=arena.gates[track].a+spread*(arena===ARENAS[1]?.12:.21);
    }
    out.push({t,key,a,track});
    if(key==='roj' && (w>=6||i%2===0))out.push({t:t+.17,key,a:a+(track<0?.115:.045),track});
  }
  if(boss)out.push({t:boss==='razitko'?12.4:14.2,key:boss,a:arena.gates.length?arena.gates[(w+1)%2].a:baseAngle+1.12,track:-1});
  return out.sort((a,b)=>a.t-b.t);
}
export function startWave(s){
  if(!['ready','prep'].includes(s.phase)||s.wave>=WAVES.length)return false;
  s.wave++;s.t=0;s.phase='wave';s.shotReady=.17;s.patches=0;s.phaseDelay=0;s.spawn=schedule(s,s.wave);
  s.dropAt=s.wave===1?Infinity:11.5;s.pickups=[];s.bullets=[];s.charge=s.wave===2?Math.max(s.charge,.75):s.charge;
  emit(s,'start',0,0,s.wave);return true;
}
function draft(s){
  if(s.wave===1)return ['vidle','pruraz','rozliv'];
  const branch=Object.keys(CARDS).filter(k=>CARDS[k].style===s.style&&count(s,k)<CARDS[k].max);
  const ink=Object.keys(CARDS).filter(k=>CARDS[k].group==='ink'&&count(s,k)<CARDS[k].max);
  const other=Object.keys(CARDS).filter(k=>['aim','tune'].includes(CARDS[k].group)&&count(s,k)<CARDS[k].max);
  const sw=s.style==='hrot'?['vidle','pruraz','rozliv']:[];
  let picks=[choose(branch.length?branch:sw.length?sw:other,s.rng),choose(ink.length?ink:other,s.rng),choose(other,s.rng)].filter(Boolean);
  picks=[...new Set(picks)];
  let spare=[...new Set([...branch,...ink,...other,...sw])].filter(k=>!picks.includes(k));
  while(picks.length<3&&spare.length){const k=choose(spare,s.rng);spare=spare.filter(x=>x!==k);picks.push(k);}
  return picks;
}
export function pickCard(s,id){
  if(s.phase!=='draft')return false;
  if(id==='skip'){s.ink+=6;}
  else{
    if(!s.offers.includes(id))return false;
    s.cards[id]=count(s,id)+1;
    if(CARDS[id].group==='style')s.style=id;
    if(id==='folie'){s.maxHealth+=16;s.health=Math.min(s.health+16,s.maxHealth);}
  }
  s.offers=[];s.phase='prep';emit(s,'draft',0,0,id);return true;
}
function spawnOne(s,k,a,x,z,track=-1,waypoint=0,delay=0){
  const spec=FOES[k],boss=k==='razitko'||k==='guma';
  const hp=scaledHp(k,s.wave);
  const e={id:s.nextId++,k,boss,x:x??Math.cos(a)*LIMIT,z:z??Math.sin(a)*LIMIT,angle:a,r:spec.r,
    hp,maxHp:hp,age:0,track,waypoint,delay,started:false,phaseGhost:false,sipping:false,sipHold:0,drank:false,boost:0,slow:0,flash:0,shield:0,cast:0,castMax:0,wait:k==='razitko'?.08:k==='guma'?.16:2.35,stagger:0,armorBuff:0};
  s.enemies.push(e); if(boss)emit(s,'boss',e.x,e.z,k);return e;
}
function growBlot(s,x,z,stat,force=false){
  if(Math.hypot(x,z)<.95)return;
  const near=s.blots.filter(b=>d2(b.x-x,b.z-z)<.35).sort((a,b)=>d2(a.x-x,a.z-z)-d2(b.x-x,b.z-z))[0];
  if(near){
    if(force||near.t<stat.blotTime*.52){near.t=stat.blotTime;near.r=Math.min(stat.blotRadius*1.22,near.r+.085);}
    return;
  }
  if(s.blots.length>=30)s.blots.shift();
  const t=stat.blotTime;
  const b={id:s.nextId++,x,z,r:stat.blotRadius,t,life:t,spin:s.rng()*TAU};
  s.blots.push(b);emit(s,'blot',x,z);
}
function hurt(s,n){
  if(n<=0)return;
  s.health=Math.max(0,s.health-n);s.stats.damageTaken+=n;emit(s,'hurt',0,0,n);
  if(s.health===0){ s.phase='lost';s.reason='Věž padla.';emit(s,'lost'); }
}
function damage(s,e,n,stat,pen=0,isTerrain=false){
  if(e.hp<=0)return false;
  const armor=cap(FOES[e.k].armor + (e.armorBuff>0?.25:0) - pen,0,.7);
  const shield=e.shield>0?.69:1;
  const impact=n*(1-armor)*shield*(e.boss&&!e.started?.32:1);
  e.hp-=impact;
  if(!isTerrain)e.flash=.13;
  if(e.k==='razitko'&&e.cast>0)e.stagger+=impact;
  if(e.hp<=0){
    const val=FOES[e.k].value;s.ink+=val;s.stats.kills++;s.stats.kinds[e.k]=(s.stats.kinds[e.k]||0)+1;
    s.charge=Math.min(1,s.charge+(e.boss?.32:.018));
    growBlot(s,e.x,e.z,stat);emit(s,e.boss?'bossDown':'kill',e.x,e.z,e.k);
    if(e.k==='delivec'){
      const a=Math.atan2(e.z,e.x), ox=Math.cos(a)*.32, oz=Math.sin(a)*.32;
      for(const q of [-1,1])spawnOne(s,'roj',a,e.x+ox+Math.cos(a+Math.PI/2)*q*.34,e.z+oz+Math.sin(a+Math.PI/2)*q*.34,e.track,e.waypoint,.21);
      s.stats.splits++;emit(s,'split',e.x,e.z);
    }
  }
  return true;
}
function runBoss(s,e,dt,realR,stats){
  if(e.k==='razitko'){
    if(realR>9.05&&!e.cast){return false;}
    if(e.cast>0){
      e.cast-=dt;
      if(e.stagger>=29&&e.castMax-e.cast>=.58){
        e.cast=0;e.wait=3.0;e.stagger=0;e.flash=.27;s.stats.bossInterrupts++;emit(s,'interrupt',e.x,e.z);
      }else if(e.cast<=0){e.cast=0;e.wait=2.8;hurt(s,13);s.stats.bossHits++;emit(s,'slam',e.x,e.z);}
    }else if((e.wait-=dt)<=0){e.cast=e.castMax=2.65;e.started=true;e.stagger=0;emit(s,'wind',e.x,e.z,'razitko');s.stats.bossCasts++;}
    return true;
  }
  if(realR>8.98&&!e.cast)return false;
  if(e.cast>0){
    e.cast-=dt;
    if(e.cast<=0){
      e.cast=0;
      const before=s.blots.length, a=e.castAngle;
      s.blots=s.blots.filter(b=>Math.abs(gapAngle(a,Math.atan2(b.z,b.x)))>1.10);
      const n=before-s.blots.length;s.stats.erased+=n;
      e.armorBuff=n?4:0;e.wait=n?3.5:2.8;
      if(n){s.stats.bossHits++;hurt(s,6+Math.min(n,4));}
      const angle=Math.atan2(e.z,e.x);
      for(const sign of [-1,1])spawnOne(s,'sipka',angle+sign*.25,Math.cos(angle+sign*.25)*10.8,Math.sin(angle+sign*.25)*10.8);
      emit(s,'wipe',0,0,{a,n});
    }
  }else{
    const a=Math.atan2(e.z,e.x)+dt*.46;
    e.x=Math.cos(a)*8.95;e.z=Math.sin(a)*8.95;
    if((e.wait-=dt)<=0){e.cast=e.castMax=2.8;e.started=true;e.castAngle=a;emit(s,'wind',e.x,e.z,'guma');s.stats.bossCasts++;}
  }
  return true;
}
function foes(s,dt,stat){
  const movers=s.enemies.filter(e=>e.hp>0);
  const supports=movers.filter(e=>e.k==='skrt');
  const arena=arenaForWave(s.wave);
  for(const e of movers){
    e.age+=dt;e.slow=Math.max(0,e.slow-dt);e.flash=Math.max(0,e.flash-dt);e.armorBuff=Math.max(0,e.armorBuff-dt);e.boost=Math.max(0,e.boost-dt);
    if(e.delay>0){e.delay=Math.max(0,e.delay-dt);continue;}
    e.phaseGhost=e.k==='prelud' && e.age>1.0 && (e.age+(e.id%7)*.09)%2.75>1.92;
    if(e.phaseGhost)s.stats.ghostSeconds+=dt;
    if(e.k!=='skrt'&&supports.length&&supports.some(p=>d2(e.x-p.x,e.z-p.z)<2.05**2))e.shield=.16;
    else e.shield=Math.max(0,e.shield-dt);
    const r=Math.hypot(e.x,e.z);
    const stained=(count(s,'savy')||count(s,'spoj'))?s.blots.some(b=>d2(e.x-b.x,e.z-b.z)<(b.r+e.r*.35)**2):false;
    if(stained&&count(s,'spoj')){
      damage(s,e,1.8*dt*stat.spotMul,stat,.08,true);s.stats.terrainTicks++;
      if(e.hp<=0)continue;
    }
    if(e.k==='savac'&&!e.drank){
      const blot=s.blots.find(b=>d2(e.x-b.x,e.z-b.z)<(b.r+.25)**2);
      e.sipping=!!blot;
      e.sipHold=blot?e.sipHold+dt:0;
      if(blot&&e.sipHold>=.52){
        s.blots=s.blots.filter(b=>b!==blot);e.hp=Math.min(e.maxHp,e.hp+7);
        e.sipping=false;e.drank=true;e.boost=1.5;s.stats.sipped++;emit(s,'gulp',e.x,e.z);
      }
    }
    if(e.boss&&runBoss(s,e,dt,r,stat))continue;
    const spec=FOES[e.k];
    const slowed=stained&&count(s,'savy')||e.slow>0||e.sipping;
    const route=arena.gates[e.track];
    let target=route?.turns[e.waypoint];
    if(target&&d2(e.x-target[0],e.z-target[1])<.52**2){e.waypoint++;target=route.turns[e.waypoint];}
    const move=spec.speed*(1+Math.min(.18,.022*(s.wave-1)))*(slowed?.58:1)*(e.boost>0?1.32:1)*(target&&arena===ARENAS[2]?1.12:1)*dt;
    const basis=target?Math.atan2(e.z-target[1],e.x-target[0]):Math.atan2(e.z,e.x);
    const wiggle=e.k==='sipka' ? Math.sin(e.age*6.7+e.angle)*.26 : e.k==='roj' ? Math.sin(e.age*5+e.id)*.15 : 0;
    e.x-=Math.cos(basis+wiggle)*move;e.z-=Math.sin(basis+wiggle)*move;
    if(r<=1.05+e.r*.38){e.hp=-999;hurt(s,spec.hurt);emit(s,'leak',e.x,e.z,e.k);if(s.phase==='lost')return;}
  }
}
function throwBullet(s,ang,stat,damageN,isOffset=false){
  const speed=s.style==='pruraz'?24:s.style==='rozliv'?14.8:19.2;
  s.bullets.push({id:s.nextId++,x:Math.cos(ang)*.42,z:Math.sin(ang)*.42,dx:Math.cos(ang),dz:Math.sin(ang),
    speed,damage:damageN,life:(stat.range+2.6)/speed,pass:stat.pass,pen:stat.armorPierce,aoe:stat.aoe,hit:new Set(),kind:s.style});
}
function shoot(s,dt,stat){
  if(s.shotReady>0)s.shotReady-=dt;
  if(s.shotReady>0)return;
  const near=s.enemies.filter(e=>e.hp>0&&!e.phaseGhost&&!e.delay&&d2(e.x,e.z)<(stat.range+.25)**2).sort((a,b)=>{
    if(count(s,'kompas')){
      const pri=e=>e.k==='skrt'?-2:e.boss?-1:0;
      if(pri(a)!==pri(b))return pri(a)-pri(b);
    }
    return d2(a.x,a.z)-d2(b.x,b.z)||a.id-b.id;
  });
  if(!near.length)return;
  s.aim=Math.atan2(near[0].z,near[0].x);s.shotReady+=1/stat.rate;s.stats.shots++;
  for(let i=0;i<stat.projectiles;i++){
    const diff=i?Math.ceil(i*.5)*(i%2===0?-1:1)*.15:0;
    const other=near[i];
    const angle=other?Math.atan2(other.z,other.x):s.aim+(count(s,'naboj')&&near.length===1 ? diff*.055 : diff);
    throwBullet(s,angle,stat,stat.damage*(i>0&&(!other&&near.length===1&&count(s,'naboj'))?.42:1),i>0);
  }
  emit(s,'fire',0,0,{angle:s.aim,style:s.style});
}
function bullets(s,dt,stat){
  for(const b of s.bullets){
    let seg=b.speed*dt;const contacts=[];
    for(const e of s.enemies){
      if(e.hp<=0||e.phaseGhost||e.delay||b.hit.has(e.id))continue;
      const proj=(e.x-b.x)*b.dx+(e.z-b.z)*b.dz;
      const c=cap(proj,0,seg);
      if(d2(e.x-(b.x+b.dx*c),e.z-(b.z+b.dz*c))<=(e.r+(b.kind==='pruraz'?.12:.08))**2)contacts.push([c,e]);
    }
    contacts.sort((a,b)=>a[0]-b[0]||a[1].id-b[1].id);
    for(const [proj,e] of contacts){
      if(e.hp<=0)continue;
      b.hit.add(e.id);b.pass--;
      damage(s,e,b.damage,stat,b.pen);
      if(count(s,'drzet')&&s.style==='pruraz')e.slow=1.4;
      emit(s,'hit',e.x,e.z,{style:s.style,boss:e.boss});
      if(b.aoe){
        growBlot(s,e.x,e.z,stat,true);
        for(const n of s.enemies)if(n!==e&&n.hp>0&&d2(n.x-e.x,n.z-e.z)<(b.aoe+n.r*.24)**2)damage(s,n,b.damage*.51*stat.spotMul,stat,.10);
        emit(s,'splash',e.x,e.z,b.aoe);
      }
      if(b.pass<=0){seg=proj;break;}
    }
    b.x+=b.dx*seg;b.z+=b.dz*seg;b.life-=dt;
  }
  s.bullets=s.bullets.filter(b=>b.life>0&&b.pass>0);
}
function makeDrop(s) {
  const keys=['pretisk','lazura','oprava'];
  const kind=s.health<s.maxHealth*.52?'oprava':keys[(s.seed+s.dropIndex)%keys.length];
  const a=s.rng()*TAU;s.dropIndex++;
  s.pickups.push({id:s.nextId++,k:kind,x:Math.cos(a)*6.35,z:Math.sin(a)*6.35,life:9.5});
  emit(s,'pickupSpawn',0,0,kind);
}
export function take(s,id=s.pickups[0]?.id){
  if(s.phase!=='wave')return false;
  const index=s.pickups.findIndex(x=>x.id===id);
  if(index<0)return false;
  const [p]=s.pickups.splice(index,1);
  const perk=DROPS[p.k];
  if(p.k==='oprava')s.health=Math.min(s.maxHealth,s.health+15);
  else s.overlays[p.k]=perk.duration;
  s.stats.drops++;emit(s,'pickup',p.x,p.z,p.k);
  return true;
}
export function pulse(s){
  if(s.phase!=='wave'||s.wave<2||s.charge<.9999)return false;
  s.charge=0;s.stats.skillUses++;
  const stat=getStats(s), where=s.blots.splice(0,s.blots.length);
  const t=new Map();
  for(const b of where){
    emit(s,'pulseRing',b.x,b.z,b.r+stat.spread);
    for(const e of s.enemies){
      if(e.hp<=0||d2(b.x-e.x,b.z-e.z)>=(b.r+stat.spread+e.r*.24)**2)continue;
      t.set(e.id,(t.get(e.id)||0)+1);
    }
  }
  for(const e of s.enemies){
    if(e.hp<=0)continue;
    const n=t.get(e.id)||0;
    const inner=d2(e.x,e.z)<3.3**2;
    if(n===0&&!inner)continue;
    const hit=stat.pulse*stat.spotMul*(n?Math.min(1.7,1+.28*(n-1)): .62);
    damage(s,e,hit,stat,.22);e.slow=Math.max(e.slow,.68);s.stats.skillHits++;
  }
  emit(s,'pulseRing',0,0,3.3);emit(s,'pulse',0,0,where.length);return true;
}
export function step(s,dt=STEP){
  if(s.phase!=='wave')return;
  s.t+=dt;s.elapsed+=dt;
  if(s.wave>=2)s.charge=Math.min(1,s.charge+dt/19.5);
  for(const k of Object.keys(s.overlays)){s.overlays[k]-=dt;if(s.overlays[k]<=0)delete s.overlays[k];}
  const stat=getStats(s);
  for(const b of s.blots)b.t-=dt;
  for(const p of s.pickups)p.life-=dt;
  s.blots=s.blots.filter(b=>b.t>0);s.pickups=s.pickups.filter(p=>p.life>0);
  while(s.spawn.length&&s.spawn[0].t<=s.t){const next=s.spawn.shift();spawnOne(s,next.key,next.a,undefined,undefined,next.track);}
  if(s.t>=s.dropAt&&s.spawn.length>0){ makeDrop(s);s.dropAt+=s.wave>=5?17.0:19.0; }
  foes(s,dt,stat);
  if(s.phase==='lost')return;
  shoot(s,dt,stat);bullets(s,dt,stat);
  s.enemies=s.enemies.filter(e=>e.hp>0);
  if(s.enemies.length||s.spawn.length){s.phaseDelay=0;return;}
  s.phaseDelay+=dt; if(s.phaseDelay<.8)return;
  s.stats.waves=s.wave;
  s.bullets=[];s.pickups=[];s.blots=[];
  if(s.wave>=WAVES.length){
    s.phase='won';s.reason='Všech devět vln ubráněno.';emit(s,'won');return;
  }
  s.ink+=5+Math.floor(s.wave/2);s.health=Math.min(s.maxHealth,s.health+4);
  s.phase='draft';s.offers=draft(s);emit(s,'clear',0,0,s.wave);
}
export const SPEEDS=[1,2,4];
/* Speed changes how many base steps run, not the size or order of those steps. */
export function advance(s,carry,wall,rate=1){
  if(s.phase!=='wave')return 0;
  let bank=carry+Math.max(0,Math.min(.125,wall))*(SPEEDS.includes(rate)?rate:1);
  while(bank>=STEP-1e-10&&s.phase==='wave'){step(s,STEP);bank-=STEP;}
  return s.phase==='wave'?Math.max(0,bank):0;
}
export function makeArchive(){
  return {notes:0,nodes:[],milestones:[],best:0,wins:0,runs:0};
}
export function restoreArchive(snapshot){
  const a=makeArchive();
  if(!snapshot||typeof snapshot!=='object')return a;
  a.notes=cap(Math.round(+snapshot.notes||0),0,99);
  a.best=cap(Math.round(+snapshot.best||0),0,WAVES.length);a.wins=cap(Math.round(+snapshot.wins||0),0,9999);
  a.runs=cap(Math.round(+snapshot.runs||0),0,9999);
  a.nodes=[...new Set((Array.isArray(snapshot.nodes)?snapshot.nodes:[]).filter(n=>Object.hasOwn(META,n)))];
  a.milestones=[...new Set((Array.isArray(snapshot.milestones)?snapshot.milestones:[]).filter(k=>['w2','w4','w6','w9','vidle','pruraz','rozliv'].includes(k)))];
  return a;
}
export function buyNode(a,id){
  const n=META[id];
  if(!n||a.nodes.includes(id)||a.notes<n.cost||(n.requires&&!a.nodes.includes(n.requires)))return false;
  a.notes-=n.cost;a.nodes.push(id);return true;
}
export function record(a,s){
  if(s.phase!=='won'&&s.phase!=='lost')return 0;
  if(s._saved)return 0;
  s._saved=true;let n=0;
  const add=mark=>{ if(!a.milestones.includes(mark)){a.milestones.push(mark);n++;} };
  for(const w of [2,4,6,9])if(s.stats.waves>=w)add('w'+w);
  if(s.phase==='won'){a.wins++;if(s.style!=='hrot')add(s.style);}
  a.runs++;a.best=Math.max(a.best,s.stats.waves);a.notes+=n;
  return n;
}
