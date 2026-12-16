import * as T from 'three';
import { Kit, ink, brass, gold, ivory, bright, group, mount, print, windowGlass } from './kit.js';
import { R, LENGTH, TAU, random, clamp, ease } from './score.js';

const pine = ['#155555','#277967','#409667','#508359','#237671'];
const leaves = ['#538e43','#d19b35','#88b054','#b5bb4b','#529353','#5c9e78'];
const walls = ['#fad694','#df6f52','#fff0cc','#7cc7bf','#fba860','#ffedb9'];
const roofs = ['#ae382d','#263f52','#b95839','#2b6871','#d1492d'];
const cherry='#d23e30', wood='#8b533a', cedar='#4b392f', sail='#fbefd2', porthole='#24525e';
const pair = [-1,1];
const choice = (rng,list) => list[Math.floor(rng()*list.length)];

function sapling(b,rng,h,pineTree,snow) {
  b.cyl(wood,0,.255*h,0,h*.044,.52*h,0,7,.55);
  if(pineTree) {
    const c=choice(rng,pine);
    for(let i=0;i<3;i++) {
      const w=(.205-.028*i)*h, y=(.411+i*.161)*h;
      b.cyl(i===2 ? '#38866b' : c,0,y,0,w,.472*h,0,9,.025);
      if(snow) b.cyl('#d9f3f0',0,y+.056*h,0,w*.84,.384*h,0,9,.045);
    }
  } else {
    const c=choice(rng,leaves);
    b.rock(c,0,h*.718,0,h*.266,h*.335,h*.251,.34);
    for (const sign of pair) {
      b.rod(wood,[0,.25*h,0],[sign*.185*h,.565*h,0],h*.018,6);
      b.rock(sign===-1?c:choice(rng,leaves),sign*.172*h,h*(.552+rng()*.135),0,h*.163,h*.22,h*.184,.56*sign);
    }
  }
}

function windowAt(b,x,y,z,w,h,balcony=false) {
  b.box('#694538',x,y,z,w+.077,h+.089,.073);
  b.box('#ffd578',x,y,z+.045,w,h,.036,0,windowGlass);
  b.box(cedar,x,y,z+.065,.024,h,.026);
  b.box(cedar,x,y+h*.153,z+.065,w,.027,.026);
  b.box(sail,x,y-h/2-.052,z+.053,w+.128,.067,.14);
  if (balcony) {
    b.box('#994334',x,y-h*.51,z+.115,w+.06,.117,.102);
    for(let i=-1;i<=1;i++) b.rock(i===0?'#f38b36':cherry,x+i*w*.33,y-h*.37,z+.119,.068);
  }
}

function house(b,rng,w,floors,style='cottage') {
  const high = floors*.837+.23;
  const c=choice(rng,walls), roof=choice(rng,roofs);
  const station=style==='station';
  b.box(c,0,high*.5-.057,0,w,high+.114,1.377);
  b.box(cedar,0,.086,.01,w+.079,.173,1.46);
  b.box(ivory,0,high-.036,0,w+.123,.096,1.48);
  for (const s of pair) {
    b.box(roof,0,high+.244,s*.412,w+.269,.129,1.071,[-s*.604,0,0]);
    b.box('#f5e1ba',s*(w*.5-.046),high*.52,.692,.086,high*.942,.071);
  }
  b.box(roof,0,high+.535,0,w+.291,.123,.143);
  b.box('#a74e39',w*.278,high+.571,-.277,.265,.949,.266);
  b.box(cedar,w*.278,high+1.018,-.277,.331,.113,.335);
  const cols=Math.floor(w/.706);
  for(let floor=0;floor<floors;floor++) {
    for(let col=0;col<cols;col++) {
      const x=(col-(cols-1)/2)*(w/(cols+.23));
      if(col===Math.floor(cols/2) && floor===0) {
        b.box(cedar,x,.397,.71,.45,.8,.087);
        b.box(porthole,x,.37,.756,.353,.74,.043);
        b.disk(brass,x+.112,.361,.8,.032);
        b.box(wood,x,.1,.888,.552,.129,.45);
      } else windowAt(b,x,.54+floor*.843,.7,.326,.421, floor===1&&rng()<.64);
    }
    if(floor) b.box('#ffe6b9',0,floor*.838+.077,.714,w,.055,.094);
  }
  if(station||rng()<.39) {
    for(let i=0;i<11;i++) b.box(i%2?ivory:cherry,(i-5)*w/11,1.077,.936,w/11+.006,.111,.646,[.346,0,0]);
    for(const s of pair) b.box(cedar,s*w*.446,.47,1.139,.049,.949,.052);
  }
}

