'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),E=require('../coast'),N=require('../navigation');
global.window={};require('../dive');require('./checkpoints');
const save=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
const sample=(num=10)=>TideReview.make(num,P);
function sea(g,z){
 const coast=E.survey(g,z);if(!coast)return null;
 return window.createDive({zone:z,coast,xp:g.xp,ultimate:g.heart,chest:true,hasLamp:true,elite:true,rescued:true,waste:g.waste})
}
function sweep(d,max=14){
 const s=d.state;
 for(let n=0;n<max&&d.mark(-1);n++){
  for(let j=0;j<10*60&&s.mark;j++)d.update(1/60,N.steering(s,N.tracking(s,P))||{});
  assert.equal(s.mark,null)
 }
 return d
}
test('三海域独立，进度跨日保留，回游鱼可捕，新漂来的废物同日只清一次',()=>{
 let g=sample();
 for(const [z,fixed,float] of [['B',3,1],['C',8,2],['D',6,3]]){
  const before=JSON.stringify(g),first=sea(g,z),original=first.survey().fish.length;
  assert.equal(original,41);sweep(first);assert.equal(JSON.stringify(g),before);
  assert.equal(first.state.trash,fixed+(z==='D'?3:0));
  const completed=g.day;assert.equal(P.settle(g,first.state),E.tags[z]);
  g=save(g);assert.equal(E.restored(g,z),true);assert.equal(g.coast[z].first,completed);
  assert.equal(sea(g,z).survey().waste.length,0);
  P.sleep(g);
  const next=sea(g,z),live=next.survey();assert.equal(live.waste.length,float);
  assert.equal(live.fish.length,original+fixed+6);
  assert.equal(live.fish.slice(original).some(f=>f.caught),false);
  sweep(next);assert.equal(next.state.trash,float);next.cast();assert.ok(P.total(next.state.bag)>0);
  assert.equal(P.settle(g,next.state),undefined);g=save(g);
  assert.equal(E.survey(g,z).more,0);assert.deepEqual(g.coast[z].caught,next.state.bag);assert.equal(g.coast[z].trips,2);
  assert.equal(g.coast[z].first,completed);
  assert.ok(g.coast[z].maxDepth>=30);
  const third=sea(g,z);assert.equal(third.survey().waste.length,0);
  P.settle(g,third.state);P.sleep(g);g=save(g);
  assert.equal(E.survey(g,z).more,float)
 }
 assert.equal(g.waste.length,6);assert.equal(g.coast.B.fixed.length,3);assert.equal(g.coast.C.fixed.length,8)
});
test('清理中断回去还可接着找；不同区域的同一个点号不会互相清掉',()=>{
 const g=sample();const one=sweep(sea(g,'B'),1);assert.equal(one.state.trash,1);
 P.settle(g,one.state);P.sleep(g);
 const copy=save(g),trip=sea(copy,'B');assert.equal(trip.survey().waste.length,2);
 assert.equal(E.survey(copy,'C').fixed.length,0);assert.equal(copy.waste.length,0);
 sweep(trip);assert.equal(P.settle(copy,trip.state),E.tags.B);assert.equal(save(copy).coast.B.trips,2)
});
test('排污开始后浅水银鳞减少，回收五件后恢复，不会移走新手第一尾或全部某一鱼种',()=>{
 let g=sample(4);
 const before=sea(g,'D');g.lampsAt=g.day;
 assert.equal(E.survey(g,'D').pressure,false);P.sleep(g);
 const during=sea(g,'D');assert.equal(during.state.coast.pressure,true);
 const count=d=>d.survey().fish.filter(f=>f.id===0).length;
 assert.ok(count(during)<count(before));assert.ok(during.survey().fish[0].first);
 for(let i=0;i<4;i++)assert.ok(during.survey().fish.find(f=>f.id===i));
 sweep(during,5);P.settle(g,during.state);g=save(g);
 assert.equal(E.survey(g,'D').pressure,false);assert.ok(count(sea(g,'D'))>count(before))
});
test('老玩家已清旧街点位沿用，锁区不伪造下潜记录，非法存档拒读',()=>{
 const g=sample(4);delete g.coast;g.waste=[0,4,3];g.clean=3;
 const old=save(g);assert.equal(sea(old,'D').survey().waste.length,3);assert.equal(E.survey(old,'B'),null);
 assert.equal(E.survey(old,'C'),null);assert.deepEqual(old.coast,E.fresh());
 for(const [z,delta] of [['B',{trips:1,tide:3,maxDepth:8}],['C',{fixed:[1,1]}],['D',{maxDepth:98}],['D',{first:10}],['D',{taken:[-1]}],['D',{fixed:[0]}],['D',{trips:999}],['D',{caught:[200,0,0,0]}]]){
  const h=save(old);Object.assign(h.coast[z],delta);assert.throws(()=>save(h),/海域/)
 }
});
test('岸边与下潜使用同一水色情况，收钱当晚不发灰，净海优先于隔日提示',()=>{
 const g=sample(3);g.lampsAt=g.day;
 assert.deepEqual(E.shore(g),{grey:false,fish:3});
 P.sleep(g);
 for(let n=0;n<=6;n++){
  const h={...g,waste:Array.from({length:n},(_,i)=>i),clean:n};
  const before=JSON.stringify(h);
  assert.equal(E.shore(h).grey,E.survey(h,'D').pressure);
  assert.equal(E.shore(h).grey,n<5);
  assert.equal(E.shore(h).fish,[1,1,1,2,2,6,10][n]);
  assert.deepEqual(E.shore({...h,heart:true}),{grey:false,fish:10});
  assert.equal(JSON.stringify(h),before)
 }
});

