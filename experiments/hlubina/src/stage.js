import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Leviathan } from './leviathan.js';
import { Sea, TAU, mix, smooth, clamp, random, bloom, disc } from './sea.js';

function submarine(){
  const boat=new T.Group();
  const mat=(color,shine=45,emissive=0)=>new T.MeshPhongMaterial({color,shininess:shine,specular:0x53828d,emissive});
  const yellow=mat(0xff9823,35,0x522304), orange=mat(0xe44718), brass=mat(0xffc15a),
    black=mat(0x0b2433),steel=mat(0x44757b), glass=mat(0x19d6dc,88,0x005466),
    white=new T.MeshBasicMaterial({color:0xffffd4}),red=new T.MeshBasicMaterial({color:0xff502c});
  const part=(geo,m,x,y,z)=> {const a=new T.Mesh(geo,m);a.position.set(x,y,z);boat.add(a);return a};
  const oblong=(m,x,y,z,sx,sy,sz)=>{const a=part(new T.SphereGeometry(1,32,20),m,x,y,z);a.scale.set(sx,sy,sz);return a};
  const box=(m,x,y,z,sx,sy,sz,r=.08)=>part(new RoundedBoxGeometry(sx,sy,sz,3,r),m,x,y,z);
  const ring=(m,x,y,z,r,th)=>part(new T.TorusGeometry(r,th,10,40),m,x,y,z);
  const rod=(m,a,b,r)=>{const va=new T.Vector3(...a),vb=new T.Vector3(...b),d=vb.clone().sub(va);
    const p=part(new T.CylinderGeometry(r,r,d.length(),12),m,...va.clone().lerp(vb,.5).toArray());
    p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return p};
  oblong(yellow,.04,0,0,1.15,.66,.63);
  oblong(orange,.036,-.34,0,.98,.35,.47);
  box(black,.0,-.55,0,1.45,.16,.68);
  box(steel,-.94,.04,0,.63,.52,.57);
  oblong(black,-1.23,.04,0,.21,.23,.22);
  ring(brass,-1.3,.04,0,.438,.046).rotation.y=Math.PI/2;
  const propeller=box(orange,-1.33,.04,0,.11,.80,.15);
  rod(steel,[-.39,.46,0],[-.39,.97,0],.065);
  box(steel,-.28,.97,0,.337,.15,.153);
  box(black,-.1,.97,0,.079,.186,.183);
  rod(black,[-.73,.27,0],[-.79,.79,0],.025);
  oblong(red,-.79,.8,0,.062,.062,.062);
  box(yellow,.12,.58,0,.63,.31,.53);
  box(black,.12,.728,0,.70,.084,.54);
  box(brass,.12,.77,0,.41,.09,.38);
  for (const z of [-.36,.36]){
    box(steel,.0,-.744,z,1.652,.093,.13);
    for(const x of [-.51,.53])rod(black,[x,-.4,z],[x,-.745,z],.05);
  }
  for(const [x,y,z,s] of [[.33,.055,.592,.32],[-.39,.055,.582,.182]]) {
    oblong(glass,x,y,z,s,s,.116);
    ring(black,x,y,z,s,.056);ring(brass,x,y,z+.042,s,.024);
    oblong(white,x-s*.4,y+s*.42,z+.101,s*.14,s*.14,.015);
    for(let i=0;i<8;i++){const a=i*TAU/8;oblong(steel,x+Math.cos(a)*s,y+Math.sin(a)*s,z+.07,.018,.018,.018)}
  }
  box(black,1.09,.046,.09,.226,.32,.4);
  oblong(white,1.209,.046,.11,.072,.126,.164);
  for(let i=0;i<3;i++)box(black,-.85+i*.092,.02,.432+i*.036,.055,.263,.035,.01);
  return {boat,propeller};
}

