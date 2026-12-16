import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newRun, startWave, step, getStats, pulse, take, pickCard, mend, mendCost, sharpen, sharpenCost,
  restoreArchive, record, buyNode, WAVES, CARDS, STEP, advance, ARENAS, arenaForWave
} from '../src/sim.mjs';
import {play} from './balance.mjs';

test('ready state has no spawns until the player starts',()=>{
  const s=newRun(123);
  for(let i=0;i<120;i++)step(s);
  assert.equal(s.elapsed,0);assert.equal(s.enemies.length,0);
  assert.equal(startWave(s),true);assert.equal(startWave(s),false);
  for(let i=0;i<210;i++)step(s);
  assert.ok(s.stats.shots>0);assert.ok(s.stats.kills>0);
});
test('draft follows a cleared first wave and is exactly one of three real weapon patterns',()=>{
  for(const [id,n,pass,area] of [['vidle',3,1,false],['pruraz',1,3,false],['rozliv',1,1,true]]){
   const s=newRun(1024);
   startWave(s);for(let i=0;i<1300&&s.phase==='wave';i++)step(s);
   assert.equal(s.phase,'draft');assert.deepEqual(s.offers,['vidle','pruraz','rozliv']);
   assert.equal(pickCard(s,'unknown'),false);assert.equal(pickCard(s,id),true);assert.equal(pickCard(s,'pruraz'),false);
   const v=getStats(s);assert.equal(v.projectiles,n);assert.equal(v.pass,pass);assert.equal(v.aoe>0,area);
  }
});
test('opening beat ends before 27 simulated seconds on a range of seeds',()=>{
  for(let seed=10;seed<34;seed++){
    const s=newRun(seed);startWave(s);
    for(let i=0;i<27/STEP&&s.phase==='wave';i++)step(s);
    assert.equal(s.phase,'draft',String(seed));assert.equal(s.stats.waves,1);
  }
});
test('precisely spend ink to sharpen and mend; no combat or over-budget buy',()=>{
 const s=newRun(1);
 s.ink=12;assert.equal(sharpen(s),false);s.phase='prep';
 assert.equal(sharpen(s),false);s.ink=100;
 const price=sharpenCost(s);const v=getStats(s).damage;
 assert.equal(sharpen(s),true);assert.equal(s.ink,100-price);
 assert.equal(getStats(s).damage,v+3.6);
 assert.equal(mend(s),false);
 s.health=45;
 const q=mendCost(s);assert.equal(mend(s),true);assert.equal(s.health,63);assert.equal(s.ink,100-price-q);
 s.phase='wave';assert.equal(mend(s),false);assert.equal(sharpen(s),false);
});
test('active ability consumes visible terrain, deals damage, and may leave a fresh kill mark',()=>{
 const s=newRun(1);s.phase='wave';s.wave=2;
 s.blots=[{id:10,x:5,z:0,r:.9,t:4}];
 s.enemies=[{id:11,k:'tecka',x:5.7,z:.2,r:.25,hp:3.1,slow:0},{id:12,k:'tecka',x:10,z:.2,r:.25,hp:6,slow:0}];
 assert.equal(pulse(s),false);s.charge=1;assert.equal(pulse(s),true);
 assert.ok(s.enemies[0].hp<=0);assert.equal(s.enemies[1].hp,6);
 assert.equal(s.blots.find(x=>x.id===10),undefined);assert.equal(s.stats.skillHits,1);
 assert.equal(pulse(s),false);
});
test('pickup effects are finite and consumed once',()=>{
 const s=newRun(1);s.phase='wave';s.wave=2;s.health=29;
 s.pickups.push({id:9,k:'pretisk',life:2,x:6,z:0},{id:10,k:'oprava',life:2,x:6,z:0});
 assert.equal(take(s,9),true);assert.equal(take(s,9),false);assert.equal(getStats(s).rate,1.05*1.55);
 assert.equal(take(s,10),true);assert.equal(s.health,44);
 s.spawn=[{t:100,key:'tecka',a:1}];
 for(let i=0;i<10/STEP;i++)step(s);
 assert.equal(s.overlays.pretisk,undefined);assert.equal(getStats(s).rate,1.05);
});
test('archive milestones pay once, nodes enforce dependencies and apply next run',()=>{
 const a=restoreArchive(null),s=newRun(1);s.phase='lost';s.stats.waves=4;
 assert.equal(record(a,s),2);assert.equal(record(a,s),0);
 const q=newRun(2);q.phase='lost';q.stats.waves=4;assert.equal(record(a,q),0);
 assert.equal(buyNode(a,'navyk'),false);assert.equal(buyNode(a,'pevnost'),true);assert.equal(buyNode(a,'pevnost'),false);
 assert.equal(newRun(2,a.nodes).health,84);assert.equal(s.health,72);assert.equal(a.notes,1);
});
test('a deterministic full run reaches final wave; no-upgrade baseline does not',()=>{
 const base=play(1024,'none',false);assert.equal(base.phase,'lost');assert.ok(base.waves>=2&&base.waves<=5);
 const full=play(1024,'vidle',true);assert.equal(full.phase,'won');assert.equal(full.waves,WAVES.length);
 assert.ok(full.stats.kinds.razitko&&full.stats.kinds.guma);assert.ok(full.stats.skillHits>2);
 assert.deepEqual(full,play(1024,'vidle',true));
});
test('opposing build stats really differ rather than only card text',()=>{
 const a=play(1041,'rozliv',true),b=play(1041,'pruraz',true);
 assert.notEqual(a.seconds,b.seconds);assert.notDeepEqual(a.history,b.history);
 assert.ok(a.stats.terrainTicks>b.stats.terrainTicks);
 assert.ok(Object.hasOwn(CARDS,'kompas'));
});

