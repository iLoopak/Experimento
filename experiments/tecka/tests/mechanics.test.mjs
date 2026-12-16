import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, DOT_GOALS, RADIUS, rng } from '../src/mechanics.js';

function advance(game, until, rate, limit=20, reduced=false){
  let dt=1/rate, t=0;
  while(!until()&&t<limit){game.advance(dt,reduced);t+=dt}
  assert.ok(until(),JSON.stringify({phase:game.phase,nails:game.nails,seams:game.seams,
    elapsed:t,positions:[game.a.x,game.b.x],goal:game.goals(),held:game.held}));
  return t;
}

function play(rate,offsets,reduced=false,abortAtSeam=false){
  const g=new Game();
  const go=fn=>advance(g,fn,rate,20,reduced);const is=s=>()=>g.phase===s;
  for(const [i,target] of DOT_GOALS.entries()){
    go(()=>g.a.x>=target+offsets[i]);g.input(true);
    go(()=>g.nails.length===i+1);
    if(i===2)break;
    g.advance(.7,reduced);
    assert.equal(g.nails.length,i+1,'holding cannot hit the next dot');
    g.input(false);
  }
  go(is('lend'));
  const aBefore=g.a.x,bBefore=g.b.x;
  g.advance(.1);
  assert.equal(g.a.x,aBefore,'press actually locks motion above the fold');
  assert.notEqual(g.b.x,bBefore,'it lends motion below');
  go(()=>g.seams.length===1);
  g.input(false);
  go(()=>g.ready()[0]);
  g.input(true);go(()=>g.seams.length===2);
  go(is('cross'));
  const firstGap=g.lens();
  assert.equal(firstGap,g.nails[1].x);
  g.input(false);go(()=>g.crossing().stalled);
  assert.equal(g.bridges.length,0,'cannot pass the gap without a physical bridge');
  g.advance(.12);
  assert.ok(g.crossing().stalled);
  g.input(true);go(()=>g.crossing().aligned);
  g.input(false);go(()=>g.bridges.length===1);
  go(is('cross'));
  const secondGap=g.lens();
  assert.equal(secondGap,1-g.nails[0].x);
  assert.notEqual(secondGap,firstGap,'opposite side, opposite hole');
  go(()=>g.crossing().aligned);g.input(true);
  go(is('align'));
  g.advance(.13,reduced);
  assert.equal(g.install,0,'a hold inherited from the bridge cannot start closure');
  g.input(false);
  go(()=>g.armed&&g.age>1.17);
  g.input(true);
  go(()=>g.install>=.4);
  g.input(false);
  const fraction=g.install;
  g.advance(.12);
  assert.equal(g.install,fraction,'the partially completed seam is retained');
  g.input(true);
  go(()=>g.install===1);
  if(abortAtSeam){
    g.input(false,false);
    g.advance(.1);
    assert.equal(g.phase,'align','losing focus is not a deliberate release');
    g.input(true);
  }
  g.input(false);
  assert.equal(g.phase,'wake');
  go(is('done'));
  return g;
}

test('wrong early hold neither hits a mark nor moves the dot',()=>{
  const g=new Game(),x=g.a.x;
  g.input(true);
  for(let i=0;i<30;i++)g.advance(.1);
  assert.equal(g.a.x,x);
  assert.equal(g.nails.length,0);
  assert.equal(g.b.x,.177,'the other layer is hidden and stationary in the opening');
  g.input(false);g.advance(.12);
  assert.ok(g.a.x>x);
});
test('all rules through replay on frames from 15 to 144 Hz, with accessible mode',()=>{
  for(const hz of [15,30,60,144]){
    for(const reduced of [false,true]){
      const g=play(hz,[-.054,-.034,.043],reduced,true);
      assert.equal(g.nails.length,3);assert.equal(g.seams.length,2);
      assert.equal(g.bridges.length,2);assert.ok(g.launched);
      assert.ok(g.stitch.links.length===2&&g.stitch.flow.length>=8);
      g.reset();
      assert.equal(g.phase,'dot');assert.equal(g.nails.length,0);assert.equal(g.bridges.length,0);
      assert.equal(g.total,0);
    }
  }
});
test('real player timing changes the actual apertures and the ending sculpture',()=>{
  const one=play(120,[-.045,-.038,-.049]), two=play(120,[.046,.043,.041]);
  assert.notEqual(one.bridges[0].gap,two.bridges[0].gap);
  assert.notEqual(one.bridges[1].gap,two.bridges[1].gap);
  assert.notEqual(one.stitch.seed,two.stitch.seed);
  assert.notDeepEqual(one.stitch.flow.map(p=>p.length),two.stitch.flow.map(p=>p.length));
});
test('120 different latches across the entire playable window still allow a complete playthrough',()=>{
  const r=rng(54);
  for(let n=0;n<120;n++){
    const g=play(48,Array.from({length:3},()=>RADIUS*(r()*1.75-.91)),n%2===0);
    assert.equal(g.phase,'done');
  }
});
