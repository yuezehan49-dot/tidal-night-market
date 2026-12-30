'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),E=require('../coast'),Guide=require('../escort'),runs=require('./runs');
require('./checkpoints');
const source=()=>runs.after.load(8,P),sample=(i=10)=>TideReview.make(i,P);
function until(r,fn,n=30){
 for(let i=0;i<n*60&&!fn(r.state);i++)r.update(1/60);
 assert.ok(fn(r.state),'路线未到目标')
}
function travel(r,fps=30,delay=5){
 const s=r.state;
 for(let i=0;i<fps*80&&!s.done;i++){
  if(i%delay===0){
   const q=r.report();
   if(!s.cool&&q.near)r.light();
   else if(!s.course&&!q.near)r.follow()
  }
  r.update(1/fps)
 }
 assert(s.done,s.z+' '+fps+' '+delay);
 return r.report()
}
test('三个归宿都能在旧街举灯。没有到访的海域不开航，选路不消耗货物，不改变归宿',()=>{
 for(const z of E.zones)assert.equal(Guide.create(sample(9),z),null);
 for(const k of ['A','B','C']){
  const g=sample(9);assert(P.finish(g,k));
  const before=structuredClone(g);
  for(const z of [...E.zones,'X'])assert.equal(!!Guide.create(g,z),z==='D'||z===k&&k!=='A');
  assert.deepEqual(g,before)
 }
});
test('首次出发前不计时，点灯能带回幼鱼，灯未恢复不能重复点，接管方向会停止自动跟随',()=>{
 const g=source(),r=Guide.create(g,'D'),s=r.state;
 const before=structuredClone(g);
 for(let i=0;i<4;i++)r.update(.25);
 assert.equal(s.age,0);
 r.follow(s.fish[0]);until(r,()=>!s.course);
 assert(r.reaches(s.fish[0]));
 assert(r.light());assert(!r.light());assert.equal(s.calls,1);assert(s.fish[0].follow);
 r.follow(s.goals);r.update(.1,{dx:-1});assert.equal(s.course,null);
 r.point(320,221);assert(s.pointer);r.stop();assert(!s.pointer);
 assert.equal(Guide.record(g,r),null);assert.deepEqual(g,before);
 assert.equal(r.report().home,0)
});
test('返身时先找最近的网口。游过所有网门后，能折回最左端接到第一尾',()=>{
 for(const z of E.zones)for(const relaxed of [false,true]){
  const r=Guide.create(sample(),z,{relaxed}),s=r.state;
  r.follow(s.goals);until(r,()=>!s.course);
  assert(Math.abs(s.h.x-s.goals.x)<20);
  r.follow(s.fish[0]);assert.equal(r.report().gate,s.gates.at(-1));
  until(r,()=>!s.course);
  assert(r.reaches(s.fish[0]));assert(r.light());assert(s.fish[0].follow);
  assert(s.h.x<s.gates[0].x)
 }
});
test('三条路线、两种节奏、四种帧率和十种操作间隔，共 240 次都能整群回家',()=>{
 let lost=0,perfect=0;
 for(const z of E.zones)for(const relaxed of [false,true])for(const fps of [18,24,30,60])for(let t=0;t<10;t++){
  const g=sample(),r=Guide.create(g,z,{relaxed});
  const before=structuredClone(g);
  const report=travel(r,fps,Math.round((t+1)*fps/12));
  assert.equal(report.home,Guide.tracks[z].shoal.length);
  assert.equal(report.following,0);
  assert.deepEqual(before,g);
  const out=Guide.record(g,r);
  if(out.drops)lost++;else perfect++;
  assert(out.first&&out.better);assert.equal(out.ms,report.ms);
  assert.equal(out.total,report.home);
  assert.equal(Guide.record(g,r),null);
  assert.deepEqual({...g,escort:before.escort},before);
  assert.deepEqual(P.readProgress(g),g);
  r.update(.2,{dx:-1});assert.deepEqual(r.report(),report)
 }
 assert(lost&&perfect)
});

test('三地均可先送一批再往回游。到家数不会下降，提前结束不计成绩',()=>{
 for(const z of E.zones){
  const g=sample(),r=Guide.create(g,z),s=r.state;
  r.follow(s.fish[0]);until(r,()=>!s.course);r.light();
  for(let i=0;i<100;i++)r.update(1/60);
  r.follow(s.goals);
  for(let i=0;i<18*60&&!r.report().home;i++){
   if(!s.cool&&s.jellies.some(j=>Math.abs(s.h.x-j.x)<63))r.light();
   r.update(1/60)
  }
  const first=r.report();assert(first.home>0&&first.missing>0);
  assert.equal(Guide.record(g,r),null);assert.equal(g.escort[z].count,0);
  r.follow();until(r,()=>!s.course);
  assert(r.report().home>=first.home);
  const result=travel(r);assert.equal(result.home,result.total);
  assert.equal(Guide.record(g,r).total,result.total)
 }
});
test('同一海域标准和舒缓各留最快记录，同日多次可以重跑。换日后仍可读',()=>{
 const g=source();
 for(const z of E.zones){
  const row=g.escort[z],a=Guide.create(g,z),b=Guide.create(g,z,{relaxed:true});
  const first=travel(a,60,6),next=travel(b,60,6);
  assert(Guide.record(g,a).better&&Guide.record(g,b).better);
  assert.equal(row.best,first.ms);assert.equal(row.relaxed,next.ms);assert.equal(row.count,2);
  const c=Guide.create(g,z);c.light();
  for(let i=0;i<55;i++)c.update(.5);
  travel(c);
  const slower=Guide.record(g,c);
  assert(!slower.better);assert.equal(row.count,3);assert.equal(row.best,first.ms)
 }
 P.sleep(g);assert.deepEqual(P.readProgress(g),g);
 assert.equal(g.escort.C.day,g.day-1);
 assert.equal(Guide.format(10917),'0分10.9秒');assert.equal(Guide.format(60002),'1分00.0秒')
});
test('清完固定杂物只加强该海域的灯光，不影响其他航道。预先存在的存档仍可读取',()=>{
 const g=source(),before=structuredClone(g);delete before.escort;
 assert.deepEqual(P.readProgress(before).escort,Guide.fresh());
 const d=Guide.create(g,'D').state,b=Guide.create(g,'B').state,c=Guide.create(g,'C').state;
 assert(E.restored(g,'D')&&d.restored&&!b.restored&&!c.restored);
 assert(d.radius>b.radius&&d.protection>b.protection);
 assert.equal(b.radius,c.radius);
 assert.equal(Guide.read(Guide.fresh(),g).D.count,0)
});
test('损坏的回游成绩不会写进存档，未开放航道没有记录',()=>{
 const g=source();
 for(const row of [{day:0,count:1,best:1000},{day:1,count:1,intact:2,best:1200},{day:g.day+1,count:1,best:1500},
 {day:1,count:1,best:1},{day:1,count:1,best:1500,relaxed:2500},{day:1,count:1,best:NaN},{day:1,count:1}]){
  const bad=structuredClone(g);Object.assign(bad.escort.D,row);assert.throws(()=>P.readProgress(bad))
 }
 const locked=sample(9);P.finish(locked,'A');locked.escort.C={count:1,intact:1,best:23200,relaxed:0,day:1};
 assert.throws(()=>P.readProgress(locked));
 for(const bad of [null,{},false,[]])assert.throws(()=>P.readProgress({...g,escort:bad}))
});
