import * as T from 'three';
import {clamp,mix,soft,TAU,rng} from './mechanics.js';

const v = (x,y,z)=>new T.Vector3(x,y,z);
const matte = (color,roughness=.49,metalness=.47)=>new T.MeshStandardMaterial({color,roughness,metalness});
const light = (color)=>new T.MeshBasicMaterial({color});
const at = (r,a,z)=>v(Math.cos(a)*r,Math.sin(a)*r,z);

function haloTexture(){
  const cn=document.createElement('canvas');cn.width=cn.height=96;
  const c=cn.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48);
  for(const [x,a] of [[0,1],[.12,.79],[.23,.33],[.4,.112],[.65,.025],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+a+')');
  c.fillStyle=g;c.fillRect(0,0,96,96);
  return new T.CanvasTexture(cn);
}
function band(inner,outer,depth,start,end){
  const n=Math.max(9,Math.ceil((end-start)*32)),pos=[];
  const point=(r,w,z)=>[Math.cos(w)*r,Math.sin(w)*r,z];
  const quad=(p,q,r,s)=>{
    pos.push(...p,...q,...r,...p,...r,...s);
  };
  for(let i=0;i<n;i++){
    const a=mix(start,end,i/n),b=mix(start,end,(i+1)/n),h=depth*.5;
    const A=point(inner,a,h),B=point(outer,a,h),C=point(outer,b,h),D=point(inner,b,h);
    const a0=point(inner,a,-h),b0=point(outer,a,-h),c0=point(outer,b,-h),d0=point(inner,b,-h);
    quad(A,B,C,D);quad(d0,c0,b0,a0);quad(B,b0,c0,C);quad(a0,A,D,d0);
    if(i===0)quad(A,a0,b0,B);
    if(i===n-1)quad(D,C,c0,d0);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.computeVertexNormals();
  return geo;
}

function track(parent,{r,w,d,z,start,end,mat}){
  const obj=new T.Mesh(band(r-w/2,r+w/2,d,start,end),mat);
  obj.position.z=z;parent.add(obj);return obj;
}

function body(parent,start,end,hot=false){
  const focus=hot?0xffdda1:0x9dfaff;
  const dark=matte(hot?0x774231:0x243b51,.65,.27),
    base=matte(hot?0xbe8661:0x6a8f9c,.43,.48),
    panel=matte(hot?0xbd624a:0x326875,.54,.42),
    ivory=matte(hot?0xffc68c:0xa8e4df,.41,.26), emissive=light(focus);
  for(const [rad,w,d,z] of [[3.3,.24,.21,.9],[3.75,.65,.31,.05],[4.35,.105,.15,.44],[5.22,.44,.47,-.25],[6.79,.21,.29,-.62],[7.12,.062,.1,-.28],[7.52,.194,.36,-1]]){
    track(parent,{r:rad,w,d,z,start,end,mat:dark});
    track(parent,{r:rad+w*.04,w:w*.9,d:d*.16,z:z+d*.5,start,end,mat:base});
    track(parent,{r:rad+w*.39,w:w*.08,d:d*.18,z:z+d*.59,start,end,mat:emissive});
  }
  const rings=[
    {r:3.71,count:50,s:[.115,.46,.085],z:.31,mat:ivory},
    {r:5.22,count:79,s:[.113,.32,.053],z:.066,mat:panel},
    {r:6.78,count:60,s:[.075,.18,.075],z:-.41,mat:ivory},
    {r:7.52,count:72,s:[.088,.12,.038],z:-.77,mat:emissive}
  ];
  const block=new T.BoxGeometry(1,1,1), stamp=new T.Object3D();
  for(const {r,count,s,z,mat} of rings){
    const tiles=new T.InstancedMesh(block,mat,count);
    for(let i=0;i<count;i++){
      const a=mix(start+.027,end-.027,i/(count-1));
      stamp.position.copy(at(r,a,z));stamp.rotation.z=a+Math.PI*.5;
      stamp.scale.set(s[0]*(i%5===0?1.6:1), s[1], s[2]*(i%5===0?1.6:1));stamp.updateMatrix();
      tiles.setMatrixAt(i,stamp.matrix);
    }
    parent.add(tiles);
  }
  const bridges=new T.InstancedMesh(block,base,27), ridges=new T.InstancedMesh(block,ivory,27);
  for(let i=0;i<27;i++){
    const a=mix(start+.027,end-.027,i/26);
    stamp.position.copy(at(5.695,a,-.54));stamp.rotation.z=a+.071*(i%2===0?1:-1);
    stamp.scale.set(mix(1.43,2.77,(i%3)*.4),i%3===0?.178:.079,i%4===0?.52:.22);
    stamp.updateMatrix();bridges.setMatrixAt(i,stamp.matrix);
    stamp.position.z+=.123;stamp.scale.y*=.4;stamp.scale.z*=.33;stamp.updateMatrix();ridges.setMatrixAt(i,stamp.matrix);
  }
  parent.add(bridges,ridges);
  // Instrument vanes and paired towers. They give the rings a solid edge.
  const posts=new T.InstancedMesh(new T.CylinderGeometry(.061,.098,1,6),dark,18);
  const bulbs=new T.InstancedMesh(new T.SphereGeometry(.081,10,8),emissive,18);
  for(let i=0;i<18;i++){
    const a=mix(start+.05,end-.05,i/17),r=4.37+(i%3)*.39,h=.29+(i%3)*.23;
    stamp.position.copy(at(r,a,h*.5+.32));stamp.rotation.set(Math.PI*.5,0,0);
    stamp.scale.set(1,h,1);stamp.updateMatrix();posts.setMatrixAt(i,stamp.matrix);
    stamp.position.z+=h*.5;stamp.scale.setScalar(1.12);stamp.updateMatrix();bulbs.setMatrixAt(i,stamp.matrix);
  }
  parent.add(posts,bulbs);
  for(let i=0;i<7;i++){
    const a=mix(start+.125,end-.125,(i+.47)/7),width=.09+(i%2)*.07;
    track(parent,{r:6.27,w:1.75,d:.145,z:-.46,start:a-width,end:a+width,mat:panel});
    track(parent,{r:6.19,w:1.73,d:.048,z:-.357,start:a-width*.74,end:a+width*.74,mat:ivory});
  }
}

function sun(){
  const material=new T.ShaderMaterial({
    uniforms:{uTime:{value:0},uPower:{value:.04}},
    vertexShader:`
      varying vec3 pos;
      varying vec3 norm;
      void main() {
        pos=position; norm=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec3 pos;
      varying vec3 norm;
      uniform float uTime,uPower;
      vec3 hash(vec3 p){
        p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));
        return -1.+2.*fract(sin(p)*43758.5453);
      }
      float noise(vec3 p){
        vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
        return mix(mix(mix(dot(hash(i),f),dot(hash(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),
        mix(dot(hash(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(hash(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
        mix(mix(dot(hash(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(hash(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),
        mix(dot(hash(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(hash(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);
      }
      void main(){
        float base=noise(pos*1.1+vec3(0.,-uTime*.092,0.));
        float lace=noise(pos*4.9+base*.9+vec3(0.,0.,uTime*.1));
        float crumbs=noise(pos*23.+vec3(uTime*.2,base*.23,0.));
        float weave=.24+.76*abs(sin(pos.y*2.9+pos.x*.7+base*5.2+lace*.46));
        float bright=clamp(.19+base*.34+lace*.28+crumbs*.22+weave*.31,0.,1.0);
        float rim=pow(1.-abs(normalize(norm).z),2.1);
        vec3 warmth=mix(vec3(.43,.066,.013),vec3(1.45,.63,.142),smoothstep(.2,.8,bright));
        warmth+=vec3(.64,.39,.17)*pow(weave,6.)+vec3(.68,.35,.08)*rim;
        vec3 ceramic=vec3(.009,.014,.028)+vec3(.088,.100,.134)*(bright*.5+rim);
        vec3 color=mix(ceramic,warmth,uPower);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }
    `
  });
  const mesh=new T.Mesh(new T.SphereGeometry(2.82,72,48),material);
  return mesh;
}
function stardust(tex) {
  const pos=[],rgb=[],seed=rng(79790),c=new T.Color();
  for(let i=0;i<2250;i++){
    const a=seed()*TAU,r=8+seed()**.48*99,z=-52+seed()*38;
    pos.push(Math.cos(a)*r,Math.sin(a)*r*.76,z);
    c.setHSL(.52+seed()*.20,.27+seed()*.72,.32+seed()*.59);
    const k=.48+seed()**2*.52;
    rgb.push(c.r*k,c.g*k,c.b*k);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  return new T.Points(geo,new T.PointsMaterial({vertexColors:true,size:.32,map:tex,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));
}
const solid = (geo,mat,parent)=>{const a=new T.Mesh(geo,mat);parent.add(a);return a};

export class Loom {
  constructor(){
    const scene=this.scene=new T.Scene();
    this.cam=new T.PerspectiveCamera(42,1,.1,220);
    const key=new T.DirectionalLight(0xffe6bc,4.2);key.position.set(-5.4,8.2,15);
    const blue=new T.DirectionalLight(0x86d6fe,3.8);blue.position.set(6,-6.9,4);
    scene.add(key,blue,new T.HemisphereLight(0xccfff5,0xa74736,2.35));
    this.tex=haloTexture();
    this.makeGlow=(color,scale)=>{
      const m=new T.SpriteMaterial({map:this.tex,color,transparent:true,opacity:1,depthWrite:false,
        blending:T.AdditiveBlending,toneMapped:false});
      const s=new T.Sprite(m);s.scale.setScalar(scale);scene.add(s);return s;
    };
    this.stars=stardust(this.tex);scene.add(this.stars);
    this.core=sun();scene.add(this.core);
    this.coreGlow=this.makeGlow(0xff8e3d,19);this.coreGlow.position.z=-1.85;
    this.frontGlow=this.makeGlow(0xffc962,15);this.frontGlow.position.z=3;
    this.flange=new T.Group();scene.add(this.flange);
    this.halves=[new T.Group(),new T.Group()];
    this.halves.forEach((g,i)=>{
      const start=i*Math.PI+Math.PI*.51,end=start+Math.PI-.076;
      body(g,start,end,i===0);
      this.flange.add(g);
    });
    this.deadRings=new T.Group();scene.add(this.deadRings);
    const pale=matte(0x899aa7,.53,.26),brown=matte(0x384254);
    for(let i=0;i<3;i++){
      const shell=new T.Group();
      const rot=[[.42,.09,-.27],[-.69,.30,.9],[1.1,.18,-.02]][i];
      shell.rotation.set(...rot);
      for(let j=0;j<7;j++){
        const a=j*TAU/7+(i*.44),t=TAU/7-.098-i*.034;
        track(shell,{r:9.1+i*2.19,w:.057+.03*i,d:.155,z:.05,start:a,end:a+t,mat:pale});
        track(shell,{r:9.1+i*2.19,w:.22,d:.09,z:-.172,start:a+.1,end:a+.17,mat:brown});
      }
      this.deadRings.add(shell);
    }
    this.filaments=new T.Group();scene.add(this.filaments);
    this.signals=new T.Group();scene.add(this.signals);
    this.signals.visible=false;
    const beadGeo=new T.SphereGeometry(1,18,14);
    this.beads=[0xffd77e,0x92fbed,0xffaab7].map((tint,i)=>{
      const bead=solid(beadGeo,light(tint),scene),halo=this.makeGlow(tint,1.9);
      const echo=this.makeGlow(tint,5.1);
      return {bead,halo,echo};
    });
    this.waves=Array.from({length:4},(_,i)=>{
      const m=new T.MeshBasicMaterial({color:i%2?0x9ef8ed:0xffc777,transparent:true,
        opacity:0,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
      const mesh=solid(new T.RingGeometry(.985,1.004,144),m,scene);
      mesh.rotation.set(i*.13+.215,i*.21,0);
      return mesh;
    });
  }
  resize(w,h){
    this.ratio=w/h;this.cam.aspect=this.ratio;this.cam.updateProjectionMatrix();
  }
  reset() {
    this.pattern=null;
    for(const grp of [this.filaments,this.signals]){
      for(const child of grp.children){child.geometry?.dispose();child.material?.dispose()}
      grp.clear();
    }
  }
  fit(pattern){
    if(this.pattern===pattern)return;
    this.reset();this.pattern=pattern;
    const {flow,orbits,gates,links,seed}=pattern, rand=rng(seed);
    for(let j=0;j<6;j++){
      const r=7.8+j*.92;
      const segments=248, path=[];
      const angle=-(gates[j%gates.length]??.63)*2.1+j*Math.PI*.514;
      for(let i=0;i<=segments;i++){
        const t=i/segments,a=t*TAU;
        const sig=flow[Math.min(flow.length-1,Math.floor(t*flow.length))]??{force:.9,twist:.3};
        const rad=r+Math.sin(a*3+angle)*(.34+j*.096)+sig.force*.15;
        const x=Math.cos(a)*rad,y=Math.sin(a)*rad,z=(1.34+.31*j)*Math.sin(a*2+angle)+(links[j%links.length]??.63)*Math.cos(a+j);
        path.push(v(x,y,z));
      }
      const curve=new T.CatmullRomCurve3(path,false);
      const mat=new T.MeshBasicMaterial({color:j%3===0?0xffce73:j%3===1?0x57f7ed:0x829cfe,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
      const f=solid(new T.TubeGeometry(curve,512,.013+j*.002,4,false),mat,this.filaments);
      f.rotation.set(angle*.35+.48,orbits[j%3]*2.7,j*.19);
    }
    const pos=[],color=[],c=new T.Color();
    // Raised vs. lowered threads encode the actual press and release lengths.
    for(const [i,s] of flow.entries()){
      for(let k=0;k<28;k++){
        const f=k/27,rad=9.1+s.length*f*1.41+rand()*.16;
        const a=s.angle+f*s.twist+s.rise*.217*f;
        const z=s.rise*3.2*Math.sin(f*1.5)+.46*Math.cos(a*4)+.15*rand();
        pos.push(rad*Math.cos(a),rad*Math.sin(a),z);
        c.setHSL(s.rise>0?.098+.022*rand():.491+.093*rand(),.86,.46+.36*rand());
        color.push(c.r,c.g,c.b);
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(color,3));
    const points=new T.Points(geometry,new T.PointsMaterial({vertexColors:true,transparent:true,opacity:0,size:.26,map:this.tex,
      blending:T.AdditiveBlending,depthWrite:false}));
    this.signals.add(points);
  }
  draw(renderer,model,t,reduced){
    const {phase,age,install,stitch}=model;
    this.fit(stitch);
    const waking=phase==='wake',ended=phase==='done';
    const light=waking?soft((age-.19)/2.45):ended?1:0;
    const calm=reduced?0:t;
    const doneOffset=ended?(reduced?0:.063*Math.sin(age*.46)):0;
    const reveal=ended||reduced?1:soft((age-1.42)/5.63);
    // Focal change: a close half-seam, an ignition from nearly inside the
    // machine, then a long dolly out past the orbit marks made earlier.
    const build=soft(install);
    const cameraD=waking||ended?mix(17.5,35.8,reveal):mix(23.3,20.8,build);
    const phone=1+Math.max(0,1.05-this.ratio)*.65;
    const angle=waking||ended?mix(.3,-.24,reveal)+doneOffset:mix(.51,.21,build);
    const d=cameraD*phone;
    this.cam.position.set(d*Math.sin(angle)*.68,d*(waking||ended?mix(.51,.295,reveal):.28),d*Math.cos(angle)*.92);
    this.cam.lookAt(0,waking||ended?-.71+.43*reveal:-.35,0);
    const shape=soft(install);
    for(const [i,g] of this.halves.entries()){
      const sign=i===0?-1:1;
      g.position.set(sign*mix(6.6,0,shape),sign*mix(.72,0,shape),sign*mix(.67,0,shape));
      g.rotation.set(sign*mix(.58,0,shape),sign*mix(.24,0,shape),sign*mix(.19,0,shape));
    }
    this.flange.rotation.set(.28+.1*Math.sin(calm*.24)*light,.1+.14*light,.12+light*calm*.06);
    this.core.rotation.set(.1,.45+calm*.143,-.17);
    this.core.material.uniforms.uTime.value=calm;
    this.core.material.uniforms.uPower.value=.028+light*.972+install*.096*(1-light);
    this.coreGlow.material.opacity=.091+.86*light;
    this.frontGlow.material.opacity=.054+.43*light;
    // The three physical offsets reappear as three lights along the orbit.
    for(const [i,{bead,halo,echo}] of this.beads.entries()){
      const shift=stitch.orbits[i]??0,gate=stitch.gates[i%2]??.5;
      const x=calm*(.092+.021*i)+gate*1.27+i*TAU/3+.51;
      const power=light*(.53+.47*soft((age-i*.42-.66)/1.7));
      const radius=7.8+i*1.29+shift*12;
      const pos=at(radius,x,Math.sin(x*.81+i)*2.1);
      bead.position.copy(pos);
      bead.visible=halo.visible=echo.visible=power>.003;
      bead.scale.setScalar((.104+.051*i+Math.abs(shift)*.62)*power);
      halo.position.copy(pos);halo.material.opacity=.87*power;
      halo.scale.setScalar((1.85+i*.5)*power);
      echo.position.copy(pos);echo.material.opacity=.22*power;
      echo.scale.setScalar(4.4*power);
    }
    for(const [i,ring] of this.waves.entries()){
      const k=clamp((age-.91-i*.32)/4.3);
      ring.visible=waking&&!reduced&&k>0&&k<1;
      ring.scale.setScalar(mix(2.94,23.3,k**.69));
      ring.material.opacity=Math.sin(k*Math.PI)**1.11*.43;
    }
    this.frontGlow.scale.setScalar(9+light*7);
    this.deadRings.rotation.set(.05,calm*.025,.07);
    this.stars.rotation.z=calm*.014;
    this.signals.visible=light>.02;
    this.filaments.visible=light>.01;
    this.signals.rotation.set(.37,.2,calm*.061);
    for(const p of this.signals.children){p.material.opacity=.72*light;p.material.size=.24+light*.16}
    this.filaments.rotation.set(.13,-.1,-.045*calm);
    for(const [i,f] of this.filaments.children.entries())
      f.material.opacity=light*(.49+.32*Math.sin(i+calm*.54));
    renderer.render(this.scene,this.cam);
  }
}
