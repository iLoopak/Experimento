import {newRun,startWave,getStats,step,drain,sharpen,mend,pickCard,take,pulse,STEP} from '../src/sim.mjs';
const plans={
 vidle:['vidle','naboj','vejir','tlak','rez','kompas','savy','pist','spoj','folie','linka'],
 pruraz:['pruraz','dirka','rez','drzet','tlak','savy','kompas','spoj','pist','folie','linka'],
 rozliv:['rozliv','kruh','savy','spoj','pist','rez','tlak','kompas','folie','linka'],
};
export function play(seed,plan='vidle',buttons=true){
 const s=newRun(seed), history=[], moves=[];
 startWave(s);
 let count=0;
 while(!['won','lost'].includes(s.phase)&&count++<30*60*18){
  if(s.phase==='wave'){
   if(buttons&&plan!=='none'){
     if(s.pickups[0]&&(buttons!=='mistimed'||s.dropIndex%3===0)){take(s);moves.push('take');}
     if(s.charge>=.9999){
       const g=s.enemies.find(e=>e.k==='guma'&&e.cast>0);
       const b=s.enemies.find(e=>e.k==='razitko'&&e.cast>0);
       const hasNear=s.enemies.some(e=>Math.hypot(e.x,e.z)<(b?3.3:2.8));
       const area=s.enemies.filter(e=>s.blots.some(x=>(e.x-x.x)**2+(e.z-x.z)**2<(x.r+2)**2));
       if(buttons==='mistimed'||g||b&&s.blots.length&&area.includes(b)||hasNear||area.length>=5){
         if(pulse(s))moves.push('pulse');
       }
     }
   }
   step(s,STEP);drain(s);
  } else if(s.phase==='draft') {
    history.push([s.wave,Math.round(s.health),s.ink,s.stats.kills,s.upgrade,s.stats.damageTaken]);
    const id=s.offers.find(x=>x===plan)??plans[plan]?.find(x=>s.offers.includes(x))??'skip';
    pickCard(s,id);moves.push(id);
    if(plan!=='none'){
     if(s.health<.62*s.maxHealth)mend(s);
     sharpen(s);
     if(s.health<.77*s.maxHealth)mend(s);
    }
    startWave(s);
  }
 }
 return {seed,plan,phase:s.phase,waves:s.stats.waves,seconds:Math.round(s.elapsed),hp:s.health,history,moves,stats:s.stats};
}
if(process.argv[1]?.endsWith('/balance.mjs')){
 const size=+process.argv[2]||32;
 for(const plan of ['none','vidle','pruraz','rozliv']){
   for(const buttons of (plan==='none'?[false]:[true,'mistimed',false])){
    const runs=Array.from({length:size},(_,i)=>play(i+1024,plan,buttons));
    const wins=runs.filter(r=>r.phase==='won');
    const summary={plan,buttons,wins:wins.length,population:size,waves:runs.map(r=>r.waves).sort((a,b)=>a-b)[Math.floor(size/2)],
      seconds:runs.map(r=>r.seconds).sort((a,b)=>a-b)[Math.floor(size/2)],hp:Math.round(runs.reduce((a,x)=>a+x.hp,0)/size),
      bossCasts:runs.reduce((a,x)=>a+x.stats.bossCasts,0),bossHits:runs.reduce((a,x)=>a+x.stats.bossHits,0),terrainTicks:runs.reduce((a,x)=>a+x.stats.terrainTicks,0),
      skillHits:runs.reduce((a,x)=>a+x.stats.skillHits,0)};
    console.log(JSON.stringify(summary));
    if(process.argv[3]==='--detail')console.log(JSON.stringify(runs[0],null,1));
   }
 }
}
