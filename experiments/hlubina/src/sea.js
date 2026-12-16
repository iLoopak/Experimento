export const TAU = Math.PI * 2;
export const clamp = (x, a=0, b=1) => Math.min(b, Math.max(a, x));
export const mix = (x,y,t) => x + (y-x)*t;
export const smooth = t => (t=clamp(t), t*t*(3-2*t));
export function random(seed=200) {
  return () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
}
export function canvas(w, h) {
  const c=document.createElement('canvas');
  c.width=w;c.height=h;return c;
}
export function bloom(ctx,x,y,r,tint,alpha=1) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,tint+'ff');g.addColorStop(.23,tint+'75');
  g.addColorStop(.62,tint+'20');g.addColorStop(1,tint+'00');
  ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.globalAlpha=1;
}
export function disc(c,x,y,r,color) {
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
export function sizeCanvas(canvas,w,h,dpr) {
  canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
  const c=canvas.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0);
  return c;
}
export function grain(el) {
  const g=canvas(180,180), ctx=g.getContext('2d'), pix=ctx.createImageData(180,180);
  const rng=random(12);
  for(let i=0;i<pix.data.length;i+=4){
    const l=255*rng();
    pix.data.set([l,l,l,255],i);
  }
  ctx.putImageData(pix,0,0);
  el.style.backgroundImage='url('+g.toDataURL()+')';
}

function reef(c,w,h,near,roll) {
  for(let edge=0;edge<2;edge++) {
    c.save(); if(edge){c.translate(w,0);c.scale(-1,1)}
    const width=w*(near?.27:.49),height=h*(near?.26:.4);
    const floor=t=>h-height*((1-t)**3*.88 + .08+Math.sin(25*t+edge*1.6)*.035+Math.cos(15*t+edge)*.044);
    const color=near?'#020d1e':'#06213a';
    c.beginPath();c.moveTo(0,h);for(let i=0;i<=65;i++){
      const t=i/65; c.lineTo(width*t,floor(t)+roll()*8-4);
    }
    c.lineTo(width,h);c.fillStyle=color;c.fill();
    for(let i=0;i<(near?64:105);i++){
      const t=roll()**1.45, x=width*t,y=floor(t)+5;
      const len=(1.03-t)*height*(.18+roll()**2*.7);
      const arc=(roll()-.32)*len*.6, phase=roll()*5.4;
      const xAt=u=>x+u*arc+Math.sin(u*6+phase)*len*.075;
      c.beginPath();c.moveTo(x,y);
      const r=len*(.014+roll()*.022);
      for(let j=0;j<=16;j++){let u=j/16;c.lineTo(xAt(u)+r*(1-u),y-u*len)}
      for(let j=16;j>=0;j--){let u=j/16;c.lineTo(xAt(u)-r*(1-u),y-u*len)}
      c.fillStyle=near?(i%4?'#020f21':'#061b2b'):(i%4?'#08223a':'#092940');c.fill();
      if(i%4===0)for(let j=2;j<10;j++){
        const a=j*.096, mid=xAt(a),py=y-len*a, s=j%2===0?1:-1,d=.12*len*(1-a*.57);
        c.beginPath();c.moveTo(mid,py);
        c.quadraticCurveTo(mid+s*d*.8,py-d*.4,mid+s*d,py-1.6*d);
        c.quadraticCurveTo(mid,py-d*.75,mid,py);c.fill();
      }
    }
    c.restore();
  }
}
function landscape(w,h,phone){
  const u=canvas(w,h), c=u.getContext('2d'), rng=random(86), cx=w*(phone?.65:.68);
  const sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#0e6982');sky.addColorStop(.31,'#09476c');
  sky.addColorStop(.67,'#09284f');sky.addColorStop(1,'#030d25');c.fillStyle=sky;c.fillRect(0,0,w,h);
  c.save();
  c.globalCompositeOperation='screen';
  c.scale(1,h/w);bloom(c,cx,-.045*w,w*.60,'#2fded6',.72);bloom(c,cx,-w*.057,w*.24,'#95fff4',.83);
  c.restore();
  c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<136;i++){
    const dx=(rng()-.5)*w*1.26, width=(rng()**3)*w*.096+1.4;
    const x=cx+dx,y=(.3+rng()*.75)*h,offset=dx*.65-h*.26;
    const grad=c.createLinearGradient(x,0,x+offset,y);
    grad.addColorStop(0,'#b4fff3');grad.addColorStop(1,'#2ad2ff00');
    c.fillStyle=grad;c.globalAlpha=(.024+rng()**4*.112)*(1-Math.abs(dx/w)*1.24);
    c.beginPath();c.moveTo(x,0);c.lineTo(x+width,0);
    c.lineTo(x+width*2.7+offset,y);c.lineTo(x+offset,y);c.fill();
  }
  c.globalAlpha=1;
  for(let i=0;i<920;i++){
    const x=w*rng(), y=(rng()**2)*h*.124;
    c.globalAlpha=rng()*.33*(1-y/h/.124)**2;
    c.fillStyle='#bcfff6';c.beginPath();c.ellipse(x,y,4+rng()**2*w*.07,rng()**2*5+.6,rng()*.13-.065,0,TAU);c.fill();
  }
  c.restore();
  const edge=c.createRadialGradient(cx,h*.25,0,cx,h*.25,w*.78);
  edge.addColorStop(0,'#00123500');edge.addColorStop(.54,'#02152f45');edge.addColorStop(1,'#02122bbf');
  c.fillStyle=edge;c.fillRect(0,0,w,h);
  // Distant rock pillars and several strata of silhouetted bladderwrack.
  for(let i=0;i<2;i++){
    c.fillStyle=i?'#07223c':'#082e4c'; c.beginPath();c.moveTo(0,h);
    for(let j=0;j<=70;j++) {
      const t=j/70, y=h*(.92-.34*(Math.abs(t-.5)*2)**2+.08*i+Math.sin(t*21)*.03 + rng()*.033);
      c.lineTo(w*t,y);
    }
    c.lineTo(w,h);c.fill();
  }
  reef(c,w,h,false,rng);
  reef(c,w,h,true,rng);
  const bottom=c.createLinearGradient(0,h*.53,0,h);
  bottom.addColorStop(0,'#01081c00');bottom.addColorStop(1,'#01081c99');
  c.fillStyle=bottom;c.fillRect(0,h*.53,w,h*.47);
  return u;
}