function tower(b) {
  b.box('#f9c26e',0,1.648,0,1.076,3.407,1.076);
  for (const s of pair) b.box('#ffeec2',s*.49,1.65,.537,.094,3.38,.078);
  b.box(porthole,0,.542,.563,.505,1.1,.08);
  b.box(cedar,0,2.053,0,1.221,.135,1.208);
  b.box(ivory,0,3.303,0,1.32,.128,1.326);
  b.disk(ink,0,2.678,.564,.45);
  b.disk(sail,0,2.678,.588,.38);
  b.rod(ink,[0,2.678,.63],[.18,2.803,.63],.027);
  b.rod(ink,[0,2.678,.63],[-.1,2.936,.63],.023);
  b.disk(gold,0,2.678,.665,.053);
  b.cyl('#286369',0,3.826,0,.96,1.033,[0,Math.PI/4,0],4,.284);
  b.cyl('#234e57',0,4.35,0,.235,.218,0,10,.61);
  b.ball(brass,0,4.537,0,.141);
  b.cyl(gold,0,4.849,0,.026,.55);
  b.box(cherry,.216,4.996,0,.444,.222,.056);
}

function windmill(b,g,s) {
  b.cyl('#fbe0ad',0,1.353,0,.941,2.806,0,18,.642);
  b.cyl('#a43b34',0,3.04,0,.773,.838,0,15,.041);
  b.cyl(wood,0,1.4,0,.967,.14);
  b.box(cedar,0,.39,.853,.455,.78,.146);
  windowAt(b,0,1.796,.742,.33,.352);
  const rotor=mount(g,s,2.635,-.024);
  const blade=new Kit();
  for(let i=0;i<4;i++) blade.place(0,0,0,i*Math.PI/2,()=>{
    blade.box(cedar,0,.946,0,.081,1.93,.085);
    blade.box(ivory,.162,1.244,0,.267,1.343,.068);
    for(let j=0;j<6;j++) blade.box(j===5?cherry:wood,.168,.663+j*.237,.04,.274,.039,.037);
  });
  blade.disk(gold,0,0,.057,.153,.159);
  blade.build(rotor);
  return rotor;
}

function boat(b,rng) {
  b.box('#854538',0,.112,0,1.523,.273,.659);
  b.box(ivory,0,.207,0,1.705,.074,.701);
  b.rod(cedar,[0,.17,0],[0,2.048,0],.033);
  for(const s of pair) {
    const h=s>0?1.459:1.168;
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute([
      s*.054,.38,0,s*.735,.381,0,s*.045,.38+h,0],3));
    geo.setIndex(s>0?[0,1,2]:[0,2,1]);
    geo.computeVertexNormals();
    b.shape(geo,s>0?sail:choice(rng,[cherry,'#f1a13d']),0,0,0);
  }
  b.box(cherry,-.185,1.955,.009,.39,.173,.027);
}

function lighthouse(b) {
  for(let j=0;j<4;j++) b.cyl(j%2?cherry:ivory,0,.382+j*.724,0,.604-.062*j,.73,0,18,.899);
  b.cyl(iron,0,2.968,0,.588,.145);
  b.cyl('#ffcc63',0,3.318,0,.357,.585,0,16,1,bright);
  for(const s of pair) b.box(ink,s*.282,3.312,.273,.058,.6,.053);
  b.cyl(iron,0,3.789,0,.571,.493,0,20,.05);
  b.ball(brass,0,4.045,0,.076);
  for(let i=0;i<3;i++) b.disk(porthole,0,.414+.726*i,.612-.064*i,.1);
}
const iron='#203e4c';

