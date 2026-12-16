import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {clamp,soft,mix,TAU,rng} from './mechanics.js';
import {Loom} from './loom.js';

const cream=new T.Color('#f6f2e7'), plum=new T.Color('#181629'), coal='#22212c', rust='#ffc173', mint='#9ff8df';

function canvasSize(canvas,w,h,dpr){
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
  return c;
}
function line(c,a,b,x,y,color,width=1,opacity=1){
  c.globalAlpha=opacity;c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke();c.globalAlpha=1;
}
function circle(c,x,y,r,color,w=0,opacity=1,start=0,end=TAU){
  if(r<=0)return;
  c.globalAlpha=opacity;
  c.beginPath();c.arc(x,y,r,start,end);
  if(w>0){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
  else {c.fillStyle=color;c.fill()}
  c.globalAlpha=1;
}
function bloom(c,x,y,r,color,a=1){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color+'c4');g.addColorStop(.24,color+'5e');g.addColorStop(.64,color+'12');g.addColorStop(1,color+'00');
  c.globalAlpha=a;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=1;
}
function label(c,words,x,y,color,size=10,align='center'){
  c.textAlign=align;c.textBaseline='middle';c.font='680 '+size+'px "Bricolage Grotesque Variable",ui-monospace,monospace';
  c.letterSpacing='2px';c.fillStyle=color;c.fillText(words,x,y);
}
function surface(color){
  return new T.MeshStandardMaterial({color,roughness:.7,metalness:.18});
}
function panel(m,w,h,d){
  return new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*.15),m);
}

