import * as T from 'three';
import { Kit, ink, brass, gold, ivory, bright, group, mount, print } from './kit.js';
import { R, LENGTH, clamp, random } from './score.js';

const red='#e8452a', deep='#921d26', iron='#243f50', black='#111c29', chrome='#bcd9d6';
const enamel='#145d66', glass='#ffcc74';
const cabWindow='#563332';

function locomotive(b) {
  // Cab, whistle and riveted roof.
  b.soft(red,-1.03,1.26,0,1.06,1.28,1.16,.045);
  b.soft(deep,-1.03,1.96,0,1.29,.19,1.4,.09);
  b.soft(ink,-1.03,2.025,0,1.34,.14,1.46,.06);
  b.box(brass,-1.03,1.913,.682,1.22,.037,.03);
  b.soft(gold,-1.06,1.47,.582,.78,.62,.055,.025);
  b.soft(cabWindow,-1.06,1.47,.614,.7,.54,.016,.02);
  b.box(glass,-1.06,1.54,.627,.66,.36,.016,0,bright);
  b.box(ink,-1.06,1.47,.643,.04,.57,.03);
  b.box(brass,-1.06,1.145,.643,.84,.05,.05);
  b.soft(deep,-1.06,.899,.591,.71,.29,.037,.025);
  for(const x of [-1.46,-.62]) b.box(brass,x,1.266,.591,.024,1.13,.027);
  for(let i=0;i<6;i++) b.disk(brass,-1.46+i*.166,.7,.594,.016,.018,8);
  b.cyl(brass,-.7,2.21,0,.063,.24);
  b.cyl(gold,-.7,2.34,0,.095,.07,0,14,.62);
  // Large horizontal boiler with brass barrel hoops, steam dome and flared smokestack.
  b.cyl(red,.445,1.118,0,.465,1.96,Math.PI/2,36);
  for (const x of [-.426,-.35,.17,.81,1.17]) {
    b.cyl(x===-.35?deep:gold,x,1.118,0,.482,.065,Math.PI/2,36);
    b.cyl(brass,x-.016,1.118,0,.485,.02,Math.PI/2,36);
  }
  b.cyl(iron,1.37,1.118,0,.484,.3,Math.PI/2,36);
  b.cyl(ink,1.536,1.118,0,.436,.06,Math.PI/2,36);
  b.cyl(brass,1.574,1.118,0,.316,.025,Math.PI/2,36);
  b.cyl(iron,1.595,1.118,0,.296,.024,Math.PI/2,36);
  b.cyl(gold,1.618,1.118,0,.08,.04,Math.PI/2);
  b.cyl(deep,-.081,1.58,0,.24,.14,0,24);
  b.cyl(gold,-.081,1.72,0,.195,.25,0,24);
  b.ball(brass,-.081,1.855,0,.195,.115,.195);
  b.cyl(iron,1.007,1.57,0,.235,.18,0,24,.82);
  b.cyl(ink,1.007,1.832,0,.16,.51,0,24,1.22);
  b.cyl(gold,1.007,2.04,0,.2,.073,0,24);
  b.cyl(iron,1.007,2.141,0,.192,.16,0,24,1.4);
  b.cyl(ink,1.007,2.22,0,.286,.061,0,24);
  b.cyl(black,1.007,2.253,0,.224,.018,0,24);
  b.cyl(gold,1.485,1.657,0,.192,.234,Math.PI/2,24);
  b.cyl('#fff7c0',1.609,1.657,0,.144,.012,Math.PI/2,24,1,bright);
  for(const x of [-.4,.14,.81,1.29]) b.rod(gold,[x,1.2,.43],[x,1.33,.532],.032);
  b.rod(brass,[-.42,1.33,.532],[1.312,1.33,.532],.027);
  b.rod(iron,[-.42,.875,.532],[1.312,.875,.532],.039);
  b.soft(red,1.556,.535,0,.271,.226,1.323,.03);
  for(const z of [-.45,.45]) b.cyl(black,1.72,.536,z,.115,.14,Math.PI/2);
  for(let i=-3;i<=3;i++) b.rod(deep,[1.52,.49,i*.166],[1.859,.116,i*.2],.045);
  b.box(red,1.83,.148,0,.14,.087,1.41);
}