function observatory(b) {
  b.cyl('#ce7751',0,.84,0,1.428,1.716,0,24,.926);
  b.cyl(cedar,0,1.654,0,1.46,.163,0,24);
  b.ball('#3a9087',0,1.776,0,1.373,1.302,1.363);
  b.box(iron,.151,2.384,1.041,.319,1.058,.29,.098);
  b.rod(iron,[.165,2.312,1.092],[1.443,3.616,1.482],.253,18);
  b.rod(brass,[1.263,3.436,1.421],[1.483,3.687,1.523],.344,18);
  for(let i=-1;i<=1;i++) windowAt(b,i*.683,.804,1.421-.179*Math.abs(i),.371,.543);
}

function lamp(b,height=1.28) {
  b.cyl(ink,0,height*.473,0,.048,height,0,8,.672);
  b.cyl(ink,0,.118,0,.126,.253,0,8,.731);
  b.cyl(brass,0,height-.137,0,.092,.074,0,8);
  b.cyl('#ffcf7e',0,height+.071,0,.116,.34,0,6,1.336,bright);
  b.cyl(iron,0,height+.331,0,.221,.208,0,8,.14);
  b.ball(brass,0,height+.456,0,.049);
}

function bunting(b,a,z) {
  for(let i=0;i<=12;i++) {
    const x=i*.311;
    const y=2.491+.113*(x-1.865)**2;
    b.rod(cedar,[a+x-.32,y-(x-1.866)*.063+.01,z],[a+x,y,z],.019,5);
    b.cyl([cherry,ivory,'#ffb731','#23898b'][i%4],a+x,y-.124,z,.011,.251,0,4,10.4);
  }
  for(const x of [a-.311,a+3.732]) b.cyl(wood,x,1.417,z,.049,3.039,0,8);
}

