import * as T from 'three';
import { Kit, ink, brass, gold, ivory, bright, group, mount } from './kit.js';
import { BEATS, TAU, R, random, notesAt, clamp } from './score.js';

const jade='#15545c', rim='#82502d', face='#153344';

function hand(parent, length, width, tip, c, z) {
  const arm=group(parent,0,0,z);
  const k=new Kit();
  k.box(c,0,length*.354,0,width,length*.963,.261);
  k.rock(tip,0,length*.796,0,width*.925,length*.218,.336);
  k.hoop(tip,0,-length*.123,.117,width*.903,.185,20);
  k.disk('#f5ae45',0,0,.053,width*1.336,.32);
  k.build(arm,false);
  return arm;
}

export function makeWatch(world, scene) {
  const k=new Kit(), rng=random(249);
  const bands=[
    [R-.24,2.77,'#87512b'],[R-.294,2.826,gold],[R-.385,2.861,'#f1bc72'],
    [R-.414,2.895,rim],[R-.55,2.94,jade],[R-1.397,2.967,'#123b45'],
    [R-2.309,2.976,'#6d4a36'],[R-2.37,2.99,face],[R-3.907,3,'#0e2938'],
    [R-4.14,3.019,'#b4844e'],[R-4.26,3.039,'#3b2e2f'],[R-4.49,3.051,face]
  ];
  for (const [r,z,c] of bands) k.disk(c,0,0,z,r,.07,288);
  for(const [r,t] of [[R-.531,.048],[R-1.421,.028],[R-1.554,.014],[R-2.301,.014],[R-2.458,.032],[R-2.622,.02],[R-4.115,.091],[R-4.489,.072],[R-8.964,.087],[R-10.276,.026]]) {
    k.hoop(gold,0,0,3.086,r,t,260);
  }
  for(let i=0;i<BEATS;i++) {
    k.local(i*TAU*R/BEATS,-.909,3.05,()=>{
      const note=notesAt(i).find(n=>n[1]==='bell');
      const active=i%6===0;
      const c=active ? '#ffd697' : '#a5854f';
      const h=active? .664:(note? .231+(note[0]-53)*.008:.108);
      k.box(c,0,0,.012,active? .088:.043,h,.045);
      if(active) {
        k.disk(gold,0,-.975,.066,.132,.066,14);
        k.disk(brass,0,-.975,.107,.079,.049,12);
        k.box(rim,0,-.975,.139,.108,.02,.026,.577);
      } else if(note) {
        k.disk('#6b9b89',0,-.962,.057,.032,.018,8);
      }
    });
  }
  for(let i=0;i<120;i++) {
    k.local(i*TAU*R/120,-3.14,3.15,()=>{
      if(i%5===0) k.star(brass,0,-.061,0,.393);
      else {
        k.box('#668778',0,.112,0,.035,.281,.028);
        k.disk('#74947c',0,-.232,.057,.052,.018,8);
      }
    });
  }
  k.build(world,false);
  const dial=group(scene);
  const d=new Kit();
  d.disk(face,0,0,3.161,21.3,.085,180);
  d.hoop(brass,0,0,3.205,19.572,.083,160);
  d.hoop(gold,0,0,3.215,15.844,.056,160);
  d.hoop('#3b6b66',0,0,3.215,14.777,.064,160);
  for (let i=0;i<60;i++) {
    const major=i%5===0;
    d.local(i*TAU*R/60,-7.186,3.254,()=>{
      d.box(major?brass:gold,0,0,0,major? .253:.112,major?1.122:.531,.027);
      if(major) d.rock(brass,0,-1.7,.036,.432,.731,.164,0,bright);
    });
  }
  // An astronomical engraving, visible at the end of the ride.
  for(let i=0;i<113;i++) {
    d.local(TAU*rng()*R,Math.sqrt(rng())*14.15-R,3.27,()=>{
      if(i%4===0) d.star(brass,0,0,0,.16+rng()*.319);
      else d.disk('#537a78',0,0,0,.084+rng()*.17,.037,5);
    });
  }
  d.disk('#e5ac59',-7.4,6.42,3.33,3.22,.075,36,bright);
  d.disk(face,-6.192,7.608,3.416,3.05,.075,36);
  d.star(ivory,-5.7,7.7,3.52,.766);
  d.disk(gold,7.66,-6.76,3.334,2.241,.077,30);
  d.disk(brass,7.66,-6.76,3.415,1.888,.084,30,bright);
  for(let i=0;i<12;i++) {
    d.place(7.66,-6.76,3.343,i*TAU/12,()=>d.rock(brass,0,3.105,0,.189,.67,.085,0,bright));
  }
  d.disk(brass,0,0,4.889,1.139,.231,24);
  d.disk('#cf572d',0,0,5.08,.625,.245,24,bright);
  d.build(dial,false);
  const big=hand(dial,11.76,.81,brass,gold,3.792);
  const small=hand(dial,16.58,.432,ivory,brass,4.308);
  const pointer=group(scene,0,R-1.129,3.246);
  const pin = new Kit();
  pin.rock(brass,0,0,0,.12,.19,.09,0,bright);
  pin.rock('#fc6339',0,0,.052,.064,.097,.063,0,bright);
  pin.build(pointer,false);
  const chime=group(scene,0,R-.716,3.321);
  const spark=new Kit();
  spark.star('#ffdb89',0,0,0,.15);
  spark.build(chime,false);
  return (p,reveal,reduced)=>{
    dial.visible = reveal>.012;
    pointer.visible = chime.visible = reveal<.7;
    // 06:00 to midnight. The scenery may be wound backwards; neither hand is a timer.
    big.rotation.z=-(.5+1.5*p)*TAU;
    small.rotation.z=-p*18*TAU;
    const pulse=1-((p*BEATS)%1);
    chime.scale.setScalar(reduced?1:.5+pulse*1.32);
    chime.rotation.z=reduced?0:pulse;
    pointer.scale.setScalar(clamp(1-reveal));
  };
}
