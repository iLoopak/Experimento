import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { R } from './score.js';

export const ink = '#142739', brass = '#ffc66f', gold = '#c98235', ivory = '#fff2cb';
export const lacquer = new T.MeshStandardMaterial({vertexColors:true, roughness:.74, metalness:.02});
export const bright = new T.MeshBasicMaterial({vertexColors:true});
export const windowGlass = new T.MeshBasicMaterial({vertexColors:true});
const cache = new Map(), tintCache = new Map();
const box = new T.BoxGeometry(1,1,1);
const ball = new T.SphereGeometry(1,10,7);
const stone = new T.DodecahedronGeometry(1,0);
const up = new T.Vector3(0,1,0);
const pt = new T.Vector3(), norm = new T.Vector3(), lens = new T.Vector3();
const mat = new T.Matrix4(), normal = new T.Matrix3(), rot = new T.Quaternion(), euler = new T.Euler();
const color = value => {
  if (!tintCache.has(value)) tintCache.set(value,new T.Color(value));
  return tintCache.get(value);
};
function memo(id, fn) {
  if (!cache.has(id)) cache.set(id,fn());
  return cache.get(id);
}

export const group = (parent, x=0,y=0,z=0) => {
  const g = new T.Group();
  g.position.set(x,y,z);
  if (parent) parent.add(g);
  return g;
};

export function mount(parent, s, y=0, z=0) {
  const a = s/R;
  const g = group(parent, (R+y)*Math.sin(a), (R+y)*Math.cos(a), z);
  g.rotation.z = -a;
  return g;
}

// One indexed mesh per finish per moving component, not a draw call per toy part.
export class Kit {
  constructor() {
    this.batches = new Map();
    this.base = new T.Matrix4();
  }
  build(parent, shadows=true) {
    for (const [material,b] of this.batches) {
      const geom = new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));
      geom.setAttribute('normal',new T.Float32BufferAttribute(b.normal,3));
      geom.setAttribute('color',new T.Float32BufferAttribute(b.col,3));
      geom.setIndex(b.idx);
      const m = new T.Mesh(geom,material);
      m.castShadow = m.receiveShadow = shadows && material===lacquer;
      parent.add(m);
    }
    this.batches.clear();
    return parent;
  }
  local(s,y,z,fn) {
    const old = this.base;
    this.base = old.clone().multiply(new T.Matrix4().makeRotationZ(-s/R)).multiply(new T.Matrix4().makeTranslation(0,R+y,z));
    fn();
    this.base = old;
  }
  place(x,y,z,angle,fn) {
    const old = this.base;
    this.base = old.clone().multiply(new T.Matrix4().makeTranslation(x,y,z)).multiply(new T.Matrix4().makeRotationZ(angle));
    fn();
    this.base = old;
  }
  shape(geo, c, x,y,z, sx=1,sy=1,sz=1, rotation=0, material=lacquer) {
    if (!this.batches.has(material)) this.batches.set(material,{pos:[],normal:[],col:[],idx:[]});
    const b = this.batches.get(material);
    const q = rotation?.isQuaternion ? rotation :
      rot.setFromEuler(Array.isArray(rotation) ? euler.set(...rotation) : euler.set(0,0,rotation));
    mat.compose(pt.set(x,y,z),q,lens.set(sx,sy,sz)).premultiply(this.base);
    normal.getNormalMatrix(mat);
    const {position:p,normal:n} = geo.attributes;
    const start = b.pos.length/3, tint = color(c);
    for(let i=0;i<p.count;i++) {
      pt.fromBufferAttribute(p,i).applyMatrix4(mat);
      norm.fromBufferAttribute(n,i).applyNormalMatrix(normal);
      b.pos.push(pt.x,pt.y,pt.z);
      b.normal.push(norm.x,norm.y,norm.z);
      b.col.push(tint.r,tint.g,tint.b);
    }
    const idx=geo.index;
    for(let i=0;i<(idx?.count??p.count);i++) b.idx.push(start+(idx ? idx.getX(i) : i));
  }
  box(c,x,y,z,w,h,d,r=0,m) { this.shape(box,c,x,y,z,w,h,d,r,m); }
  soft(c,x,y,z,w,h,d,bevel=.04,r=0,m) {
    this.shape(memo([w,h,d,bevel].join(':'),()=>new RoundedBoxGeometry(w,h,d,1,bevel)),c,x,y,z,1,1,1,r,m);
  }
  ball(c,x,y,z,w,h=w,d=w,r=0,m) { this.shape(ball,c,x,y,z,w,h,d,r,m); }
  rock(c,x,y,z,w,h=w,d=w,r=0,m) { this.shape(stone,c,x,y,z,w,h,d,r,m); }
  cyl(c,x,y,z,r,h,angle=0,sides=16,taper=1,m) {
    const g=memo('cy'+sides+':'+taper,()=>new T.CylinderGeometry(taper,1,1,sides));
    this.shape(g,c,x,y,z,r,h,r,angle,m);
  }
  disk(c,x,y,z,r,depth=.04,sides=24,m) {
    this.cyl(c,x,y,z,r,depth,[Math.PI/2,0,0],sides,1,m);
  }
  hoop(c,x,y,z,r,tube,segments=32,rotation=0,m) {
    const geo=memo('hoop'+[r,tube,segments].join(':'),()=>new T.TorusGeometry(r,tube,6,segments));
    this.shape(geo,c,x,y,z,1,1,1,rotation,m);
  }
  rod(c,a,b,width,n=8,m) {
    const v=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    const length=v.length();
    const q=new T.Quaternion().setFromUnitVectors(up,v.normalize());
    this.cyl(c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,width,length,q,n,1,m);
  }
  star(c,x,y,z,r,m=bright) {
    this.rock(c,x,y,z,r*.21,r,.035,0,m);
    this.rock(c,x,y,z,r*.76,r*.19,.035,0,m);
  }
}

export function print(parent, text,x,y,z,w,h, fill, font='bold 80px Georgia') {
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.font=font;
  ctx.fillStyle=fill;
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillText(text,256,69,506);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({
    map:texture,transparent:true,depthWrite:false,alphaTest:.02
  }));
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}