export function makeGround(world) {
  const rng=random(247), rotors=[];
  const base=new Kit();
  base.disk('#123d46',0,0,-.309,R-.214,5.866,256);
  base.disk('#246455',0,0,-.29,R-.116,5.441,256);
  base.disk('#447b6a',0,0,-.067,R-.279,5.711,256);
  for(const z of [1.124,2.116]) {
    base.hoop(ink,0,0,z,R+.152,.095,320);
    base.hoop('#acc1ac',0,0,z,R+.213,.044,320);
  }
  base.hoop('#745132',0,0,2.442,R-.117,.069,260);
  base.hoop(gold,0,0,2.47,R-.193,.036,260);
  base.build(world);
  for(let sector=0;sector<18;sector++) {
    const k=new Kit(),start=sector*LENGTH/18;
    for(let i=0;i<24;i++) {
      const s=start+i*LENGTH/432;
      const lake=s>65&&s<84;
      const snow=s>104&&s<128;
      k.local(s,-.044,-.92,()=>{
        k.box(lake?'#4caaa8':snow?'#dceae6':s<22||s>151?'#91a06a':s<42?'#cfaf59':'#508767',
          0,-.012,0,.404,.139,3.923);
        k.box('#584333',0,.008,2.54,.408,.12,1.621);
        k.box('#9b6039',0,.086,2.54,.198,.136,1.483);
        if(lake&&i%2===0) k.box('#b3e8cd',0,.064,-1.7+rng()*3.163,.126+rng()*.233,.02,.057);
      });
      if(i%2===0) {
        k.local(s,0,2.31,()=>{
          k.rock(snow?'#b8d7dc':choice(rng,['#43614a','#849556','#385747']),0,-.108,0,.161+rng()*.207,.11+rng()*.103,.22);
          if(i%4===0) for(const j of pair) {
            k.rock(snow?'#ffffff':choice(rng,[brass,'#ff9051',ivory,'#a8b86c']),j*.057,.001,.079,.062,.1,.067,-.31*j);
          }
        });
      }
    }
    k.build(world);
  }
  // Each settlement has its own silhouettes, props and local grammar.
  for(let sector=0;sector<16;sector++) {
    const s0 = sector*LENGTH/16, k=new Kit();
    for(let j=0;j<13;j++) {
      const s=s0+j*LENGTH/(16*13)+rng()*.23;
      if(s>65&&s<84 || s>132&&s<140) continue;
      const thick=s>87&&s<127;
      const h= (thick?1.73:1.09)+rng()*(thick?2.36:1.66);
      k.local(s,-.089,-2.16-rng()*.59,()=>{
        sapling(k,rng,h,thick||rng()<.31,s>104&&s<129);
      });
    }
    for (let j=0;j<15;j++) {
      const s=s0+j*LENGTH/240;
      if(s>65&&s<84) continue;
      k.local(s,-.068,.3,()=>{
        k.rock(s>104&&s<128?'#cee1dd':choice(rng,['#779245','#32634a','#729857']),0,0,0,.39+rng()*.17,.19+rng()*.29,.267);
        if(j%2) for(let d=0;d<3;d++) k.rock(choice(rng,[brass,cherry,ivory]),d*.141,.166+rng()*.19,.074,.078);
      });
    }
    k.build(world);
  }
  const settlement = (s,z,fn) => {
    const k=new Kit();
    k.local(s,-.049,z,()=>fn(k));
    k.build(world);
  };
  for (const [s,w,f] of [
    [-10,2.2,2],[-7.4,2.55,3],[-4.8,2.3,2],[-2.15,2.7,1],[2,2.7,1],
    [7.28,3.17,2],[10.61,2.83,3],[14.2,2.17,2],[17.71,2.87,1],
    [29.9,3.17,1],[33.97,2.68,1],[50.85,3.2,2],[54.48,2.57,1],
    [62.8,2.792,2],[88.81,2.75,2],[109.7,2.4,1],[121.8,2.77,2],[149.4,2.36,2]
  ]) settlement(s,-1.071,k=>house(k,rng,w,f,s===7.28?'station':'cottage'));
  settlement(4.38,-.608,k=>tower(k));
  settlement(19.58,-.808,k=>bunting(k,-1.8,.812));
  for (const s of [24,39.3]) settlement(s,-1.139,k=>rotors.push({node:windmill(k,world,s),s}));
  for (const s of [67,70.67,79.7,82.25]) settlement(s,-.392-rng()*1.23,k=>boat(k,rng));
  settlement(75.31,-.421,k=>lighthouse(k));
  settlement(136.14,-1.31,k=>observatory(k));
  for(const s of [-11.5,-5.47,3.66,9.21,15.657,22.64,33.16,49.57,57.48,62.561,73.2,84,89.9,107.8,124.4,133.483,143.5]) {
    settlement(s,.591,k=>lamp(k));
  }
  for(const s of [-6.18,-.21,5.989,12.516,16.299,27,32.176,36.374,42.575,45,46.84,48.76,55.99,58.4,59.742,65.05,85.66,86.67,91,92.9,94,96.22,97.25,99.81,101.54,104.29,106.82,112,113.95,116.3,119.905,123.53,126.1,128.05,130.507,131.605,139.76,142.05,144.65,146.533,151.577]) {
    settlement(s,-.13-rng()*.69,k=>sapling(k,rng,1.489+rng()*1.777,s>85&&s<132,s>104&&s<128));
  }
  for(const s of [111.44,115.111,118.75,127.71]) {
    settlement(s,-2.107,k=>{
      const h=3.451+rng()*1.641;
      k.rock('#709394',0,h*.277,0,1.94,h*.624,1.391,.198);
      k.cyl(ivory,-.191,h*.821,0,1.046,h*.457,0,6,.063);
    });
  }
  const sign=mount(world,7.297,1.51,.278);
  const nameplate=new Kit();
  nameplate.box('#143c50',0,0,0,2.075,.46,.075);
  nameplate.box(brass,0,.214,.051,2,.021,.027);
  nameplate.box(brass,0,-.214,.051,2,.021,.027);
  nameplate.build(sign);
  print(sign,'MĚSTEČKO',0,0,.054,1.882,.372,ivory,'bold 76px sans-serif');
  return (p,t,night)=>{
    for (const {node,s} of rotors) node.rotation.z=-s/R+p*8*TAU+t*.142;
    windowGlass.color.setRGB(.22+night*.97,.26+night*.87,.32+night*.43);
  };
}
