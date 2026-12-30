'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../model.js'),L=require('../living.js'),S=require('../channel.js'),news=require('../gazette.js');
require('./checkpoints.js');
const sample=()=>TideReview.make(10,P);
const read=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
function full(route,day,steady=false,dt=1/30){
 const outcomes=[],b=S.create({day,route,steady,onFinish:r=>outcomes.push(r)});
 const targets=b.state.course.filter(o=>o.type!=='rock');
 for(let i=0;i<40/dt&&b.state.active;i++){
  const p=targets.find(t=>t.x-b.state.distance+51>b.state.x);
  if(p)b.shift(p.lane);
  b.update(dt)
 }
 b.update(200);
 assert.equal(outcomes.length,1);assert.equal(outcomes[0].reason,'pier');
 assert.equal(outcomes[0].score,14);assert.equal(outcomes[0].hp,4);assert.equal(outcomes[0].maxCombo,14);
 assert.equal(b.state.progress,1)
}
test('两条航道每天固定，开慢船同样能全收集，不夸大显示帧率',()=>{
 for(const r of ['B','C'])for(const d of [1,9,10,29,102,307]){
  assert.deepEqual(S.layout(r,d),S.layout(r,d));assert.notDeepEqual(S.layout(r,d),S.layout(r,d+1));
  full(r,d,false,1/20);full(r,d,true,1/49);full(r,d,false,.075)
 }
});
test('触礁会返航；不同帧长下技能冷却、边界、离港结算都只执行一次',()=>{
 for(const route of ['B','C']){
  const outcomes=[],b=S.create({route,day:9,onFinish:r=>outcomes.push(r)});
  b.steer(-5);assert.equal(b.state.lane,0);b.point(336);assert.equal(b.state.lane,2);b.point(211);assert.equal(b.state.lane,1);
  b.update(NaN);b.update(-1);assert.equal(b.state.time,0);
  assert.equal(b.special(),true);assert.equal(b.special(),false);b.update(4.62);assert.equal(b.special(),true);
  const rocks=b.state.course.filter(o=>o.type==='rock');
  for(let i=0;i<2400&&b.state.active;i++){
   const p=rocks.find(t=>t.x-b.state.distance+40>b.state.x);
   if(p)b.shift(p.lane);
   b.update(.02)
  }
  b.update(600);assert.equal(outcomes.length,1);assert.equal(outcomes[0].reason,'hull');assert.equal(outcomes[0].hp,0);
  assert.equal(b.special(),false)
 }
});
test('拖网邻道回收，邮路护盾防止损伤，两种技能的作用相互独立',()=>{
 for(const route of ['B','C']){
  const b=S.create({route,day:9});b.shift(0);b.update(1.25);assert.ok(b.special());b.update(.74);
  assert.equal(b.state.score,route==='C'?1:0)
 }
 const postal=S.create({route:'B',day:2}),rock=postal.state.course.find(o=>o.type==='rock');
 postal.shift(rock.lane);postal.update(3.8);assert.ok(postal.special());postal.update(.8);assert.equal(postal.state.hp,4)
});
test('同日重复航行只刷新纪录；次日重置奖励，结局重选不挪动已经收取的款项',()=>{
 let g=sample();const startC=g.coins,clean=g.clean,sold=g.sold;
 assert.equal(L.finish(g,'C',3),null);assert.equal(L.finish(g,'A',4),null);assert.equal(L.finish(g,'B',15),null);
 assert.equal(L.finish(g,'C',4).payment,32);assert.equal(g.clean,clean+4);g=read(g);
 assert.equal(L.finish(g,'C',14).payment,0);assert.equal(g.clean,clean+4);assert.equal(g.paper.C.best,14);
 assert.equal(g.paper.C.last,4);assert.equal(g.paper.C.record,14);assert.equal(P.finish(g,'B'),true);
 assert.equal(L.finish(g,'B',8).payment,44);assert.equal(L.finish(g,'A',2).payment,18);
 assert.equal(g.coins,startC+32+44+18);assert.equal(g.sold,sold);
 for(const r of L.routes)assert.equal(L.paid(g,r),true);
 P.sleep(g);g=read(g);
 for(const r of L.routes)assert.equal(L.paid(g,r),false);
 assert.equal(L.finish(g,'C',12).payment,56);assert.equal(g.clean,clean+16);assert.equal(g.paper.C.count,2);
});
test('18 篇晚报可按归宿轮转；菜谱缺图纸时自动使用学过的菜，不引入结局条件',()=>{
 let g=sample();g.chest=false;
 const open=new Set();
 for(let i=0;i<18;i++){
  const {dish,client,role}=L.menu(g,P);assert.ok(P.recipes(g)[dish]);assert.notEqual(dish,2);assert.ok(client&&role);
  for(const k of L.routes){const a=L.finish(g,k,k==='A'?2:8);assert.ok(a);open.add(a.article.name);assert.deepEqual(L.news(g,k)[0],a.article)}
  P.sleep(g);g=read(g)
 }
 assert.equal(open.size,18);assert.equal(Object.keys(news).length,18);
 for(const k of L.routes)assert.equal(L.news(g,k).length,6);
 assert.equal(L.scoreDish(3,false),2);assert.equal(L.scoreDish(1,false),1);assert.equal(L.scoreDish(2,true),2)
});
test('未走到归宿时不能领取该差事，旧档补初始化，坏资料无法伪造日程',()=>{
 const g=TideReview.make(9,P);const blank=structuredClone(g);delete blank.paper;assert.deepEqual(read(blank),g);
 for(const k of L.routes)assert.equal(L.finish(g,k,2),null);
 assert.ok(P.finish(g,'B'));assert.equal(L.isOpen(g,'A'),false);assert.equal(L.isOpen(g,'B'),true);
 assert.ok(L.finish(g,'B',9));const copy=read(g);assert.deepEqual(copy,g);
 for(const patch of [{last:12},{record:17},{stars:4},{collected:-1},{count:500},{day:g.day+1},{best:'9'}]){
  const bad=structuredClone(g);Object.assign(bad.paper.B,patch);assert.throws(()=>read(bad))
 }
});