function capture(s){
 const {rng,meta,...rest}=s;
 return {...rest,meta:[...meta],bullets:rest.bullets.map(b=>({...b,hit:[...b.hit]}))};
}
test('1×, 2×, 4× and switching speed preserve events and simulation state',()=>{
 const make=()=>{const s=newRun(1234);s.phase='prep';s.wave=4;startWave(s);return s;};
 const prog=(s,blocks)=>{
  let carry=0;
  for(const [rate,frames] of blocks)for(let i=0;i<frames;i++)carry=advance(s,carry,.05,rate);
  assert.ok(carry<1e-8);return capture(s);
 };
 const a=prog(make(),[[1,240]]);
 assert.deepEqual(prog(make(),[[2,120]]),a);
 assert.deepEqual(prog(make(),[[4,60]]),a);
 assert.deepEqual(prog(make(),[[1,48],[2,36],[4,30]]),a);
 assert.ok(a.stats.shots>0&&a.enemies.length>0&&a.pickups.length>0);
 const wait=newRun(2);advance(wait,0,1e3,4);assert.equal(wait.elapsed,0);
});
test('arena transitions preserve the run and actually change paths',()=>{
 const s=newRun(1024);
 s.wave=3;s.phase='prep';s.style='vidle';s.ink=24;s.health=61;s.upgrade=2;
 assert.equal(startWave(s),true);
 assert.equal(arenaForWave(s.wave),ARENAS[1]);
 assert.equal(s.style,'vidle');assert.equal(s.ink,24);assert.equal(s.health,61);assert.equal(s.upgrade,2);
 const nonboss=s.spawn.filter(e=>e.key!=='razitko');
 assert.ok(nonboss.every(e=>[0,1].includes(e.track)&&Math.abs(Math.sin(e.a))<.17));
 assert.ok(nonboss.some(e=>e.track===0)&&nonboss.some(e=>e.track===1));
 const q=newRun(1024);q.wave=6;q.phase='prep';startWave(q);q.shotReady=1e6;
 assert.equal(arenaForWave(q.wave),ARENAS[2]);
 for(let i=0;i<150;i++)step(q);
 const lead=q.enemies[0];
 assert.ok(lead.waypoint>=1&&Math.abs(lead.z)>4.4,'a real mover bends across its entry quadrant before reaching center');
 assert.ok(q.enemies.some(e=>e.track===0)&&q.enemies.some(e=>e.track===1));
});
function foeFixture(key){
 const s=newRun(3);s.phase='prep';s.wave=6;startWave(s);
 s.spawn=[{t:0,key,a:0,track:-1},{t:100,key:'tecka',a:1,track:-1}];
 s.shotReady=1e6;step(s);
 const e=s.enemies[0];e.x=5;e.z=0;
 return [s,e];
}
test('splitter adds two real moving enemies to the active fight',()=>{
 const [s,e]=foeFixture('delivec');e.hp=1;s.charge=1;
 s.blots=[{id:100,r:1,x:5,z:0,t:5}];
 assert.equal(pulse(s),true);assert.ok(e.hp<=0);
 const small=s.enemies.filter(x=>x.k==='roj');
 assert.equal(small.length,2);assert.ok(small.every(x=>x.hp>0&&x.delay>0));
 const x=small[0].x;for(let i=0;i<25;i++)step(s);assert.ok(small[0].x<x);
});
test('the absorber consumes one actual stain and heals; transparent foes still take terrain damage',()=>{
 const [s,e]=foeFixture('savac');e.hp=1;
 s.blots=[{id:100,r:1.75,x:5,z:0,t:5},{id:101,r:1.75,x:5,z:0,t:5}];
 for(let i=0;i<45;i++)step(s);
 assert.equal(s.stats.sipped,1);assert.equal(s.blots.length,1);assert.ok(e.hp>=7);assert.equal(e.drank,true);
 const [q,g]=foeFixture('prelud');
 g.age=2.06;q.shotReady=0;step(q);assert.ok(g.phaseGhost);assert.equal(q.stats.shots,0);
 q.charge=1;q.blots=[{id:100,r:1,x:5,z:0,t:5}];const hp=g.hp;
 assert.equal(pulse(q),true);assert.ok(g.hp<hp);
});