export class Sea {
  constructor(target){
    this.target=target;
    const r=random(127);
    this.snow=Array.from({length:400},()=>[r(),r(),r()**3,r()*TAU]);
    this.school=Array.from({length:105},()=>[r(),r(),r(),r()*TAU]);
  }
  resize(w,h,dpr){
    this.w=w;this.h=h;this.c=sizeCanvas(this.target,w,h,dpr);
    this.sky=landscape(w,h,w<=h);
  }
  paint(t,{sub,light,duet}){
    const {w,h,c}=this;
    c.drawImage(this.sky,0,0);
    if(duet>0){
      c.save();c.globalCompositeOperation='screen';bloom(c,w*.59,-h*.11,h*1.05,'#ffc281',duet*.84);c.restore();
    }
    // A soft cone coming from the two porthole lamps.
    const [x,y,size]=sub;
    c.save();c.globalCompositeOperation='screen';
    c.translate(x+size*1.197,y-size*.287);c.rotate(-.24);
    const far=size*10,d=size*2.7;
    const g=c.createLinearGradient(0,0,far,0);
    g.addColorStop(0,'#fff6b0a9');g.addColorStop(.3,'#fff3b53b');g.addColorStop(1,'#fff7b900');
    c.fillStyle=g;
    for(let i=0;i<14;i++){
      const height=d*(.42+.59*(i/13));c.globalAlpha=.057;
      c.beginPath();c.moveTo(0,-size*.09);c.lineTo(far,-height);c.lineTo(far,height);c.lineTo(0,size*.09);c.fill();
    }
    bloom(c,3,0,size*1.25,'#ffeeb6',.69);
    c.restore();
    for(const [u,v,z,phase] of this.snow){
      const px=((u+t*.001*(z+1))%1)*w+Math.sin(phase+t*.31)*7;
      const py=((v-t*.002*(z+1)+100)%1)*h;
      const opacity=clamp((.16+z*.52+Math.sin(t+phase)*.13)*(.72+light*.26));
      c.globalAlpha=opacity; disc(c,px,py,.44+z*1.34,'#abfff9');
    }
    c.globalAlpha=1;
    this.school.forEach(([u,v,z,a],i)=>{
      const far=i%3, dir=far===1?-1:1;
      const cx=[.695,.368,.83][far],cy=[.175,.747,.837][far];
      let f=(u+.025*dir*t+10)%1;
      const px=(cx+(f-.5)*.49)*w,py=(cy+(v-.5)*.155*Math.sin(f*Math.PI)+.035*Math.cos(f*4)+.0045*Math.sin(t*.92+a))*h;
      const len=(.003+.013*z)*Math.min(w,h*1.45);
      c.save();c.translate(px,py);c.scale(dir*len,len);c.rotate(-.12+.31*Math.cos(a+t*.87));
      c.globalAlpha=.6*Math.sin(f*Math.PI);c.fillStyle=far===0?'#05273b':'#02142a';c.beginPath();
      c.moveTo(.54,0);c.quadraticCurveTo(.12,-.29,-.39,-.034);
      c.lineTo(-.62,-.13);c.lineTo(-.62,.12);c.lineTo(-.39,.03);
      c.quadraticCurveTo(.12,.22,.54,0);c.fill();c.restore();
    });
    c.save();c.strokeStyle='#acffff';
    for(let j=0;j<20;j++){
      const p=((t*.215+j*1.873)%1), left=x-size*(1.56+2*p)+Math.sin(j*.83+t)*size*.17;
      c.globalAlpha=.45*(1-p);c.beginPath();c.arc(left,y-size*(p*p*2.3-.16*Math.sin(j)),size*(.018+.056*(j%3)/2),0,TAU);c.stroke();
    }
    c.restore();
  }
}
