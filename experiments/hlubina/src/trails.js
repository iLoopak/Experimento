import {TAU, mix, clamp, smooth, bloom, disc} from './sea.js';
import {sample, touches} from './voice.js';

const sun='#ffd074',ice='#6afcf1',pink='#ff8d8a';
const line=(c,points,tint,thick=1,opacity=1)=>{
  if(points.length<2)return;
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  c.lineWidth=thick;c.strokeStyle=tint;c.globalAlpha=opacity;c.stroke();c.globalAlpha=1;
};
function circle(c,x,y,r,tint,width=1,opacity=1){
  c.strokeStyle=tint;c.lineWidth=width;c.globalAlpha=opacity;
  c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();c.globalAlpha=1;
}
function pulse(c,x,y,r,tint,t){
  for(const p of [t%1,(t+.46)%1])circle(c,x,y,r*(.72+1.4*p),tint,1.5,(1-p)*.71);
}
function ribbon(c,points,color,weight=1){
  c.save();c.lineJoin='round';c.lineCap='round';
  line(c,points,color,18*weight,.065);
  line(c,points,color,8*weight,.25);
  line(c,points,color,3.8*weight,.97);
  line(c,points,'#ffffeb',1.72*weight);
  c.restore();
}
function star(c,x,y,r,color,special,t) {
  bloom(c,x,y,4.2*r,color,.73);
  if(special)pulse(c,x,y,r*1.52,color,t*.81);
  circle(c,x,y,r*1.42,color,special?1.8:1.04,special?.98:.64);
  disc(c,x,y,r,color);disc(c,x,y,.49*r,'#fffffb');
}
function tattoo(stage,i,t,p){
  // The creature takes the actual lines with it as it moves.
  return stage.position(.203+i*.073+t*.065,.296+.133*(p-2));
}
export function archive(c,stage,tracks) {
  for(const [i,track] of tracks.entries()){
    const points=track.map(([t,p])=>tattoo(stage,i,t,p));
    ribbon(c,points,sun,clamp(stage.whale.root.scale.x/125,.29,.88));
    for(let k=0;k<track.length;k+=20)disc(c,...points[k],1.2,'#fff6b8');
  }
}
export function carry(c,stage,index,grid,track,progress,still) {
  const values=track.map(([x,p])=>{
    const f=still?1:smooth((progress-.11*x)/.84);
    const [u,v]=tattoo(stage,index,x,p);
    return [mix(grid.x(x),u,f)+Math.sin(f*Math.PI)*Math.sin(x*5)*17,
      mix(grid.y(p),v,f)-Math.sin(f*Math.PI)*36];
  });
  const a=clamp(1.05-.57*progress,.4,1.06);
  ribbon(c,values,sun,a);
  for(let i=0;i<values.length;i+=8){
    const [x,y]=values[i];
    bloom(c,x,y,29*a,sun,.49);disc(c,x,y,3.1*a,'#fff7cd');
  }
}
// An unmeasured, self-authored call is sung back as the last answer.
export function response(c,stage,track,t) {
  // The new arrival bears the player's freely drawn call, not a preset.
  const path=track.slice(0,Math.ceil(track.length*clamp(t)))
    .map(([u,p])=>stage.position(.19+.305*u,.30+.148*(p-2),stage.mother));
  ribbon(c,path,'#ef903c',clamp(stage.mother.root.scale.x/110,.45,1.13));
}
export function answer(c,track,w,h,t,still){
  const u=clamp(t),from=h*.515,to=h*.394;
  const line=track.map(([x,p])=>[w*(.19+x*.62),mix(from,to,u)-h*.024*(p-2)]);
  const lit=line.slice(0,Math.ceil(line.length*u));
  ribbon(c,lit,'#fff4c0',.79);
  if(lit.length&&!still)bloom(c,...lit.at(-1),42,'#ffe9b8',.8);
}
function freePortal(c,grid,t){
  const x=grid.x(1),y=grid.top,dy=grid.span;
  const tint=c.createLinearGradient(x,y-12,x,y+dy+12);
  for(const [at,color] of [[0,'#52dace00'],[.5,'#8bffef'],[1,'#52dace00']])tint.addColorStop(at,color);
  c.save();c.fillStyle=tint;c.fillRect(x-1.5,y-12,3,dy+24);
  for(let k=0;k<14;k++) {
    const p=(k/14+t*.12)%1,s=Math.sin(p*Math.PI)**.76;
    const px=x+Math.sin(k*17+t)*5,py=y+p*dy;
    bloom(c,px,py,s*17+.01,ice,.48);disc(c,px,py,s*2,ice);
  }
  c.restore();
}
export function signals(c,grid,score,stroke,t,{listening,fraction,missed,key,held}){
  const {points,x,y,free,radius,direction}=grid;
  const r=clamp(radius*.37,5.3,9.3);
  c.save();c.lineCap='round';c.lineJoin='round';
  if(free){
    freePortal(c,grid,t);
    c.setLineDash([1,10]);
    line(c,[points[0],points.at(-1)],ice,2,.29);c.setLineDash([]);
  } else {
    const samples=[];
    for(let i=0;i<=140;i++){
      const v=i/140;
      samples.push([x(v),y(sample(score,v,true))]);
    }
    const last=Math.ceil(fraction*140);
    for(let i=-1;i<=1;i+=2){
      line(c,samples.slice(0,last+1).map(([a,b],k)=>[
        a,b+i*(5+(.7+.3*Math.cos(.09*k+t))*9)*Math.sin(t*2.+k*.156)
      ]),ice,1.2,.17);
    }
    line(c,samples.slice(0,last+1),ice,8,.07);
    line(c,samples.slice(0,last+1),ice,2,.76);
    if(listening)star(c,x(fraction),y(sample(score,fraction,true)),r,ice,true,t);
  }
  // Draw the trial echo over its reference, allowing any bends between notes.
  const path=stroke.map(([u,p])=>[x(u),y(p)]);
  if(path.length>0){
    ribbon(c,path,sun,.78);
    if(held||key)star(c,...path.at(-1),r*.78,sun,false,t);
  }
  for(const [i,[px,py]] of points.entries()){
    if(free&&i>0)continue;
    const u=i/(points.length-1);
    if(u>fraction+.005)continue;
    const wrong=i===missed;
    const gold=!listening&&(i===0||touches(stroke,grid,i));
    const begin=!listening&&i===0&&!held&&!key;
    star(c,px,py,begin?r*1.43:r,wrong?pink:gold?sun:ice,wrong||begin,t);
    if(begin){
      const offset=clamp(Math.abs(px-x(1/(points.length-1)))*.21,17,34);
      const dx=px-direction*(offset+Math.cos(t*2.7)*2);
      line(c,[[dx-direction*5,py-5],[dx,py],[dx-direction*5,py+5]],sun,2);
    }
  }
  if(key){
    const px=points[key.i][0];
    for(let i=0;i<5;i++){
      if(i===key.pitch)continue;
      disc(c,px,y(i),2.6,'#ffecb863');
    }
    const py=y(key.pitch);
    circle(c,px,py,r*1.41,sun,2.4);bloom(c,px,py,25,sun,.62);
    disc(c,px,py,3.7,'#fff8df');
    if(path.length)line(c,[path.at(-1),[px,py]],sun,1.9,.75);
  }
  c.restore();
}
