import { TAU, random, clamp, ease } from './score.js';

const keyframes = [
  [0, '#236b87', '#87c8bf', '#ffe4a8', '#fff6c9'],
  [.205, '#1b87aa', '#87d7cf', '#fff7b2', '#fffbd0'],
  [.411, '#2e88ab', '#c4e7d0', '#ffe391', '#fff8c7'],
  [.566, '#5d689c', '#f59372', '#ffcf77', '#ffdd86'],
  [.678, '#3b356e', '#aa6790', '#ffa463', '#ff9352'],
  [.785, '#101f49', '#354870', '#78a5ba', '#e3f6e1'],
  [1, '#07182d', '#143759', '#4d7f88', '#fff5cb']
].map(([time,...hex])=>[time,...hex.map(h=>h.slice(1).match(/../g).map(c=>parseInt(c,16)))]);

function colors(t) {
  const idx=Math.max(1,keyframes.findIndex(([end])=>end>=t));
  const [a,...left]=keyframes[idx-1], [b,...right]=keyframes[idx];
  const f=ease(a,b,t);
  return left.map((rgb,j)=>'rgb('+rgb.map((v,i)=>Math.round(v+(right[j][i]-v)*f)).join(',')+')');
}

export function paintGrain(node) {
  node.width=node.height=172;
  const c=node.getContext('2d');
  const noise=c.createImageData(172,172);
  const rng=random(115);
  for(let i=0;i<noise.data.length;i+=4) {
    const v=rng()*255;
    noise.data[i]=noise.data[i+1]=noise.data[i+2]=v;
    noise.data[i+3]=255;
  }
  c.putImageData(noise,0,0);
  document.getElementById('grain').style.backgroundImage='url('+node.toDataURL()+')';
}

