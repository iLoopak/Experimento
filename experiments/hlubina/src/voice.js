import { clamp, mix, smooth } from './sea.js';

// Pitch rises from 0 to 4. A negative direction sings from the right.
export const calls=[
  {name:'První tón', notes:[1,4,0,2], direction:1},
  {name:'Proud', notes:[3,0,2,4,1], direction:1},
  {name:'Protiproud', notes:[2,4,1,3,0], direction:-1},
  {name:'Odněkud zdálky', notes:[0,3,1,4,2,0], direction:-1},
  {name:'Tvoje píseň', notes:[2,2,2,2,2,2,2], direction:1, free:true}
];

export function staff({notes,direction,free=false},w,h){
  const inset=Math.min(.165*w,Math.max(33,(w-h)*.27));
  const top=.589*h, bottom=Math.min(.808*h,h-(w<=h?116:62));
  const span=Math.max(40,bottom-top);
  const x = t=>mix(inset,w-inset,direction===1?t:1-t);
  const y = pitch=>top+(4-pitch)*span/4;
  const pitch = y=>clamp(4-(y-top)*4/span,0,4);
  const fraction = xPos=>(xPos-x(0))/(x(1)-x(0));
  const radius = clamp(span*.19,12,25)+(w<620?6:0);
  const points=notes.map((n,i)=>[x(i/(notes.length-1)),y(n)]);
  return {x,y,pitch,fraction,span,top,radius,points,direction,free};
}

// A stroke is stored as normalized (time, pitch) pairs. The recorded melody,
// not the reference template, becomes the line on the animal's skin.
export function add(stroke,time,pitch) {
  while(stroke.length>1&&stroke.at(-1)[0]>=time)stroke.pop();
  if(time<=0)stroke[0]=[0,pitch];
  else stroke.push([clamp(time),pitch]);
}

export function sample(stroke,t,curved=false){
  if(t<=0)return stroke[0][1];
  for(let i=1;i<stroke.length;i++) {
    const [a,p]=stroke[i-1],[b,q]=stroke[i];
    if(t>b)continue;
    const k=(t-a)/(b-a);
    return mix(p,q,curved?smooth(k):k);
  }
  return stroke.at(-1)[1];
}
export const scoreLine=notes=>notes.map((note,i)=>[i/(notes.length-1),note]);

// Use the nearest point of each pen segment, not just pointer samples.
// Normalizing by the two radii gives an ellipse: on a small phone a stroke
// must actually cross the light, not just clip a corner of its bounding box.
export function touches(stroke,grid,i) {
  if(!stroke.length)return false;
  const {points,x,y,radius,direction}=grid;
  const [px,py]=points[i];
  const grace=Math.min(radius*1.22,Math.abs(x(1)-x(0))*.29/(points.length-1));
  if(direction*(x(stroke.at(-1)[0])-px)<-grace)return false;
  if(grid.free&&i>0)return true;
  let ax,ay;
  for(const [u,p] of stroke){
    const bx=direction*(x(u)-px)/grace, by=(y(p)-py)/radius;
    if(bx*bx+by*by<=1)return true;
    if(ax!==undefined&&bx>=-1) {
      const dx=bx-ax,dy=by-ay;
      const t=clamp(-(ax*dx+ay*dy)/(dx*dx+dy*dy||1));
      if((ax+t*dx)**2+(ay+t*dy)**2<=1)return true;
    }
    if(bx>1)return false;
    ax=bx;ay=by;
  }
  return false;
}

// Only the lit stars matter. Leave every bend in between to the player.
export function miss(stroke,grid){
  return grid.points.findIndex((_,i)=>!touches(stroke,grid,i));
}

export function record(stroke){
  return Array.from({length:81},(_,i)=>[i/80,sample(stroke,i/80)]);
}
