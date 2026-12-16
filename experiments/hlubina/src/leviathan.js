import * as T from 'three';
import {TAU, random, canvas, disc, clamp, smooth, mix, bloom} from './sea.js';

// Profile revolved around a bent spine. Row zero faces the camera; y+ is dorsal.
function profile(u,a) {
  const shape=Math.sqrt(Math.max(0,1-Math.exp(-41*u)))*(1-u)**1.1*(1+.35*Math.sin(6.6*u))+.027;
  const r=1.42*shape, sin=Math.sin(a);
  return [10.5*u, r*sin*(sin<0?.93:1)+.14*Math.sin(8*u)+1.08*u**4,
    1.18*r*Math.cos(a)*(1+.09*sin)];
}
function grid(cols,rows,sample){
  const pos=[],uv=[],indices=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows;pos.push(...sample(u,v));uv.push(u,v);
    if(i===cols||j===rows)continue;
    const k=j*(cols+1)+i;
    indices.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}
function trace(c,start,end,step,point,tint,width) {
  c.beginPath();
  for(let i=0;i<=step;i++) {
    const [x,y]=point(mix(start,end,i/step));
    if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
  }
  c.strokeStyle=tint;c.lineWidth=width;c.stroke();
}
const line = u => -.202+.072*Math.sin(u*8.6+.1)-.087*Math.sin(u*18-.3);
function skin(pale) {
  const w=2048,h=1024, map=canvas(w,h), c=map.getContext('2d'), r=random(pale?62:75);
  const base=c.createLinearGradient(0,0,0,h*.5);
  for(const [i,tint] of (pale?['#ecb3ac','#fff4d1','#87eff6','#fff5dc','#f9b7aa']:['#205589','#126893','#168ab0','#136797','#205589']).entries())base.addColorStop(i*.25,tint);
  c.fillStyle=base;c.fillRect(0,0,w,h);
  const ivory=pale?'#fff5cd':'#88d0df';
  c.fillStyle=ivory;
  c.beginPath();
  for(let i=0;i<=250;i++){const u=i/250;c.lineTo(w*u,h*(.5-line(u)/TAU))}
  for(let i=250;i>=0;i--){const u=i/250;c.lineTo(w*u,h*(1+line(u)/TAU))}
  c.closePath();c.fill();
  // Grooved underside, mottled with the same currents as the back.
  for(let k=0;k<37;k++){
    const q=(k+.5)/37;
    const keel=u=>[w*u,h*(.5+q*.5+(q*2-1)*line(u)/TAU+.008*Math.sin(10*u+q*7)*Math.sin(q*Math.PI))];
    trace(c,0,.53+r()*.33,112,keel,'#0e438289',2.55);
    trace(c,0,.48+r()*.28,112,u=>[keel(u)[0],keel(u)[1]+2],'#efffff67',1.8);
  }
  for(let i=0;i<3800;i++) {
    const x=r()*w,y=r()*h,rr=1+r()**3*29;
    c.fillStyle=i%2?'#b8ffff0c':'#0812370b';
    c.beginPath();c.ellipse(x,y,rr*2.35,rr*.8,-.35+Math.sin(y*.009)*.24,0,TAU);c.fill();
  }
  // Diffuse blocks and thin light trails, in UV space rather than screen space.
  for(let k=0;k<230;k++){
    const p=r()*.95,b=.014+r()*.48;
    const a=clamp(p+.034+r()*.18);
    trace(c,p,a,24,u=>[w*u,h*(b+.012*Math.sin(u*13-b*10))], k%2?'#05256527':'#90fffb21',r()*6+.54);
  }
  for(let k=0;k<64;k++){
    const u=.038+k/68,width=Math.sin(k*.73)*.003+.013;
    for(const dir of [1,-1]){
      const v0=.25+dir*(.036+r()*.04), v1=.25+dir*(.094+r()*.064);
      c.fillStyle='rgba(8,28,66,'+(.10+r()*.25)+')';
      c.beginPath();c.moveTo(u*w,v0*h);
      c.quadraticCurveTo((u+.022)*w,(v0+v1)*.5*h,(u+.016)*w,v1*h);
      c.quadraticCurveTo((u+.012+width)*w,v0*h,(u+width)*w,v0*h);c.closePath();c.fill();
    }
  }
  for(let dir of [1,-1]) {
    const point=(u,k)=>[u*w,((.24-dir*(.141+.036*Math.sin(13*u+.8*k)+.043*Math.cos(21*u-1.6*k)+.015*k))+1)%1*h];
    for(let k=0;k<4;k++){
      const origin=.03+k*.034, limit=.89-.07*k;
      c.save();c.globalCompositeOperation='lighter';
      for(let j=0;j<390;j++){
        const u=mix(origin,limit,r()),[x,y]=point(u,k);
        const size=.7+r()**3*3.3;
        const yy=y+(r()-.5)*size*7;
        if(size>2.7)bloom(c,x,yy,size*5,pale?'#ffc890':'#20edff',.4);
        disc(c,x,yy,size,j%12?'#75fff9':'#ffe6ad');
      }
      c.restore();
    }
  }
  for(let i=0;i<900;i++){
    const x=r()*w, y=r()*.53*h;
    disc(c,x,y,.3+r()**4*2,i%8?'#d8ffff92':'#8fffffdb');
  }
  const edge=u=>[w*u,h*(1+line(u)/TAU)];
  trace(c,0,.52,100,edge,'#0d284c',6);trace(c,.001,.34,100,u=>[edge(u)[0],edge(u)[1]+2.5],'#ffffffbe',1.7);
  const tex=new T.CanvasTexture(map);tex.flipY=false;tex.wrapT=T.RepeatWrapping;
  return tex;
}
function shader(texture,fin=0) {
  return new T.ShaderMaterial({
    uniforms:{tex:{value:texture}, t:{value:0}, charge:{value:0}, fin:{value:fin}},
    side:T.DoubleSide,
    vertexShader:`
    varying vec2 coord;
    varying vec3 n;
    varying vec3 local;
    uniform float t;
    uniform float fin;
    void main() {
      coord = uv;
      local=position;
      vec3 p=position;
      float w=smoothstep(2.2,10.6,p.x);
      p.y+=w*.69*sin(p.x*.68-t*.94);
      p.z+=w*.28*cos(p.x*.82-t);
      if(fin>0.5) p.y+=.21*uv.x*sin(t*.71+position.z*.87);
      n=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`
    varying vec2 coord;
    varying vec3 n;
    varying vec3 local;
    uniform sampler2D tex;
    uniform float charge, t, fin;
    void main() {
      vec3 N=normalize(n);
      if(!gl_FrontFacing) N=-N;
      float rim=pow(1.-abs(N.z),2.6);
      float side=dot(N,normalize(vec3(-.2,.92,.16)));
      float fleck=smoothstep(.745,.91,texture2D(tex,coord).g);
      vec3 ink=texture2D(tex,coord).rgb;
      float glint=pow(max(0.,dot(N,normalize(vec3(-.37,.79,.53)))),12.);
      float stripe=sin(local.x*3.5+local.z+t*.3)*sin(local.x*1.72+local.z*5.-t*.21);
      float shimmer=.95+.05*stripe;
      vec3 blue=vec3(.025,.051,.172)+ink*vec3(.81,1.,1.)*(.46+.47*side)*shimmer;
      blue+=vec3(.063,.22,.21)*glint+rim*vec3(.102,.60,.69)*max(.3,side+.41);
      float scan=pow(max(0.,cos(local.x*.72-t*1.7)),6.);
      blue+=fleck*vec3(.24,.56,.52)*(.74+.26*scan+.57*charge);
      float wave=1.-smoothstep(.0,.28,abs(local.y-.25*sin(local.x*2.4+t*2.)));
      blue+=vec3(.035,.39,.39)*charge*(.48+.38*scan+.6*wave);
      if(fin>.5){
        float edge=min(min(coord.y,1.-coord.y),1.-coord.x);
        float rib=pow(abs(cos((coord.y+.17*sin(coord.x*3.))*48.)),22.);
        blue=mix(vec3(.026,.081,.216),vec3(.18,.67,.78),.54*coord.x+.26*side+.14*rib);
        blue+=vec3(.25,.68,.68)*(1.-smoothstep(.0,.058,edge))*smoothstep(.02,.58,coord.x);
        blue+=charge*vec3(.13,.41,.42)*(.55+.35*wave);
      }
      gl_FragColor=vec4(blue,1.);
    }`
  });
}
function ellipsoid(g,mat,x,y,z,rx,ry,rz) {
  const m=new T.Mesh(new T.SphereGeometry(1,36,22),new T.MeshBasicMaterial({color:mat}));
  m.position.set(x,y,z);m.scale.set(rx,ry,rz);g.add(m);return m;
}
function eye(root) {
  const orb=new T.Group();
  const pos=profile(.155,-.065);
  const a=new T.Vector3(...profile(.156,-.065)),b=new T.Vector3(...profile(.155,-.058));
  const n=a.sub(new T.Vector3(...pos)).cross(b.sub(new T.Vector3(...pos))).normalize();
  orb.position.set(...pos);orb.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n);
  root.add(orb);
  ellipsoid(orb,0x102046,0,0,.005,.268,.192,.075);
  ellipsoid(orb,0x64ded9,0,-.013,.018,.235,.159,.082);
  ellipsoid(orb,0x071932,0,.004,.046,.223,.149,.081);
  ellipsoid(orb,0xff9f40,-.021,.001,.085,.134,.132,.068);
  ellipsoid(orb,0xffec99,-.021,.001,.099,.115,.118,.069);
  ellipsoid(orb,0x071329,-.04,.002,.117,.088,.093,.069);
  ellipsoid(orb,0xf5ffff,-.082,.041,.18,.029,.028,.012);
  ellipsoid(orb,0xfff0ca,-.02,-.067,.169,.012,.014,.006);
  return orb;
}
export class Leviathan {
  constructor(pale=false){
    this.root=new T.Group();
    this.skin=skin(pale);this.coat=shader(this.skin);this.sail=shader(this.skin,1);
    const mesh=(u,v,fn,mat=this.sail)=>{
      const part=new T.Mesh(grid(u,v,fn),mat);part.frustumCulled=false;this.root.add(part);
    };
    mesh(142,72,(u,v)=>profile(u,v*TAU),this.coat);
    for(const sign of [-1,1]){
      // Flukes and long folded pectorals.
      mesh(54,22,(u,v)=>[
        9.5+1.77*u+v*(.94+.72*Math.sin(Math.PI*u))*(1-u**2),
        .84+v*.283+u*.43+u**3*.37-.105*Math.sin(v*Math.PI)+u*sign*.64,
        sign*(u*2.14+.09*Math.sin(v*Math.PI))
      ]);
      mesh(52,21,(u,v)=>[
        2.67+2.71*u+v*(1-u*u)*(.92+.36*Math.sin(u*Math.PI)),
        -.68-1.8*u-.62*Math.sin(u*3.1)+v*.46*(1-u)+.35*u**5,
        sign*(.86+2.2*u+.25*Math.sin(u*Math.PI)-.08*Math.sin(v*3.14))
      ]);
    }
    mesh(31,16,(u,v)=>[5.1+u*1.92+v*.91*(1-u),.15+.46*Math.sin(u*Math.PI)+u*.92-v*.34*(1-u),.19*Math.sin(v*Math.PI)*(1-u)]);
    this.eye=eye(this.root);
  }
  update(t,brightness) {
    for(const mat of [this.sail,this.coat]){
      mat.uniforms.t.value=t;mat.uniforms.charge.value=brightness;
    }
    const blink=Math.abs((t+5.2)%9.5-2.8);
    this.eye.scale.y=.085+.915*smooth((blink-.026)/.128);
  }
  at(u,angle=0) {
    // Match the spine displacement in the vertex shader. The song must travel
    // with the skin even when the tail swims past the player.
    const [x,y,z]=profile(u,angle), time=this.coat.uniforms.t.value;
    const wave=smooth((x-2.2)/(10.6-2.2));
    return this.root.localToWorld(new T.Vector3(x,
      y+wave*.69*Math.sin(x*.68-time*.94), z+wave*.28*Math.cos(x*.82-time)));
  }
}
