'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),R=require('../diveLog'),E=require('../coast'),N=require('../navigation'),L=require('../landing');
const Archives=require('../archives'),B=require('../saveBook'),runs=require('./runs');
global.window={};require('../dive');require('../story');require('./checkpoints');
function trip(g=runs.after.load(8,P),zone='D',opts={}){
 const other=zone!=='D';
 const d=window.createDive({zone,coast:E.survey(g,zone),xp:g.xp,level:g.tank?1:0,capacity:P.capacity(g),hasLamp:other||g.lamp,elite:other||g.elite,
  chest:other||g.chest,rescued:other||g.rescued,ultimate:g.heart,companion:!!g.route,clean:g.clean,waste:g.waste,allowCastNet:true,...opts});
 const s=d.state;s.cargo=[];R.start(s,g.day);
 const step=(dt=.025,input={stop:true})=>{d.update(dt,input);R.watch(s,d.elapsed)};
 const finish=(reason='back')=>L.prepare(g,s,false,window.TideStory,'',reason).next;
 return {s,d,step,g,finish}
}
test('实际移动、静止、零时收网和到达同时采样，回放不会更改潜水物件',()=>{
 const {s,d,step,g,finish}=trip(P.newGame(),'D',{firstNet:true});
 const base=JSON.stringify(g);
 d.cast();R.watch(s,0);
 assert.equal(s.bag[0],1);
 for(let i=0;i<240;i++)step(1/60,{dx:.15,dy:1});
 const r=R.close(s,'live'),original=JSON.stringify(r),v=R.info(r);
 assert.equal(v.length,400);assert.equal(v.deep,s.maxDepth);assert.equal(v.caught,1);
 assert.equal(v.air,Math.ceil(s.oxygen));assert.deepEqual(v.fish,s.bag);
 assert.ok(R.marks(r)[0].kinds.some(([k])=>k===0));
 const before=JSON.stringify(s);
 for(let i=0;i<450;i++){const p=R.at(r,i);R.anchor(r,i);R.nearest(r,p.x,p.y);R.marks(r)}
 assert.equal(JSON.stringify(s),before);assert.equal(JSON.stringify(r),original);assert.equal(JSON.stringify(g),base);
 const next=finish();assert.equal(next.traces.D.reason,'back');assert.equal(next.caught[0],1);
 assert.deepEqual(P.readProgress(next),next)
});
test('三片海域分别保存，进水立即离开时保留前一条，旧档没有回放也能继续',()=>{
 let g=runs.after.load(8,P);const old=structuredClone(g);delete old.traces;assert.deepEqual(P.readProgress(old),g);
 for(const z of ['D','B','C']){
  const {step,finish}=trip(g,z);
  for(let i=0;i<150;i++)step(.03,{dy:1});
  const next=finish();assert.equal(next.traces[z].day,g.day);
  for(const prev in g.traces)assert.deepEqual(g.traces[prev],next.traces[prev]);
  g=next
 }
 const empty=trip(g,'C').finish();assert.deepEqual(empty.traces,g.traces);
 const more=trip(g,'C');more.step(3.4);const next=more.finish();
 assert.notDeepEqual(next.traces.C,g.traces.C);assert.deepEqual(next.traces.D,g.traces.D);assert.deepEqual(next.traces.B,g.traces.B)
});
test('点击折线中段插入航迹时刻，交叉点选最后一次经过，落点不携带掉落物',()=>{
 const r={points:[[0,100,200,1000],[210,300,400,985],[440,500,200,972],[840,100,600,952]],events:[[1,4,1],[2,0,1]]};
 const t=R.nearest(r,200,300);assert.equal(t,105);assert.equal(R.at(r,t).x,200);
 assert.equal(R.nearest(r,300,400),640);assert.equal(R.at(r,640).y,400);
 assert.equal(R.at(r,-10).t,0);assert.equal(R.at(r,2000).t,840);
 const p=R.anchor(r,640);assert.equal(p.depth,16);assert.equal(p.range,5);assert.equal(p.ref,undefined);
 assert.deepEqual(R.collect(r.events,1).slice(0,5),[0,0,0,0,1])
});
test('长达 142 秒的舒缓模式耗尽氧气后也能重载，轨迹保持有限大小',()=>{
 const {s,d,g,step,finish}=trip(runs.after.load(8,P),'C',{relaxed:true,level:1});
 for(let i=0;i<8540;i++)step(1/60,{dx:Math.sin(i/31),dy:Math.sin(i/60)});
 assert.equal(s.oxygen,0);assert.equal(Math.round(d.elapsed),142);
 const next=finish('oxygen'),r=next.traces.C,v=R.info(r);assert.equal(v.length,14200);
 assert.equal(v.air,0);assert.equal(v.loss,0);assert.equal(v.deep,s.maxDepth);
 assert.ok(r.points.length<=470);assert.ok(Buffer.byteLength(JSON.stringify(r))<13000);
 assert.ok(Buffer.byteLength(JSON.stringify(next))<B.singleLimit);
 assert.deepEqual(B.decode(JSON.stringify(next)).value,next);assert.equal(g.visits+1,next.visits)
});
test('临时返航只保留本区的真实渔获与垃圾，禁止将其他海域行程带入',()=>{
 const a=trip(runs.after.load(8,P),'B');a.step(3.3,{dy:1});const base=a.finish();
 const {s,g,finish,step}=trip(base,'C');
 step(.6,{dx:-1});s.bag[0]=1;s.xp+=2;step(.5,{dy:1});
 const next=finish('pending'),data=new Map();
 const db=Archives.create({key:'log',backend:()=>({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}),parse:P.readProgress});
 assert.equal(db.auto(g),true);assert.ok(db.reserve(g,next,'C'));assert.deepEqual(db.pending(g).next,next);
 for(const edit of [r=>delete r.B,r=>r.C.events.pop(),r=>r.C.reason='back',r=>r.C.day--]){
  const n=structuredClone(next);edit(n.traces);
  assert.equal(db.reserve(g,n,'C'),false);assert.deepEqual(db.pending(g).next,next)
 }
});
test('拒收越界的时间、地标、氧气、鱼种和虚假解救，损坏的进度不顶替原记录',()=>{
 const {s,step,finish}=trip(P.newGame());
 step(1,{dy:1});s.bag[0]=1;step(.5);const next=finish();
 for(const change of [r=>r.points[0][1]=0,r=>r.points[1][2]=9000,r=>r.points[1][0]=0,r=>r.points[1][3]=1001,
  r=>r.points.push([15000,90,99,0]),r=>r.events.push([0,3,18]),r=>r.events.push([2,9,1]),
  r=>r.events[0][0]=-1,r=>r.events[0][1]='foo',r=>r.events[0][2]=30,r=>r.reason='live',r=>r.day=99,
  r=>r.points=Array(666).fill(r.points[0])]){
  const g=structuredClone(next);change(g.traces.D);assert.throws(()=>P.readProgress(g),/航迹/)
 }
 const c=structuredClone(next);c.traces.C=c.traces.D;
 assert.throws(()=>P.readProgress(c),/航迹/);
 assert.deepEqual(P.readProgress(next),next)
});
test('再访使用正常游速，常见帧率和方向下可以靠近落点，归零不再自行游动',()=>{
 for(const fps of [15,30,60,90])for(const [x,y] of [[289,217],[400,580],[40,1045],[612,64],[528,925]]){
  const {s,step}=trip(runs.after.load(8,P),'B');
  const p=R.anchor({points:[[0,x,y,1000]]},0);
  let motion;
  for(let i=0;i<fps*13;i++){
   motion=N.steering(s,p);if(!motion)break;step(1/fps,motion)
  }
  assert.ok(!motion);for(let i=0;i<fps;i++)step(1/fps);
  assert.ok(N.dist(s,p)<9,JSON.stringify({x,y,fps,dist:N.dist(s,p)}));
  assert.equal(P.total(s.bag),0);assert.ok(s.oxygen<100)
 }
});
