import * as THREE from 'three';
import {rng,FOES,DROPS} from './sim.mjs';

export const INK='#142936', RED='#cf3e27', CREAM='#faeac3', SEA='#25646a', DULL='#3c5556';
const TAU=Math.PI*2;
const el=(x,y,rx,ry,n=25,a=0,b=TAU)=>Array.from({length:n+1},(_,i)=>{const t=a+(b-a)*i/n;return [x+Math.cos(t)*rx,y+Math.sin(t)*ry];});
function pth(c,p,offsetX=0,offsetY=0,close=true){
 c.beginPath();c.moveTo(p[0][0]+offsetX,p[0][1]+offsetY);
 for(let i=1;i<p.length;i++)c.lineTo(p[i][0]+offsetX,p[i][1]+offsetY);
 if(close)c.closePath();
}
function poly(c,p,fill,stroke=null,width=1,dx=0,dy=0){
 pth(c,p,dx,dy);c.lineJoin='round';c.lineCap='round';
 if(fill){c.fillStyle=fill;c.fill();}
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
}
function line(c,p,ink=CREAM,w=2){
 pth(c,p,0,0,false);c.strokeStyle=ink;c.lineJoin='round';c.lineCap='round';c.lineWidth=w;c.stroke();
}
function dot(c,x,y,r,color){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();}
function screen(c,p,ink,step=5,sz=1,alpha=.72){
 c.save();pth(c,p);c.clip();c.globalAlpha=alpha;
 for(let y=1;y<220;y+=step)for(let x=1+(y%2?step*.45:0);x<230;x+=step)dot(c,x,y,sz,ink);
 c.restore();
}
function fibres(c,p,seed=1,qty=48){
 const g=rng(seed);
 c.save();pth(c,p);c.clip();
 for(let i=0;i<qty;i++){
   const x=g()*210,y=g()*210,w=.5+g()*4,h=.3+g()*1.4;
   c.fillStyle=i%4===0?'#1429366b':'#f9e9bf78';c.fillRect(x,y,w,h);
 }
 c.restore();
}
function inkPlate(c,p,{paper=CREAM,accent=RED,stroke=INK,weight=4,dx=4,dy=-3,grain=32,seed=1,screenInk=null}={}){
 if(accent)poly(c,p,accent,null,0,dx,dy);
 poly(c,p,paper,stroke,weight);
 if(screenInk)screen(c,p,screenInk,4.2,.72,.7);
 if(grain)fibres(c,p,seed,grain);
}
function texture(name,w,h,paint){
 const e=document.createElement('canvas');e.width=w;e.height=h;
 paint(e.getContext('2d'));
 const t=new THREE.CanvasTexture(e);t.colorSpace=THREE.SRGBColorSpace;t.name=name;return t;
}
export function makeSprites(){
 const d={};
 d.tower=texture('Věž • dvojí tisk',192,192,c=>{
  const ground=[[18,139],[56,154],[135,150],[175,133],[187,158],[176,174],[140,184],[42,180],[10,161]];
  const base=[[32,127],[51,114],[139,116],[155,126],[163,148],[143,168],[52,168],[29,149]];
  const core=[[54,95],[71,82],[131,82],[141,96],[136,129],[117,139],[75,143],[54,126]];
  const cren=[[37,80],[37,53],[51,49],[57,63],[70,60],[70,46],[86,42],[89,54],[104,54],[108,43],[124,45],[126,60],[142,62],[146,48],[158,53],[158,79],[148,91],[56,93]];
  const top=[[65,48],[74,28],[129,24],[140,41],[126,55],[79,57]];
  poly(c,ground,'#223b3b66');screen(c,ground,INK,4,1.05,.78);
  const x=base.map(([a,b])=>[a+8,b+5]);inkPlate(c,x,{paper:RED,accent:null,weight:4,grain:35});
  inkPlate(c,base,{paper:INK,accent:RED,dx:-5,dy:2,weight:4,grain:110,seed:49});
  line(c,[[36,140],[57,153],[139,153],[157,140]],CREAM,4);
  line(c,[[53,160],[136,160]],'#c25035',4);
  inkPlate(c,core,{paper:CREAM,accent:RED,weight:6,grain:110,seed:61});
  poly(c,[[110,88],[137,92],[137,127],[119,142],[111,135]],INK);
  screen(c,[[114,94],[136,97],[134,125],[119,137]],CREAM,4,1.0,.62);
  poly(c,[[84,135],[84,112],[91,104],[103,102],[112,110],[112,136]],INK);
  poly(c,[[91,133],[92,115],[100,109],[104,116],[104,133]],RED);
  line(c,[[61,117],[76,123]],INK,3);line(c,[[63,110],[74,115]],INK,2);
  inkPlate(c,cren,{paper:CREAM,accent:RED,dx:1,dy:6,weight:5.5,grain:125,seed:62});
  poly(c,[[41,70],[54,74],[150,70],[158,61],[156,79],[149,88],[56,90],[40,79]],INK);
  line(c,[[47,79],[57,84],[145,80]],CREAM,3);
  inkPlate(c,top,{paper:RED,accent:null,weight:5,grain:92,seed:66});
  line(c,[[77,34],[125,30]],CREAM,4);
  poly(c,[[54,31],[38,27],[24,40],[42,47],[61,40]],INK);line(c,[[28,39],[41,42],[54,38]],CREAM,2.4);
  poly(c,[[126,22],[143,12],[166,16],[161,38],[146,44],[136,34]],INK);
  poly(c,[[143,24],[151,16],[161,19],[153,32],[146,34]],RED);
  poly(c,[[80,21],[85,10],[80,4],[73,6],[74,15]],INK);
  line(c,[[34,51],[26,54],[20,52]],RED,4);
  line(c,[[154,102],[166,107],[174,103]],RED,4);
  for(const [x,y] of [[56,62],[82,56],[113,59],[147,66]]){dot(c,x,y,3.8,INK);dot(c,x+.5,y-.5,1.2,CREAM);}
 });
 d.bird=texture('Hrot',96,96,c=>{
  const p=[[8,34],[44,23],[79,28],[92,45],[76,58],[38,60],[9,53]];
  inkPlate(c,p,{paper:INK,accent:RED,weight:3,dx:1,dy:3,grain:32});
  poly(c,[[72,29],[92,45],[74,57],[63,48]],RED,INK,2);
  line(c,[[17,46],[56,40],[75,43]],CREAM,3);
 });
 d.decor=texture('Přetisk obraného pole',144,144,c=>{
  const p=el(70,73,55,49,60);
  poly(c,p,'#af5a3d45',RED,2,2,4);screen(c,p,INK,4.8,1,.50);
  poly(c,el(70,73,48,42,64),CREAM,INK,2.7);
  for(let i=0;i<12;i++){
   const a=i/12*TAU;
   line(c,[[70+Math.cos(a)*49,73+Math.sin(a)*44],[70+Math.cos(a)*55,73+Math.sin(a)*50]],i%3===0?RED:INK,i%3===0?2.3:1.6);
  }
  poly(c,el(70,73,33,30,45),null,RED,1.7);
 });
 for(const k of Object.keys(FOES)){
   d[k]=texture(k,128,128,c=>{
    const f=(pts,cfg={})=>inkPlate(c,pts,{weight:6,seed:38+k.charCodeAt(0),grain:90,...cfg});
    if(k==='tecka'){
     f([[18,53],[32,30],[54,15],[77,21],[100,41],[112,67],[99,90],[76,106],[47,108],[20,86]],{paper:INK,dx:-4,dy:5});
     poly(c,[[32,62],[48,44],[67,40],[84,48],[96,67],[74,81],[52,83]],CREAM);
     dot(c,64,62,11,RED);dot(c,66,61,6,INK);
     line(c,[[33,91],[42,96],[56,99]],CREAM,3.2);
    }
    if(k==='sipka'){
     f([[10,24],[51,37],[61,19],[117,60],[64,104],[53,87],[10,102],[33,64]],{paper:RED,accent:INK,dx:5,dy:2,weight:5});
     poly(c,[[31,45],[70,57],[68,47],[102,61],[69,82],[71,71],[28,83],[40,64]],CREAM);
     line(c,[[36,64],[81,62]],INK,4);
    }
    if(k==='roj')for(const [x,y,r] of [[45,40,19],[83,60,22],[45,89,16]]){
     const p=el(x,y,r,r*.79,9);
     f(p,{paper:INK,weight:3.3,dx:2,dy:3,grain:42});
     line(c,[[x-r*.48,y+1],[x-2,y-r*.27],[x+r*.33,y+1]],CREAM,4);
    }
    if(k==='spona'){
      const armor=[[18,51],[41,22],[90,21],[111,48],[107,85],[83,108],[42,107],[18,82]];
      f(armor,{paper:INK,accent:RED,dx:4,dy:3});
      poly(c,[[33,56],[45,38],[83,36],[96,52],[93,83],[76,94],[47,94],[34,77]],CREAM,RED,4.3);
      poly(c,[[43,56],[51,50],[78,49],[86,58],[82,80],[49,80]],INK);
      for(const [x,y] of [[29,51],[27,71],[98,49],[99,73],[51,99],[76,98]])dot(c,x,y,3,CREAM);
    }
    if(k==='skrt'){
      f([[64,12],[89,34],[111,41],[112,82],[92,97],[65,114],[41,101],[17,82],[18,44],[40,34]],{paper:SEA,dx:-4,dy:4,weight:6});
      poly(c,[[53,35],[74,36],[75,52],[93,53],[92,72],[75,73],[74,92],[54,92],[54,73],[35,72],[35,54],[53,53]],CREAM);
      dot(c,64,63,7,INK);
    }
    if(k==='delivec'){
      f([[37,17],[61,22],[71,17],[104,37],[112,67],[96,94],[66,108],[47,101],[29,108],[15,78],[19,48]],{paper:RED,accent:SEA,dx:5,dy:3});
      line(c,[[71,25],[57,49],[70,64],[55,79],[57,99]],CREAM,7);
      line(c,[[43,39],[35,54],[41,69]],INK,5);line(c,[[89,40],[97,55],[90,71]],INK,5);
    }
    if(k==='savac'){
      f([[59,12],[74,28],[106,47],[114,73],[101,99],[69,110],[36,106],[14,79],[19,62],[36,53],[50,41]],{paper:SEA,accent:RED,dx:-5,dy:4});
      poly(c,[[36,71],[52,55],[78,57],[99,70],[87,92],[56,97],[37,87]],INK);
      screen(c,[[43,70],[56,62],[81,63],[92,72],[80,85],[60,91],[44,82]],CREAM,5,1.4);
      line(c,[[55,47],[65,34],[76,44]],CREAM,4.7);
    }
    if(k==='prelud'){
      f([[16,62],[31,34],[63,17],[94,32],[113,61],[98,88],[64,106],[35,87]],{paper:CREAM,accent:SEA,dx:5,dy:4});
      poly(c,[[21,61],[36,42],[63,25],[42,60],[64,100],[36,81]],SEA);
      for(const [x,y] of [[42,56],[63,54],[84,53],[52,69],[72,69],[64,84]])dot(c,x,y,4.4,INK);
      line(c,[[78,38],[91,47],[102,61]],RED,4);
    }
    if(k==='razitko'){
      const base=[[13,74],[34,60],[93,61],[115,73],[116,94],[101,110],[32,114],[12,102]];
      const handle=[[44,66],[48,52],[33,40],[35,23],[47,12],[82,10],[96,21],[95,42],[81,55],[87,71]];
      f(base,{paper:INK,dx:4,dy:3});f(handle,{paper:RED,accent:CREAM,dx:-3,dy:2});
      line(c,[[49,26],[63,18],[79,18]],CREAM,4.2);
      poly(c,[[19,87],[42,91],[111,83],[108,98],[94,106],[34,108],[18,100]],CREAM);
      line(c,[[29,98],[101,94]],RED,4.3);
    }
    if(k==='guma'){
      const g=[[11,59],[51,18],[113,32],[119,75],[77,113],[16,97]];
      f(g,{paper:CREAM,dx:4,dy:5,weight:7});
      poly(c,[[16,59],[56,29],[100,37],[72,70]],RED);
      poly(c,[[71,69],[111,34],[115,73],[77,107]],INK);
      screen(c,[[76,72],[110,42],[111,71],[80,99]],CREAM,4.5,1.2,.85);
      line(c,[[49,47],[66,39],[88,43]],CREAM,3);
      line(c,[[21,73],[61,84]],INK,4);
    }
   });
 }
 d.blot=texture('Mokrá stopa',128,128,c=>{
   const r=rng(588),pts=(scale)=>Array.from({length:42},(_,i)=>{
    const a=TAU*i/42,q=scale*(1+.13*Math.cos(a*7)+.12*Math.sin(a*5)+(r()-.5)*.19);
    return [64+Math.cos(a)*q,64+Math.sin(a)*q*.83];
   });
   const p=pts(43);
   poly(c,p,'#ce462ca1',null,0,4,3);
   poly(c,p,'#216768dc',INK,2.1);
   const inner=pts(33);
   screen(c,p,CREAM,4.7,1.10,.65);poly(c,inner,'#20484d80');
   for(let i=0;i<15;i++){const a=r()*TAU,q=39+r()*16;dot(c,64+Math.cos(a)*q,64+Math.sin(a)*q,r()*2.5+.7,i%3?SEA:RED);}
 });
 for(const [k,type] of Object.entries(DROPS))d[k]=texture(k,96,96,c=>{
   const p=[[48,8],[77,19],[88,48],[76,79],[48,88],[19,78],[8,48],[19,20]];
   inkPlate(c,p,{paper:RED,accent:INK,dx:3,dy:4,weight:3.6,grain:52});
   poly(c,el(48,48,27,27,23),CREAM,INK,3);
   c.fillStyle=INK;c.font='900 33px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(type.letter,48,49);
 });
 d.shot_hrot=texture('Kreslená střela',128,36,c=>{
   poly(c,[[7,17],[55,10],[120,11],[126,21],[52,23]],INK);
   line(c,[[57,15],[118,16]],CREAM,2.4);dot(c,116,17,5,RED);
 });
 d.shot_vidle=texture('Rozvětvená stopa',128,36,c=>{
   poly(c,[[0,18],[25,10],[83,9],[123,14],[127,22],[80,24]],INK);
   line(c,[[22,26],[61,24],[100,24]],RED,2.6);
   poly(c,[[98,14],[123,16],[126,22],[108,24]],RED);
 });
 d.shot_pruraz=texture('Průrazný řez',192,42,c=>{
   poly(c,[[0,22],[52,11],[132,11],[184,9],[191,17],[180,27],[80,29]],INK);
   poly(c,[[36,23],[96,18],[188,12],[190,18],[145,24],[69,29]],RED);
   line(c,[[53,20],[172,16]],CREAM,2.9);
   line(c,[[38,32],[91,31],[152,29]],INK,2.8);
 });
 d.shot_rozliv=texture('Kapka v letu',128,62,c=>{
   poly(c,[[3,35],[37,25],[69,20],[91,9],[113,14],[124,28],[121,43],[102,55],[85,49],[61,42]],INK);
   poly(c,[[23,34],[72,23],[102,14],[119,27],[116,37],[103,50],[87,43],[60,39]],SEA);
   dot(c,103,30,8,CREAM);dot(c,109,33,4,RED);dot(c,9,47,3,RED);
 });
 d.hit=texture('Rozstřik',128,128,c=>{
   const r=rng(4);
   for(let i=0;i<9;i++){
     const a=i/9*TAU+(r()-.5)*.4, q=18+r()*26;const x=64+Math.cos(a)*q,y=64+Math.sin(a)*q;
     poly(c,[[64+Math.cos(a)*4,64+Math.sin(a)*4],[x+Math.sin(a)*4,y-Math.cos(a)*4],[x,y],[x-Math.sin(a)*7,y+Math.cos(a)*7]],i%2?RED:INK);
     if(i%3===0)dot(c,64+Math.cos(a)*(q+9),64+Math.sin(a)*(q+9),3.7,RED);
   }
   dot(c,64,64,13,CREAM);dot(c,64,63,7,INK);
 });
 d.halo=texture('Tlaková vlna • přetisk',144,144,c=>{
   const r=rng(819);
   const p=el(71,73,56,55,54),p2=el(71,73,48,47,50);
   poly(c,p,'#bc3d2623',RED,3.5,3,-2);
   poly(c,p2,'#d7472813',INK,2.5);
   for(let i=0;i<28;i++){
    const a=i/28*TAU, q=50+r()*13;
    dot(c,71+Math.cos(a)*q,73+Math.sin(a)*q,i%3===0?2.7:1.2,i%5===0?RED:INK);
   }
   screen(c,el(71,73,41,40,56),SEA,5.6,.93,.49);
 });
 d.shield=texture('Kryt',100,100,c=>{
    poly(c,el(50,49,40,39,12),null,SEA,3.7);
    for(let i=0;i<6;i++){const a=i/6*TAU;dot(c,50+Math.cos(a)*43,49+Math.sin(a)*43,3.1,SEA);}
 });
 return d;
}
