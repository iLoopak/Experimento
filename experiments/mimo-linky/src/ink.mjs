import * as THREE from 'three';
import {rng,FOES,DROPS,ARENAS,arenaForWave,LIMIT} from './sim.mjs';
import {makeSprites,INK,RED as RUST,CREAM as PAP,SEA,DULL as FAINT} from './plates.mjs';
export const WIDTH = 26.4;
const HALF=WIDTH/2, TAU=Math.PI*2;
const el=(x,y,rx,ry,n=25,a=0,b=TAU)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return [x+Math.cos(t)*rx,y+Math.sin(t)*ry];});
function position(q,x,z){q.position.set(x,-z,0);return q;}
function line(scene,arr,color,opacity,layer=2,loop=false){
 const g=new THREE.BufferGeometry().setFromPoints(arr.map(([x,z])=>new THREE.Vector3(x,-z,0)));
 const mat=new THREE.LineBasicMaterial({color,opacity,transparent:true,depthTest:false,depthWrite:false,alphaToCoverage:true});
 const obj=loop?new THREE.LineLoop(g,mat):new THREE.Line(g,mat);
 obj.renderOrder=layer;scene.add(obj);return obj;
}
function updateLine(target,arr){
 const a=target.geometry.getAttribute('position');
 for(let i=0;i<a.count;i++){const p=arr[Math.min(i,arr.length-1)];a.setXYZ(i,p[0],-p[1],0);}
 a.needsUpdate=true;
}
function drawnArena(s){return arenaForWave(s.wave+(s.phase==='prep'?1:0));}
function gatePath(g){return [[Math.cos(g.a)*LIMIT,Math.sin(g.a)*LIMIT],...g.turns,[0,0]];}
function band(points,width){
 const left=[],right=[];
 for(let i=0;i<points.length;i++){
   const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],v=points[i];
   const angle=Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2;
   const q=i===points.length-1?width*.53:width;
   const x=Math.cos(angle)*q,z=Math.sin(angle)*q;
   left.push([v[0]+x,v[1]+z]);right.push([v[0]-x,v[1]-z]);
 }
 return {left,right,polygon:[...left,...right.reverse()]};
}
function stageInk(scene,level){
 const group=new THREE.Group();group.visible=false;scene.add(group);
 const red=level===ARENAS[2]?SEA:RUST;
 for(const g of level.gates){
   const pts=gatePath(g);
   const detail=band(pts,level===ARENAS[2]?1.70:1.55);
   const boundary=new THREE.Shape(detail.polygon.map(([x,z])=>new THREE.Vector2(x,-z)));
   const fill=new THREE.Mesh(new THREE.ShapeGeometry(boundary),new THREE.MeshBasicMaterial({color:red,opacity:.18,transparent:true,side:THREE.DoubleSide,depthTest:false,depthWrite:false}));
   fill.renderOrder=1;group.add(fill);
   group.add(line(scene,detail.left,red,.58,2));group.add(line(scene,detail.right,red,.58,2));
   const [ax,az]=pts[0], dx=Math.cos(g.a), dz=Math.sin(g.a);
   const p=[[ax-dz*1.65,az+dx*1.65],[ax-dz*.79-dx*.78,az+dx*.79-dz*.78],[ax+dz*.79-dx*.78,az-dx*.79-dz*.78],[ax+dz*1.65,az-dx*1.65]];
   group.add(line(scene,p,INK,.94,2));
   for(let j=1;j<pts.length;j++){
    const [x0,z0]=pts[j-1], [x1,z1]=pts[j], w=Math.hypot(x1-x0,z1-z0);
    for(let d=1.26;d<w-.1;d+=1.38){
      const x=x0+(x1-x0)*d/w,z=z0+(z1-z0)*d/w,a=Math.atan2(z1-z0,x1-x0);
      const n=.55;
      const arrow=[[x-Math.cos(a-.62)*n,z-Math.sin(a-.62)*n],[x,z],[x-Math.cos(a+.62)*n,z-Math.sin(a+.62)*n]];
      group.add(line(scene,arrow,red,.63,2));
    }
   }
 }
 return group;
}
export class SketchRenderer{
 constructor(container){
  this.container=container; this.scene=new THREE.Scene();
  this.camera=new THREE.OrthographicCamera(-HALF,HALF,HALF,-HALF,.1,80);this.camera.position.z=30;
  this.renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,premultipliedAlpha:false,powerPreference:'low-power'});
  this.renderer.setClearColor(0,0);this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.setPixelRatio(Math.min(1.7,devicePixelRatio||1));
  this.renderer.domElement.setAttribute('aria-hidden','true');this.renderer.domElement.className='scene-canvas';container.prepend(this.renderer.domElement);
  this.sprites=makeSprites();this.pools={};this.fx=[];this.angle=0;this.kick=0;this.seed=rng(118);
  this.resize();this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(container);
  this.circle=line(this.scene,el(0,0,9.25,9.25,92),SEA,.61,1);
  this.rail=line(this.scene,el(0,0,12.25,12.25,112),INK,.78,1);
  this.sketch=line(this.scene,el(0,0,12.04,12.06,110),RUST,.72,1);
  this.castRing=line(this.scene,el(0,0,1,1,88),RUST,.85,8);this.castRing.visible=false;
  this.castAim=line(this.scene,Array.from({length:44},()=>[0,0]),RUST,.62,8);this.castAim.visible=false;this.castAim.frustumCulled=false;this.castRing.frustumCulled=false;this.circle.frustumCulled=false;
  this.winRing=line(this.scene,el(0,0,1,1,80),RUST,0,8);this.winRing.visible=false;this.winRing.frustumCulled=false;
  this.polar=[];
  for(let i=0;i<4;i++){const a=i/4*TAU;
   const pts=[[Math.cos(a)*11.58,Math.sin(a)*11.58],[Math.cos(a)*12.81,Math.sin(a)*12.81]];
   this.polar.push(line(this.scene,pts,INK,.87,2));
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(40*9),3));
  this.sector=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:RUST,opacity:.2,transparent:true,side:THREE.DoubleSide,depthTest:false,depthWrite:false}));
  this.sector.frustumCulled=false;this.sector.renderOrder=2;this.sector.visible=false;
  this.scene.add(this.sector);
  this.trackLayers=ARENAS.slice(1).map(l=>stageInk(this.scene,l));
 }
 resize(){const w=this.container.clientWidth;if(w){this.renderer.setSize(w,w,false);}}
 worldPoint(clientX,clientY){const b=this.container.getBoundingClientRect();return [(clientX-b.left)/b.width*WIDTH-HALF,(clientY-b.top)/b.height*WIDTH-HALF];}
 stamp(key,i=0,layer=3){
  const pool=this.pools[key]??=[];let s=pool[i];
  if(!s){
   const mat=new THREE.SpriteMaterial({map:this.sprites[key],transparent:true,depthTest:false,depthWrite:false,alphaTest:.008,toneMapped:false});
   s=new THREE.Sprite(mat);s.renderOrder=layer;s.visible=false;pool[i]=s;this.scene.add(s);
  }
  s.visible=true;s.material.rotation=0;s.material.opacity=1;s.material.color.setHex(0xffffff);return s;
 }
 show(name,x,z,w,h=w,{i=0,rot=0,alpha=1,layer=3,tint=null}={}){
  const a=this.stamp(name,i,layer);
  a.renderOrder=layer;a.scale.set(w,h,1);a.material.rotation=rot;a.material.opacity=Math.max(0,Math.min(1,alpha));if(tint)a.material.color.set(tint);
  return position(a,x,z);
 }
 events(events,reduce){
  for(const a of events){
   if(a.kind==='fire'){this.kick=.17;this.angle=a.detail.angle;}
   if(a.kind==='kill'||a.kind==='hit'||a.kind==='leak'||a.kind==='interrupt'||a.kind==='pickup'||a.kind==='split'||a.kind==='gulp'){
    if(a.kind==='hit'&&reduce)continue;
    const t=a.kind==='kill'?.39:.24,w=a.kind==='kill'?2.15:a.kind==='interrupt'?3:1.45;this.fx.push({ ...a, t,life:t,w,rot:this.seed()*TAU,shape:'hit'});
   }
   if(a.kind==='splash'||a.kind==='pulseRing'||a.kind==='slam'||a.kind==='bossDown'){
    const t=a.kind==='pulseRing'?.58:.40,w=a.kind==='pulseRing'?a.detail*2:a.kind==='splash'?a.detail*2.35:4;this.fx.push({...a,t,life:t,w,rot:0,shape:'halo'});
   }
   if(a.kind==='wipe')this.wipe={a:a.detail.a,life:.42};
  }
  if(this.fx.length>70)this.fx.splice(0,this.fx.length-70);
 }
 draw(s,stats,dt,reduce=false){
  for(const pool of Object.values(this.pools))for(const m of pool)m.visible=false;
  this.kick=Math.max(0,this.kick-dt);
  const aDraw=drawnArena(s);
  if(this.lastArena&&this.lastArena!==aDraw){this.fx=[];this.wipe=null;}
  this.lastArena=aDraw;
  this.trackLayers.forEach((g,i)=>g.visible=aDraw===ARENAS[i+1]);
  this.rail.material.opacity=aDraw===ARENAS[0]?.78:.30;
  this.polar.forEach(p=>p.visible=aDraw===ARENAS[0]);
  this.sketch.visible=aDraw===ARENAS[0];
  this.circle.material.opacity=aDraw===ARENAS[0]?.61:.44;
  this.show('decor',0,.22,4.75,4.75,{alpha:.95,layer:2});
  const k=this.kick>0&&!reduce?Math.sin(this.kick/.15*Math.PI)*.07:0;
  this.show('tower',0,-.17,5.40+k,5.40-k*.4,{layer:6});
  if(s.phase==='wave'){
   const a=this.angle;this.show('bird',Math.cos(a)*1.54,Math.sin(a)*1.54,1.37,1.37,{rot:-a,layer:7,alpha:s.t<.15?.3:.9});
  }
  if(this.lastRange!==stats.range){
    updateLine(this.circle,el(0,0,stats.range,stats.range,92));this.lastRange=stats.range;
  }
  const life=s.t;let counts={};
  for(let i=0;i<s.blots.length;i++){
    const b=s.blots[i];
    this.show('blot',b.x,b.z,b.r*2.45,b.r*2.45,{i,rot:b.spin,layer:2,alpha:.18+.64*b.t/b.life});
  }
  for(const e of s.enemies){
    const i=counts[e.k]??0;counts[e.k]=i+1;
    const sz=e.boss?3.15:e.k==='roj'?1.02:e.r*4.3+.14;
    let angle=e.k==='sipka'?Math.atan2(-e.z,-e.x):e.k==='spona'?e.angle*.2:0;
    this.show(e.k,e.x,e.z,sz,sz,{i,rot:-angle,layer:4,alpha:e.phaseGhost?.37:e.flash>0&&!reduce?.76:1});
    if(e.sipping){const j=counts.halo??0;counts.halo=j+1;this.show('halo',e.x,e.z,sz*1.50,sz*1.50,{i:j,layer:3,alpha:.79});}
    if(e.shield>0||(e.boss&&!e.started)){const j=counts.shield??0;counts.shield=j+1;this.show('shield',e.x,e.z,sz*1.12,sz*1.12,{i:j,layer:3,alpha:.60});}
  }
  for(let i=0;i<s.bullets.length;i++){
    const q=s.bullets[i],a=Math.atan2(q.dz,q.dx);
    const length=q.kind==='pruraz'?2.20:q.kind==='vidle'?1.36:q.kind==='rozliv'?1.22:1.09;
    this.show('shot_'+q.kind,q.x-q.dx*length*.33,q.z-q.dz*length*.33,length,q.kind==='rozliv'?.68:q.kind==='pruraz'?.38:.30,{i,rot:-a,layer:5});
  }
  for(const p of s.pickups){
    const i=counts[p.k]??0;counts[p.k]=i+1;
    const scale=reduce?1:1+Math.sin(life*3)*.10;
    this.show(p.k,p.x,p.z,1.58*scale,1.58*scale,{i,layer:8,alpha:p.life<1.6?.7:1});
  }
  for(const f of this.fx)f.t-=dt;
  this.fx=this.fx.filter(f=>f.t>0);
  for(const f of this.fx){
    const idx=counts[f.shape]??0;counts[f.shape]=idx+1;const t=f.t/f.life;const o=reduce?1:1.1-(f.shape==='halo'?.55:.38)*t;
    this.show(f.shape,f.x,f.z,f.w*o,f.w*o,{i:idx,rot:f.rot,layer:8,alpha:Math.min(.88,t*1.15)});
  }
  const boss=s.enemies.find(e=>e.boss);
  this.castRing.visible=!!(boss?.cast>0&&boss.k==='razitko');
  this.castAim.visible=!!(boss?.cast>0&&boss.k==='guma');
  if(this.castRing.visible){
   let part=1-boss.cast/boss.castMax;
   const r=1.42+part*1.18;
   updateLine(this.castRing,el(boss.x,boss.z,r,r,88,-Math.PI/2,-Math.PI/2+TAU*Math.max(.09,part)));
   this.castRing.material.opacity=.67+.31*part;
  }
  this.sector.visible=this.castAim.visible;
  if(this.castAim.visible){
   const r=11.85,part=1-boss.cast/boss.castMax,incl=boss.castAngle;
   updateLine(this.castAim,[[0,0],...el(0,0,r,r,41,incl-1.10,incl+1.10),[0,0]]);
   this.castAim.material.opacity=.72+.27*part;this.sector.material.opacity=.12+.21*part;
   const v=this.sector.geometry.attributes.position;
   for(let i=0;i<40;i++){const a=incl-1.10+2.2*i/40,b=incl-1.10+2.2*(i+1)/40;
     v.setXYZ(i*3,0,0,0);v.setXYZ(i*3+1,r*Math.cos(a),-r*Math.sin(a),0);v.setXYZ(i*3+2,r*Math.cos(b),-r*Math.sin(b),0);
   }
   v.needsUpdate=true;
  }
  if(this.wipe?.life>0&&!this.castAim.visible){ this.wipe.life-=dt;const incl=this.wipe.a;
    this.castAim.visible=true;this.castAim.material.opacity=Math.max(0,this.wipe.life);
    updateLine(this.castAim,[[0,0],...el(0,0,11.85,11.85,41,incl-1.10,incl+1.10),[0,0]]);
  }
  this.winRing.visible=s.phase==='won';
  if(this.winRing.visible){
    updateLine(this.winRing,el(0,0,3.35,3.32,80)); this.winRing.material.opacity=.74;
  }
  this.renderer.render(this.scene,this.camera);
 }
}
/* Graceful graphics-only fallback; never a separate gameplay path. */
export class CanvasSketch{
 constructor(container){this.container=container;this.canvas=document.createElement('canvas');this.canvas.setAttribute('aria-hidden','true');this.canvas.className='scene-canvas';container.prepend(this.canvas);this.ctx=this.canvas.getContext('2d');this.sprites=makeSprites();this.angle=0;}
 worldPoint(clientX,clientY){const b=this.container.getBoundingClientRect();return [(clientX-b.left)/b.width*WIDTH-HALF,(clientY-b.top)/b.height*WIDTH-HALF];}
 events(events){ for(const e of events)if(e.kind==='fire')this.angle=e.detail.angle; }
 draw(s,stats){
   const w=Math.min(1080,this.container.clientWidth*1.5)|0;if(w&&this.canvas.width!==w)this.canvas.width=this.canvas.height=w;
   const c=this.ctx, K=w/WIDTH;c.setTransform(K,0,0,K,w*.5,w*.5);c.clearRect(-HALF,-HALF,WIDTH,WIDTH);
   const img=(k,x,z,n,a=0,width=n,opacity=1)=>{c.save();c.translate(x,z);c.rotate(a);c.globalAlpha=opacity;c.drawImage(this.sprites[k].image,-n/2,-width/2,n,width);c.restore();};
   const circle=(x,z,r,co=FAINT,end=TAU)=>{c.beginPath();c.arc(x,z,r,0,end);c.strokeStyle=co;c.lineWidth=.037;c.stroke();};
   const aDraw=drawnArena(s);
   circle(0,0,stats.range,SEA);circle(0,0,12.25,INK);
   for(const g of aDraw.gates){
    const points=gatePath(g),b=band(points,aDraw===ARENAS[2]?1.7:1.55);
    c.beginPath();c.moveTo(...b.polygon[0]);for(const p of b.polygon.slice(1))c.lineTo(...p);c.closePath();
    c.fillStyle=aDraw===ARENAS[2]?'#25646a38':'#cf3e2734';c.fill();
    c.strokeStyle=aDraw===ARENAS[2]?SEA:RUST;c.lineWidth=.043;c.stroke();
    c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);
    c.lineWidth=.05;c.setLineDash([.18,.68]);c.stroke();c.setLineDash([]);
   }
   for(const b of s.blots)img('blot',b.x,b.z,b.r*2.45,b.spin,b.r*2.45,.18+.64*b.t/b.life);
   for(const e of s.enemies){
    const n=e.boss?3.15:e.r*4.3+.14;img(e.k,e.x,e.z,n,e.k==='sipka'?Math.atan2(-e.z,-e.x):0,n,e.phaseGhost?.37:1);
    if(e.k==='razitko'&&e.cast>0)circle(e.x,e.z,2,RUST,(1-e.cast/e.castMax)*TAU);
    if(e.k==='guma'&&e.cast>0){
     c.beginPath();c.moveTo(0,0);c.arc(0,0,11.85,e.castAngle-1.10,e.castAngle+1.10);c.lineTo(0,0);c.fillStyle='#cf3e2734';c.fill();c.strokeStyle=RUST;c.lineWidth=.073;c.stroke();
    }
   }
   for(const b of s.bullets)img('shot_'+b.kind,b.x,b.z,b.kind==='pruraz'?2.2:1.22,Math.atan2(b.dz,b.dx),b.kind==='rozliv'?.62:.35);
   img('decor',0,.22,4.75);img('tower',0,-.17,5.4);if(s.phase==='wave')img('bird',Math.cos(this.angle)*1.54,Math.sin(this.angle)*1.54,1.37,this.angle);
   for(const k of s.pickups)img(k.k,k.x,k.z,1.58);
 }
}