test('岸上预报使用实际入水日。全程 36 个入口逐一比对，预报不派人、不移动货物、不修改记录',()=>{
 const runs=require('./runs'),NN=require('../neighbors');
 const all=[...TideReview.list.map((_,i)=>sample(i)),...runs.list.map((_,i)=>runs.load(i,P)),...runs.after.list.map((_,i)=>runs.after.load(i,P))];
 assert.equal(all.length,36);
 for(const g of all)for(const period of ['day','dusk','night']){
  const base={...g,period},expected=structuredClone(base),untouched=structuredClone(base);
  const later=period!=='day'&&!(g.heart&&!g.trial);
  if(later)P.sleep(expected);
  for(const z of E.zones){
   const forecast=E.forecast(base,z);
   if(!E.open(base,z)){assert.equal(forecast,null);continue}
   assert.deepEqual(forecast,{day:expected.day,later,weather:NN.weather(expected)||'晴',water:E.survey(expected,z)});
   assert.deepEqual(E.make(z,{coast:forecast.water}).waste.length,forecast.water.more)
  }
  assert.deepEqual(base,untouched)
 }
});
test('当晚海里剩余 0 件，次日三海域各有 3、1、2 件，预报不清空当天的回收记录',()=>{
 const g=sample();
 for(const z of E.zones)P.settle(g,sweep(sea(g,z)).state);
 P.evening(g,'night');
 for(const [i,z] of E.zones.entries()){
  const today=E.survey(g,z),next=E.forecast(g,z);
  assert.equal(today.more,0);
  assert.equal(next.water.more,[3,1,2][i]);
  assert.equal(next.day,g.day+1);
  assert.deepEqual(next.water.fixed,today.fixed);
  assert.equal(next.water.taken.length,0);
  assert.deepEqual(E.survey(g,z),today)
 }
 P.sleep(g);
 for(const z of E.zones){
  const same=E.forecast(g,z);assert.equal(same.day,g.day);
  const d=sweep(sea(g,z));assert.equal(d.state.trash,same.water.more)
 }
});
test('入夜后预报同步旧街水色、老摊主指点的鱼群与终战后当天试用',()=>{
 const g=sample(2);
 g.lampsAt=g.day;g.period='night';
 g.neighbors.first=g.day;g.neighbors.choices['1A']={day:g.day,pick:1};
 const now=E.survey(g,'D'),night=E.forecast(g,'D');
 assert(!now.pressure&&!now.shoals);
 assert(night.water.pressure);
 assert.equal(night.water.shoals.length,2);
 P.sleep(g);
 assert.deepEqual(E.survey(g,'D'),night.water);
 const hero=sample(7);hero.period='night';
 const trial=E.forecast(hero,'D');
 assert.equal(trial.day,hero.day);assert(!trial.later);
 assert.deepEqual(trial.water.loose,[[288,108],[432,163],[196,193]]);
 hero.trial=true;assert.equal(E.forecast(hero,'D').day,hero.day+1)
});