function coach(b) {
  b.soft(enamel,0,1.21,0,2.56,1.16,1.05,.05);
  b.box(ivory,0,1.402,.007,2.52,.718,1.065);
  b.box(brass,0,.983,.545,2.525,.052,.04);
  b.soft(iron,0,1.812,0,2.728,.242,1.248,.104);
  b.box(gold,0,1.703,.609,2.584,.046,.048);
  for(let i=-2;i<=2;i++) {
    const x=i*.463;
    b.soft(ink,x,1.378,.546,.376,.517,.049,.043);
    b.soft(i===1?'#ffe3a4':glass,x,1.381,.574,.319,.446,.013,.025,0,bright);
    b.box(iron,x,1.473,.585,.34,.031,.018);
    if(i===-1||i===2) {
      b.ball(cabWindow,x-.04,1.241,.605,.08,.114,.021);
      b.disk(cabWindow,x,1.356,.611,.072,.018,12);
    }
    b.box(gold,x,.804,.534,.39,.022,.03);
  }
  for(const x of [-1.24,1.24]) b.rod(brass,[x,.736,.592],[x,1.63,.592],.024);
  for (const x of [-.83,0,.83]) b.cyl(iron,x,1.961,0,.087,.102);
}

function parcels(b) {
  b.soft(deep,0,.866,0,1.85,.61,1.1,.034);
  const bags=[['#c67a38',-.46,.68,.56,.14],['#259277',.31,.739,.475,-.091],['#ffba43',-.11,.637,.341,-.15]];
  bags.forEach(([c,x,w,h,a],i)=>{
    b.place(x,i===2?1.778:1.324,.11,a,()=>{
      b.soft(c,0,0,0,w,h,.691,.063);
      for(const sign of [-1,1]) b.box('#6a3529',w*.29*sign,0,0,.051,h+.016,.704);
      b.hoop(ink,0,h*.47,0,.099,.022,12);
    });
  });
  b.box(red,0,1.1,.568,1.845,.119,.052);
  b.box(ivory,0,.849,.57,.53,.288,.055);
  for(const s of [-1,1]) b.rod(deep,[0,.82,.607],[s*.251,.974,.607],.015);
  b.ball('#ff5832',-.911,.925,.496,.09,.105,.11,0,bright);
}

function wheel(car,x,r) {
  const turn=group(car,x,r,.559);
  const b=new Kit();
  b.disk(black,0,0,0,r,.119,24);
  b.disk(iron,0,0,.064,r*.791,.012,24);
  b.hoop(chrome,0,0,.064,r*.936,.021,24);
  b.hoop(deep,0,0,.087,r*.748,.034,24);
  for(let i=0;i<4;i++) b.box(red,0,0,.097,r*1.41,r*.108,.043,i*Math.PI/4);
  b.disk(brass,0,0,.136,r*.232,.07,16);
  b.build(turn);
  return {turn,r};
}