export class Stage {
  constructor(water,canvas) {
    this.water=new Sea(water);
    this.renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
    this.scene=new T.Scene();
    this.camera=new T.OrthographicCamera(0,1,1,0,1,12500);
    this.camera.position.z=5500;
    this.whale=new Leviathan();this.mother=new Leviathan(true);
    this.scene.add(this.whale.root,this.mother.root);
    Object.assign(this,submarine());
    this.scene.add(this.boat);
    const key=new T.DirectionalLight(0xfff8d7,2.77);
    key.position.set(1,2.6,2.2);this.scene.add(key,new T.HemisphereLight(0xcdffff,0x607fa8,1.84));
    const r=random(57);
    this.specs=Array.from({length:94},()=>[r(),r(),r(),r()*Math.PI*2]);
  }
  resize(w,h,dpr){
    this.w=w;this.h=h;this.dpr=dpr;this.saved=null;
    this.water.resize(w,h,dpr);
    this.camera.right=w;this.camera.top=h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(dpr);this.renderer.setSize(w,h,false);
  }
  paint(t,{arrival,charge,duet,still,progress}){
    // With limited motion, the creature and reef are still between changes.
    // Only the foreground canvas needs to follow the pencil and the notes.
    const state=still ? [arrival,charge,duet,progress].join(':') : null;
    if(still && state===this.saved)return;
    this.saved=state;
    const w=this.w,h=this.h,phone=w<=h;
    const k=still?0:1, drift=k*Math.sin(t*.62);
    const s=mix(mix(Math.min(w*(phone?.122:.089),h*.213),Math.min(w*.073,h*.113),arrival),Math.min(w*.035,h*.049),duet);
    const nx=mix(mix(phone?.32:.461,phone?.22:.30,arrival),phone?.207:.29,duet)*w;
    const ny=mix(mix(phone?.58:.57,phone?.348:.324,arrival),phone?.56:.531,duet)*h+s*.07*drift;
    this.whale.root.scale.setScalar(s);
    this.whale.root.position.set(nx,h-ny,0);
    this.whale.root.rotation.set(.053*drift,mix(.55,.41,arrival)-.12*duet,.05*drift+mix(.086,-.035,arrival)+duet*.106);
    this.whale.update(t,charge+progress*.18);
    this.mother.root.visible=duet>.001;
    if(this.mother.root.visible){
      this.mother.root.scale.setScalar(Math.min(w*(phone?.095:.08),h*.151));
      this.mother.root.position.set(w*mix(1.28,phone?.135:.17,duet),h*(phone?.665:.69),-1550);
      this.mother.root.rotation.set(.045*drift,.57,.07+.025*drift);this.mother.update(t+.66,charge);
    }
    const sub=[w*mix(mix(phone?.15:.21,phone?.119:.15,arrival),.1,duet),
      h*mix(mix(phone?.692:.707,phone?.459:.44,arrival),.55,duet)+.1*s*drift,
      Math.min(w*(phone?.05:.033),h*.068)*mix(1,.70,arrival)*mix(1,.51,duet)];
    this.sub=sub;
    this.boat.position.set(sub[0],h-sub[1],s*2.7);this.boat.scale.setScalar(sub[2]);
    this.boat.rotation.set(.08,-.24,.221+.04*drift);this.propeller.rotation.x=still?0:8*t;
    this.water.paint(t,{sub,light:charge,duet});
    this.renderer.render(this.scene,this.camera);
  }
  position(u,a,animal=this.whale) {
    const p=animal.at(u,a);
    return [p.x,this.h-p.y];
  }
  glow(c,t,charge){
    const x=this.sub[0],y=this.sub[1],s=this.sub[2];
    c.save();c.globalCompositeOperation='lighter';
    bloom(c,x+s*1.164,y-s*.302,s*.64,'#ffd582',.82);
    bloom(c,x-.802*s,y-.668*s,s*.225,'#fe6c43',.65);
    const [ex,ey]=this.position(.155,-.065);
    bloom(c,ex,ey,this.whale.root.scale.x*.31,'#ffb251',.26);
    for(const [u,v,z,phase] of this.specs) {
      const px=((u+t*.009*z)%1)*this.w;
      const py=((v-t*.009*(.4+z)+100)%1)*this.h;
      const size=.5+z**4*2;
      if(z>.65)bloom(c,px,py,size*4.4,'#47dbfb',.22+.1*charge);
      c.globalAlpha=.25+.23*Math.cos(phase+t*.72);disc(c,px,py,size,'#c7ffff');
    }
    c.restore();
  }
}