export class Board{
  constructor(back,web,ink){
    this.back=back;this.web=web;this.ink=ink;
    this.renderer=new T.WebGLRenderer({canvas:web,alpha:true,antialias:true,powerPreference:'low-power'});
    this.renderer.setClearColor(0,0);
    this.scene=new T.Scene();
    this.cam=new T.OrthographicCamera(0,1,1,0,.1,1420);this.cam.position.z=700;
    const k=new T.DirectionalLight(0xffefd7,2.1);k.position.set(-5,7,8);
    const fill=new T.DirectionalLight(0xb7d8ff,1.8);fill.position.set(6,-6,9);
    this.scene.add(k,fill,new T.HemisphereLight(0xcbebf5,0xa54435,1.58));
    this.faces=[this.face(false),this.face(true)];
    this.dots=[this.dot(false),this.dot(true)];
    this.bridge=panel(surface(0xffae70),1,1,1);this.scene.add(this.bridge);
    this.cosmos=null;
    this.particles=[];
    const random=rng(3841);
    this.print=Array.from({length:76},()=>[random(),random(),random()*3.8,random()*TAU]);
  }
  face(warm){
    const surf=surface(warm?0x784c43:0xd9d3be);
    const dark=surface(warm?0x38283b:0x5d6571);
    const light=new T.MeshBasicMaterial({color:warm?0xffbe83:0xaaffed});
    const group=new T.Group();this.scene.add(group);
    const draw=Array.from({length:2},()=>{
      const half=new T.Group();group.add(half);
      const body=panel(surf,1,1,1),rim=panel(dark,1,1,1),edge=new T.Mesh(new T.BoxGeometry(1,1,1),light);
      half.add(rim,body,edge);
      const ruler=new T.InstancedMesh(new T.BoxGeometry(1,1,1),dark,33);
      half.add(ruler);
      return {half,body,rim,edge,ruler};
    });
    return {group,draw};
  }
  dot(warm){
    const pure=new T.MeshBasicMaterial({color:0x24212c});
    const shaded=surface(warm?0xff9670:0x20616f);
    shaded.emissive=new T.Color(warm?0x8c270d:0x031d23);
    shaded.emissiveIntensity=.33;
    const mesh=new T.Mesh(new T.SphereGeometry(1,28,21),pure);
    this.scene.add(mesh);return {mesh,pure,shaded};
  }
  resize(w,h){
    this.w=w;this.h=h;
    const dpr=Math.min(devicePixelRatio||1,1.65,Math.sqrt(2350000/(w*h)));
    this.c=canvasSize(this.back,w,h,dpr);this.i=canvasSize(this.ink,w,h,dpr);
    this.cam.right=w;this.cam.top=h;this.cam.updateProjectionMatrix();
    this.renderer.setPixelRatio(dpr);this.renderer.setSize(w,h,false);
    this.cosmos?.resize(w,h);
    this.left=(w-Math.min(w*.81,1030))/2;this.span=w-this.left*2;
    this.r=clamp(Math.min(w,h)*.0142,5.1,12.4);
    this.thick=clamp(h*.075,25,55);
    this.color=-1;this.logoOffset=0;
  }
  translate(pos){return this.left+pos*this.span}
  y(pos){return this.h-pos}
  burst(x,y,energy,c,t){
    const s=rng((t*7715)|0);
    for(let i=0;i<Math.round(18+energy*14);i++){
      const a=s()*TAU,r=5+s()*56*energy,span=.28+s()*.45;
      this.particles.push({x,y,vx:Math.cos(a)*r,vy:Math.sin(a)*r-11,span,t0:t,c,rad:.45+1.4*s()});
    }
    if(this.particles.length>240)this.particles.splice(0,this.particles.length-240);
  }
  distant(t,amp,cosmic=false){
    const {w,h,c}=this;
    const rest=cosmic?'#040913':cream.clone().lerp(plum,amp).getStyle();
    c.fillStyle=rest;c.fillRect(0,0,w,h);
    if(amp<.02&&!cosmic)return;
    const m=Math.max(w,h);
    bloom(c,w*.17,h*.21,m*.69,cosmic?'#0c617a':'#5f2d45',cosmic?.52:amp*.62);
    bloom(c,w*.78,h*.74,m*.70,cosmic?'#6f1c49':'#6a3b54',cosmic?.58:amp*.44);
    if(cosmic)bloom(c,w*.52,h*.51,m*.56,'#31144c',.41);
    for(const [x,y,d,p] of this.print){
      if(cosmic) {
        const q=soft((.6+Math.sin(d+p+t*.075)*.4));
        circle(c,w*x,h*y,.37+d*.27,'#c8d6ed',0,q*.61);
      } else {
        circle(c,w*x,h*y,.37+d*.13,'#e1bfba',0,(.1+.08*Math.sin(p+t*.2))*amp);
      }
    }
  }
  rail(index,y,amount,broken,gap){
    const face=this.faces[index],part=face.draw[0],high=face.draw[1];
    face.group.visible=amount>.05;
    face.group.position.set(this.left,this.y(y),index===0?10:4);
    face.group.rotation.set(mix(1.38,.67,amount)*(index===0?1:-1),0,0);
    const thick=this.thick*amount;
    const size=(frag,a,b)=>{
      const span=(b-a)*this.span;
      frag.half.position.set((a+b)*this.span*.5,0,0);
      frag.body.scale.set(span,thick,5);frag.rim.scale.set(span+.8,thick+2.25,8);
      frag.body.position.z=3.0;frag.rim.position.z=-1.85;
      frag.edge.scale.set(span*.99,.88,1);frag.edge.position.set(0,thick*.48,5.57);
      const ruler=new T.Object3D();
      for(let j=0;j<frag.ruler.count;j++){
        ruler.position.set(((j+.4)/frag.ruler.count-.5)*span,thick*(-.346+(j%4===0?.077:0)),5.68);
        ruler.scale.set(.55,thick*(j%4===0?.23:.091),1);ruler.updateMatrix();
        frag.ruler.setMatrixAt(j,ruler.matrix);
      }
      frag.ruler.instanceMatrix.needsUpdate=true;
    };
    high.half.visible=broken;
    const rim=.085;
    size(part,0,broken?gap-rim:1);
    if(broken)size(high,gap+rim,1);
  }
  geometry(m,t,reduced){
    const phase=m.phase,plain=phase==='dot';
    const intro=plain?0:phase==='fold'?soft(m.age/1.52):1;
    const h=this.h,w=this.w,span=this.span,i=this.i,r=this.r;
    const pivot=h*(w<h?.505:.507);
    const sep=clamp(h*.127,45,103),ys=[pivot-sep*intro,pivot+sep*intro];
    const split=phase==='split'||phase==='cross'||phase==='turn';
    const stageSplit=phase==='split'?soft(m.age/1.48):split?1:0;
    this.distant(t,intro);
    i.clearRect(0,0,w,h);
    for(let side=0;side<2;side++){
      const goal=m.goals()[side],x=this.translate(side===0?m.a.x:m.b.x),y=ys[side];
      const isBridge=split&&side!==m.chamber;
      const isGap=split&&side===m.chamber;
      const gap=m.lens();
      this.rail(side,y,intro,isGap&&stageSplit>.36,gap);
      const dot=this.dots[side], radius=r*(1+intro*.39);
      dot.mesh.visible=(side===0||intro>.14)&&!isBridge;
      dot.mesh.material=intro<.29?dot.pure:dot.shaded;
      dot.mesh.position.set(x,this.y(y),27);
      dot.mesh.scale.set(radius,radius,intro>.2?radius*.82:radius*.091);
      if(intro<=.21){
        line(i,this.left, y, w-this.left,y,coal,1.25,1-intro*.8);
        for(const z of [this.left,w-this.left])
          line(i,z,y-5,z,y+5,coal,1.2,.95);
      } else {
        label(i,side===0?'LÍC':'RUB',this.left,y-this.thick*.59-11,side===0?'#bce3db':'#ffcda0',w<=550?9:10.1,'left');
        const live=side===0?!m.held:m.held;
        if(live)bloom(i,x,y,r*3.1,side===0?'#61f1ed':'#ffb084',.24);
        if(!isGap&&!isBridge)
          line(i,this.left,y,w-this.left,y,side===0?'#374d51':'#e5a078',.8,.49);
      }
      if((!split&&goal!=null)&&(side===0||intro>.56)){
        const tx=this.translate(goal),tol=span*.064,active=m.ready()[side],tint=plain?coal:side===0?'#19494e':'#ffe0ab';
        // Elliptical range marks show the same interval used by the game.
        const rad=Math.max(r*1.65,clamp(tol*.39,11,29)),vertical=rad;
        i.save();i.globalAlpha=active?.91:.58;i.strokeStyle=tint;i.lineWidth=active?1.9:1;
        i.beginPath();i.roundRect(tx-tol,y-vertical,tol*2,vertical*2,vertical);i.stroke();i.restore();
        if(active&&!plain)bloom(i,tx,y,tol*1.35,side===0?'#44e8e1':'#ffc173',.36);
        if(m.ring>0&&active){
          circle(i,tx,y,vertical*.67,tint,2,1,-Math.PI*.5,-Math.PI*.5+TAU*m.ring);
        }
      }
      if(side===0){
        for(const [j,p] of m.nails.entries()){
          const sx=this.translate(p.x),on=plain?1:.79;
          circle(i,sx,y+(plain?0:this.thick*.21),r*(plain?.35:.31),plain?'#746252':'#886c3b',0,.82*on);
          line(i,sx,y+5,sx,y+(plain?12:this.thick*.43),plain?'#746252':'#a58856',1,.65*on);
        }
      }
    }
    this.bridge.visible=split;
    if(split){
      const cross=m.crossing(),iy=ys[m.chamber],cy=ys[1-m.chamber];
      const testX=this.translate(cross.gap),bx=this.translate(cross.carrier.x),
        color=cross.aligned?mint:rust;
      // The via from the former latch is also a physical width and a cut
      // in the top mesh. The bridge visibly lines up with that missing piece.
      const off=cross.aligned?testX:bx,lip=mix(bx,off,stageSplit);
      const lerp=cross.aligned?.995:.30;
      const newY=mix(cy,iy,lerp);
      this.bridge.material.color.set(cross.aligned?0x87edce:0xea956b);
      this.bridge.material.emissive.set(cross.aligned?0x236e55:0x66241d);
      this.bridge.scale.set(this.span*.165,Math.abs(newY-cy)+this.thick*.58,4.2);
      this.bridge.position.set(lip,this.y((cy+newY)*.5),12);
      this.bridge.rotation.z=(cross.aligned?0:.128)*(m.chamber===0?-1:1);
      const partY=m.chamber===0?iy-2:iy+2;
      if(cross.aligned) {
        bloom(i,testX,partY,Math.min(w*.255,h*.28),mint,.62);
        line(i,testX-.082*this.span,iy,testX+.082*this.span,iy,'#c9ffee',1.22,.91);
      } else {
        const spanX=this.span*.085;
        for(const q of [-1,1]){
          line(i,testX+q*spanX,iy-13,testX+q*spanX,iy+13,color,1.65,.84);
          line(i,testX+q*spanX,iy-13,testX+q*spanX*.79,iy-13,color,1.65,.84);
        }
        i.setLineDash([2,4]);line(i,testX-spanX*.88,iy,testX+spanX*.88,iy,'#ffc173',1,.36);i.setLineDash([]);
      }
      i.save();
      const direction=Math.sign(iy-cy);
      const n=cross.aligned?17:6;
      for(let j=1;j<n;j++){
        const f=j/n,yy=mix(cy,newY,f),xx=lip+(cross.aligned?0:.118*(j/n-.5)*Math.abs(newY-cy));
        const l=.057*this.span*(.43+.58*Math.sin(f*Math.PI));
        line(i,xx-l,yy,xx+l,yy,cross.aligned?'#143d49':'#733a41',.8,.46);
        if(j%3===0)circle(i,xx+l*.72,yy-direction*.55,1.1,cross.aligned?'#effad7':'#ffc487',0,.76);
      }
      i.restore();
      circle(i,bx,cy,Math.max(3,r*.56),'#220e22',1.35,.8);
      circle(i,bx,cy,Math.max(3,r*.36),color,0,.95);
      if(cross.stalled)circle(i,this.translate(cross.walker.x),iy,r*1.36,rust,1.2,.89);
    }else if(!plain&&phase!=='fold'){
      for(const {a,b} of m.seams){
        const ax=this.translate(a),bx=this.translate(b);
        line(i,ax,ys[0],bx,ys[1],'#ffb977',1.27,.63);
        circle(i,ax,ys[0],2.65,'#fff2c2',0,.91);
        circle(i,bx,ys[1],2.65,'#fff2c2',0,.91);
      }
    }
    this.renderer.render(this.scene,this.cam);
    if(!reduced){
      this.particles=this.particles.filter(p=>t-p.t0<p.span);
      for(const p of this.particles) {
        const a=t-p.t0;
        circle(i,p.x+p.vx*a,p.y+p.vy*a+a*a*22,p.rad,p.c,0,1-a/p.span);
      }
    }
    return ys;
  }
  draw(m,t,reduced){
    const {phase,age}=m;
    const s=reduced?0:t;
    if(phase==='align'||phase==='wake'||phase==='done'){
      if(!this.cosmos){
        this.cosmos=new Loom();this.cosmos.resize(this.w,this.h);
      }
      this.distant(s,1,true);
      this.i.clearRect(0,0,this.w,this.h);
      this.cosmos.draw(this.renderer,m,s,reduced);
      if(phase==='align'&&age<(reduced?.2:.98)){
        const veil=(1-soft(age/(reduced?.2:.98)));
        this.i.fillStyle='rgba(12,13,28,'+veil+')';this.i.fillRect(0,0,this.w,this.h);
      }
    } else {
      this.rows=this.geometry(m,s,reduced);
    }
  }
}