export function makeTrain(scene) {
  const root=group(scene), wheels=[], cars=[];
  for(const [index,s,fn,axles,r,length] of [
    [0,1,locomotive,[-1.056,-.2,.678],.378,3.184],
    [1,-2.14,coach,[-.902,.902],.282,2.662],
    [2,-4.641,parcels,[-.576,.576],.276,1.986]
  ]) {
    const car=mount(root,s,.25,1.621);
    const b=new Kit();
    b.soft(black,0,.539,0,length,.216,1.056,.043);
    b.box('#b03824',0,.613,.564,length,.14,.053);
    b.box(brass,0,.663,.596,length,.022,.022);
    b.box(ink,0,.407,0,length+.608,.13,.34);
    fn(b);
    axles.forEach(x=>{
      b.disk(black,x,r,-.49,r,.102);
      wheels.push(wheel(car,x,r));
    });
    if(!index) {
      wheels.push(wheel(car,1.292,.193));
      b.cyl(iron,1.17,.487,.571,.135,.47,Math.PI/2);
      print(car,'24',-1.06,.892,.636,1.035,.311,'#ffecb4','bold 92px Georgia');
    }
    b.build(car);
    cars.push(car);
  }
  const link=group(cars[0]);
  const rods=new Kit();
  rods.soft(chrome,-.189,0,.785,1.921,.084,.057,.032);
  for(const x of [-1.056,-.2,.678]) rods.disk(gold,x,0,.822,.059,.046,10);
  rods.build(link);
  const smoke = group(cars[0]);
  const rnd=random(42), clouds=[];
  const cloudGeo=new T.IcosahedronGeometry(1,1);
  for(let i=0;i<18;i++) {
    const c=new T.Mesh(cloudGeo,new T.MeshBasicMaterial({color:ivory,transparent:true,opacity:.7,depthWrite:false}));
    smoke.add(c);
    clouds.push({mesh:c,off:rnd()-.5});
  }
  const flareCanvas=document.createElement('canvas');
  flareCanvas.width=flareCanvas.height=128;
  const ctx=flareCanvas.getContext('2d');
  const radial=ctx.createRadialGradient(64,64,0,64,64,64);
  radial.addColorStop(0,'#ffef9a');
  radial.addColorStop(.24,'#ffbd5766');
  radial.addColorStop(1,'#ffba6800');
  ctx.fillStyle=radial;
  ctx.fillRect(0,0,128,128);
  const glow=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(flareCanvas),blending:T.AdditiveBlending,depthWrite:false}));
  cars[0].add(glow);
  glow.position.set(1.69,1.666,.075);
  const bell=group(cars[0],-.7,2.4,.082);
  const trills=new Kit();
  for(let i=0;i<5;i++) {
    const a=1.3*(i/4-.5);
    trills.rod(ivory,[.21*Math.sin(a),.21*Math.cos(a),0],[.54*Math.sin(a),.54*Math.cos(a),0],.025,8,bright);
  }
  trills.build(bell,false);
  const chimney=new T.Vector3(1.007,2.25,0);
  return {
    root, engine:cars[0],
    update(p,t,night,reduced,blast,velocity,pull) {
      const travel=p*LENGTH, angle=travel/.378;
      for(const {turn,r} of wheels) turn.rotation.z=-travel/r;
      link.position.set(.182*Math.sin(angle),.378+.182*Math.cos(angle),0);
      glow.scale.setScalar(1.45+night*1.93);
      glow.material.opacity=.4+night*.53;
      bell.visible=blast>0;
      bell.scale.setScalar(reduced ? 1 : .55+Math.sqrt(blast)*.85);
      const speed=clamp(velocity,-2,2);
      clouds.forEach(({mesh,off},i)=>{
        const u=(i/clouds.length+t*.415)%1;
        const blow=blast*(1-u)*.55;
        const r=(.077+u*.285+blow*.2)*(1+off*.62);
        mesh.position.copy(chimney);
        mesh.position.x-=(.598+speed*2.88)*u*u+.23*u+off*u*.64;
        mesh.position.y+=(1.817+off*.7)*u+blow;
        mesh.position.z+=off*.33;
        mesh.scale.set(r*1.36,r,r);
        mesh.material.opacity=(1-u*u)*.73*(1-pull);
        mesh.visible=(!reduced||i%4===0) && pull<.97;
      });
      if(!reduced) cars.forEach((car,i)=>car.rotation.x=.01*Math.sin(travel*3+i));
    }
  };
}
