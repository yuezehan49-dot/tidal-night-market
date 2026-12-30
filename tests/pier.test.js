'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const N=require('../navigation.js'),Pier=require('../pier.js'),P=require('../model.js');
global.window={};require('../dive.js');
const first=opts=>window.createDive({zone:'D',capacity:4,arrive:true,firstNet:true,...opts});
test('下梯镜头从栈桥连到水下，不扣氧气，移动、收网或减少动效都可以立刻入水',()=>{
 let before=Pier.animation(Pier.duration);assert.ok(before.walking&&before.cam<0);
 const d=first(),s=d.state;
 for(let i=0;i<100;i++){
  d.update(Pier.duration/100);
  const frame=Pier.animation(s.entering);
  assert.ok(frame.cam>=before.cam&&frame.head>=before.head);
  assert.ok(!s.atPier);assert.ok(s.oxygen>99.999);before=frame
 }
 assert.equal(before.cam,0);assert.equal(before.head,s.worldY);assert.equal(before.walking,false);
 d.update(1);assert.ok(s.oxygen<99);
 for(const mode of ['tap','move','cast','switch','mark','map','steady']){
  const c=first({steady:mode==='steady'});
  if(mode==='tap')c.update(.02,{target:{x:360,y:170}});
  if(mode==='move')c.update(.02,{dy:1});
  if(mode==='cast')assert.ok(c.cast());
  if(mode==='switch')c.switchWeapon();
  if(mode==='mark')c.mark(1);
  if(mode==='map')c.skipEntry();
  assert.equal(c.state.entering,0,mode)
 }
});
test('出生点停留五秒内，标准和舒缓的第一网稳定只得一尾银鳞，照价出售可接请面',()=>{
 for(const relaxed of [false,true])for(let i=0;i<60;i++){
  const d=first({relaxed}),s=d.state;
  d.update(Pier.duration+4.99*i/59);
  assert.equal(s.near,0);assert.ok(d.cast());assert.deepEqual(s.bag,[1,0,0,0]);
  d.update(.61);assert.equal(s.xp,2);
  const g=P.newGame();P.settle(g,s);assert.equal(P.sell(g,0),12);assert.equal(g.sold,1);
  assert.equal(g.firstFish,0);assert.equal(P.total(g.stock),0)
 }
});
test('木梯位置、导航停下的位置与点击命中一致，只有旧街有梯子',()=>{
 for(const hz of [15,30,60,120])for(const tap of [false,true]){
  let exits=0;
  const d=first({steady:true,onExit:()=>exits++}),s=d.state;
  if(tap){d.update(.1,{target:{x:281,y:64}});d.update(1)}
  else{
   d.update(3.1,{dy:1});
   for(let j=0;j<7*hz;j++){
    const input=N.steering(s,s.pier);if(!input)break;
    d.update(1/hz,input)
   }
   d.update(.5,{stop:true})
  }
  assert.equal(s.atPier,true);assert.equal(Pier.near(s),true);assert.equal(exits,0);
  d.update(.6,{dx:1});assert.equal(s.atPier,false)
 }
 for(const zone of ['B','C']){
  const d=first({zone});d.update(1,{dy:-1});
  assert.equal(d.state.entering,0);assert.equal(d.state.pier,null);assert.equal(d.state.atPier,false)
 }
});
test('挂灯次日才出现海龟和领路银鱼，签收后航向与鱼阵同时结束',()=>{
 for(const day of [4,5,7])for(const lit of [0,4])for(const letter of [true,false])for(const zone of ['D','B','C']){
  const g=Object.assign(P.newGame(),{gift:'skipped',day,lit,letter,king:true});
  const post=N.people(g,{cargo:[],zone}).find(p=>p.k==='turtle');
  assert.equal(!!post,zone==='D'&&lit===4&&day>4&&!letter);
  const d=window.createDive({zone,post});d.update(1);
  const school=d.survey().fish.filter(f=>f.lampIndex!=null);
  assert.equal(school.length,post?8:0);
  if(post){
   assert.ok(school.every(f=>!f.first&&f.id===0&&f.x>290&&f.y<post.y));
   assert.equal(school[5].lampIndex,5);assert.ok(school[5].x>school[6].x&&school[5].y>school[7].y)
  }
  d.endTrail();assert.equal(d.state.post,null);assert.ok(d.survey().fish.every(f=>f.lampIndex==null))
 }
});
test('领路银鳞来自当趟海域，可用渔网捕捞。散开、重开潜点图都不增减渔获',()=>{
 const d=window.createDive({zone:'D',post:{x:458,y:376},xp:0,capacity:8});
 d.update(.06);const before=d.survey().fish;
 assert.equal(before.length,41);assert.equal(before.filter(f=>f.id===0).length,11);
 assert.ok(d.cast());const caught=P.total(d.state.bag);
 assert.ok(before.some(f=>f.caught&&f.lampIndex!=null));assert.ok(caught>0);
 d.endTrail();d.update(1);
 assert.equal(d.survey().fish.length+caught,41);assert.equal(P.total(d.state.bag),caught);
 d.endTrail();assert.equal(d.survey().fish.length+caught,41)
});
