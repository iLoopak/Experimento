import * as T from 'three';
import { Sky, paintGrain } from './sky.js';
import { makeTrain } from './train.js';
import { makeGround } from './scenery.js';
import { makeWatch } from './watch.js';
import { group } from './kit.js';
import { R, TAU, clamp, ease } from './score.js';

export function makeStage(canvas) {
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,164);
  const sky=new Sky(document.getElementById('sky'));
  paintGrain(document.createElement('canvas'));
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0,0);
  const key=new T.DirectionalLight('#ffedc5',2.57);
  const skyLight=new T.HemisphereLight('#fff8eb','#9db2b6',1.431);
  const back=new T.DirectionalLight('#ffefc2',.853);
  back.position.set(-5,6,-6);
  scene.add(key,key.target,skyLight,back);
  key.target.position.set(0,R+.02,.25);
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-10,right:10,bottom:-7,top:7,near:.5,far:48});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=.021;
  key.shadow.bias=-.00035;
  key.shadow.radius=1.8;
  key.castShadow=true;
  const world=group(scene);
  const train=makeTrain(scene), ground=makeGround(world);
  const watch=makeWatch(world,scene);
  const toward = new T.Vector3(), sun = new T.Color(), glow = new T.Color(), point = new T.Vector3();
  const daySun = new T.Color('#ffedc5'), duskSun = new T.Color('#ffab77'), nightSun = new T.Color('#bacedf');
  const daySky = new T.Color('#fff8eb'), nightSky = new T.Color('#789ac2');
  let aspect, width, height, sheet, pull=0;
  function resize() {
    width=window.innerWidth;
    height=window.innerHeight;
    aspect=width/height;
    sheet=aspect<.9;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2,Math.sqrt(2350000/(width*height))));
    renderer.setSize(width,height,false);
    renderer.shadowMap.enabled=width>680;
    renderer.shadowMap.type=T.PCFShadowMap;
    sky.resize(width,height);
  }
  resize();
  window.addEventListener('resize',resize);
  function frame(ride,t,velocity,whistle,reduced) {
    const p=ride.position;
    pull=reduced ? (ride.endTime>1.22 ? 1:0) : ease(.5,8.52,ride.endTime);
    const night=ease(.64,.8,p), dusk=ease(.285,.593,p)*(1-night);
    world.rotation.z=TAU*p;
    train.update(p,t,night,reduced,whistle,velocity,pull);
    ground(p,t,night);
    watch(p,pull,reduced);
    sky.draw(p,t,pull,whistle,reduced);
    key.position.set(7.5-12*p+night*5,R+11.7-dusk*8,6.6);
    sun.copy(daySun).lerp(duskSun,dusk).lerp(nightSun,night);
    key.color.copy(sun);
    key.intensity=2.28-.519*dusk-.931*night+.86*pull;
    skyLight.color.copy(glow.copy(daySky).lerp(nightSky,night));
    skyLight.intensity=1.614+pull*.7;
    back.intensity=.816+.8*dusk;
    const travel=ride.phase==='ready'?0:Math.min(1,p*21);
    const normal=clamp(16.24/aspect,8.35,Math.max(11.9,10.6/aspect));
    const small=sheet?Math.max(10.24/aspect,12.41):normal;
    const wide=Math.max(73,73/aspect);
    const h=(small+(reduced?0:travel*(.492+.526*Math.sin(p*TAU*3))))*Math.pow(wide/small,pull);
    const half=h/2;
    const centerY=(R+(sheet?1.31:1.509)+(sheet?half*.064:0))*(1-pull);
    const centerX=(sheet?-.14:0)*(1-pull);
    toward.set(centerX,centerY,0);
    camera.position.set(centerX+8.37*(1-pull),centerY+13.29*(1-pull),57);
    camera.lookAt(toward);
    Object.assign(camera,{left:-half*aspect,right:half*aspect,top:half,bottom:-half});
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  }
  return {
    frame,
    onTrain(x,y) {
      // Project the whole consist; the hit area follows portrait, zoom and wide framing.
      train.engine.getWorldPosition(point);
      point.y+=1;
      point.project(camera);
      const px=(point.x+1)*width/2, py=(1-point.y)*height/2;
      const s=height/(camera.top-camera.bottom);
      return pull===0 && x>px-6.94*s && x<px+2.01*s && Math.abs(y-py)<1.342*s;
    }
  };
}