export class Sky {
  constructor(canvas) {
    this.canvas=canvas;
    this.ctx=canvas.getContext('2d',{alpha:false});
    const rng=random(73);
    this.stars=Array.from({length:440},()=>[rng(),rng(),rng()**3*1.7+.31,rng()*8]);
    this.clouds=Array.from({length:20},(_,i)=>[rng(),.093+rng()*.437,.042+rng()*.073,(i%3)*.035+.06]);
    this.last=-1;
  }
  resize(w,h) {
    const scale=Math.min(1.3,1728/w,1200/h);
    this.canvas.width=w*scale;
    this.canvas.height=h*scale;
    this.last=-1;
  }
  draw(p,time,reveal,whistle,still) {
    const frame = Math.floor(time*24);
    if(frame===this.last && Math.abs(p-this.prev)<.00015 && reveal===this.oldReveal) return;
    this.last=frame;
    this.prev=p;
    this.oldReveal=reveal;
    const c=this.ctx, {width:w,height:h}=this.canvas;
    const scale=Math.min(w*1.12,h);
    const [top,sky,horizon,sun]=colors(p);
    const night=ease(.645,.78,p);
    const band=c.createLinearGradient(0,0,0,h);
    band.addColorStop(0,top);
    band.addColorStop(.42,sky);
    band.addColorStop(.805,horizon);
    band.addColorStop(1,horizon);
    c.fillStyle=band;
    c.fillRect(0,0,w,h);
    const disc=(x,y,r,fill)=>{
      c.fillStyle=fill;
      c.beginPath(); c.arc(x,y,r,0,TAU); c.fill();
    };
    if(night>0) {
      for(const [x,y,r,phase] of this.stars) {
        c.globalAlpha=night*(.66+.292*Math.sin(time*(still?0:1.55)+phase));
        disc(w*x,h*y,r,'#fff8dd');
        if(r>1.63) {
          c.fillRect(x*w-.57,y*h-3*r,1.14,6*r);
          c.fillRect(x*w-2.25*r,y*h-.44,4.5*r,.88);
        }
      }
      c.globalAlpha=1;
    }
    const moon=p>.729;
    const portrait=w/h<.9;
    const x=moon ? w*(.76+(p-.729)*.69) : w*(.919-p*.91);
    const y=h*(moon ? .36-(p-.729)*.898 : .222+(portrait? .158*(1-ease(0,.176,p)):0)+.61*p*p-.163*Math.sin(p*6.28));
    const r=(moon? .043:.071)*scale;
    const glow=c.createRadialGradient(x,y,0,x,y,r*4.68);
    glow.addColorStop(0,'rgba(255,235,154,.65)');
    glow.addColorStop(1,'rgba(255,194,123,0)');
    c.globalAlpha=moon?night*(1-reveal):1-night;
    disc(x,y,r*4.68,glow);
    disc(x,y,r,sun);
    c.globalAlpha*=.25;
    c.strokeStyle=sun; c.lineWidth=1.36;
    for(const size of [1.15,1.239]) {
      c.beginPath(); c.arc(x,y,r*size,0,TAU); c.stroke();
    }
    c.globalAlpha=1;
    for(const [u,v,s,speed] of this.clouds) {
      const px=((u+12-time*speed*.021-p*speed*8)%1.48-.24)*w, py=v*h;
      const sz=s*scale;
      c.globalAlpha=(.293+speed)*(1-.762*night)*(1-reveal);
      c.fillStyle=night>.5?'#b4d7eb':'#fff4d8';
      c.beginPath();
      c.moveTo(px-sz*1.746,py);
      c.quadraticCurveTo(px-sz*1.181,py-sz*.253,px-sz*.74,py-sz*.212);
      c.bezierCurveTo(px-sz*.418,py-sz*.858,px+sz*.306,py-sz*.658,px+sz*.36,py-sz*.338);
      c.quadraticCurveTo(px+sz*.941,py-sz*.391,px+sz*1.158,py-sz*.099);
      c.lineTo(px+sz*1.706,py);
      c.closePath(); c.fill();
      c.fillRect(px+sz*.146,py+.033*sz,sz*.923,sz*.026);
    }
    // Two distant paper ridges travel more slowly than the actual railway.
    for(let i=0;i<3;i++) {
      const snow=ease(.5,.67,p)*(1-ease(.731,.826,p));
      c.globalAlpha= [.225,.39,.59][i]*(1-reveal);
      c.fillStyle=night>.4 ? '#132644' : ['#435873','#3a6671','#36625e'][i];
      c.beginPath(); c.moveTo(0,h);
      for(let k=0;k<=70;k++) {
        const a=p*TAU*(i+1)+k*.145+i*3;
        const height=(.055+snow*.054)*Math.sin(a*1.661)+.035*Math.sin(a*3.431)+.017*Math.sin(a*8.373);
        c.lineTo(k*w/70,h*(.453+i*.063-.116*snow+height));
      }
      c.lineTo(w,h); c.closePath(); c.fill();
    }
    c.lineWidth=1.8;
    c.strokeStyle='#1b384a';
    c.globalAlpha=(1-night)*.705;
    for(let i=0;i<7;i++) {
      const a=i*.68, px=((.207+time*.007+p*.93)%1.2-.098)*w+Math.cos(a)*scale*.052+whistle*a*12;
      const py=(.231+Math.sin(.21*time)*.014)*h+i*.011*scale-whistle*(2+i)*6;
      const f=scale*(.0075+i*.00042);
      c.beginPath(); c.moveTo(px-f,py-f*.493*Math.cos(time*4+a)); c.lineTo(px,py);
      c.lineTo(px+f,py-f*.491*Math.cos(time*4+a)); c.stroke();
    }
    if(p>.578&&p<.8) {
      c.globalAlpha=.77*ease(.578,.662,p)*(1-ease(.751,.8,p));
      for(const [u,v,size] of this.stars) {
        disc((u*w+w-(p*2.7+.013*time)%1*w)%w,((v+time*.117+p*4)%1)*h,size*1.447,'#f8fffc');
      }
    }
    c.globalAlpha=1;
    if(reveal>0) {
      const nightfall=c.createLinearGradient(0,0,0,h);
      nightfall.addColorStop(0,'#000e24'); nightfall.addColorStop(1,'#0c182d');
      c.globalAlpha=.68*reveal;
      c.fillStyle=nightfall;
      c.fillRect(0,0,w,h);
      for(const [x,y,r] of this.stars) if(r>.945) disc(x*w,y*h,r,'#fff3d4');
      c.globalAlpha=1;
    }
  }
}
