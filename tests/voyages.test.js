'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../model.js');
const V=require('../voyages.js');
const episodes=require('../episodes.js');
const reload=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
require('./checkpoints.js');
const trial=i=>TideReview.make(i,P);

test('旧存档无委托字段也能继续；不认识的回信、日期、选项和追踪目标拒绝载入',()=>{
 const old=trial(5);delete old.jobs;
 assert.deepEqual(reload(old),trial(5));
 const g=trial(10);V.take(g,'A1',0);
 for(const ev of [{stage:'done',pick:2,day:1},{stage:'taken',day:1,pick:-1},{stage:'hidden',pick:0,day:2},{stage:'done',pick:1,day:10}]){
  const st=structuredClone(g);st.jobs.events.A1=ev;assert.throws(()=>reload(st))
 }
 const bad=structuredClone(g);bad.jobs.pin='D3';assert.throws(()=>reload(bad));
 const fake=structuredClone(g);fake.jobs.events.X1=fake.jobs.events.A1;assert.throws(()=>reload(fake));
 const cash=structuredClone(g);cash.jobs.events.D1={stage:'ready',day:1,pick:0};assert.throws(()=>reload(cash));
 assert.deepEqual(reload(g),g)
});
test('主线在三次节点逐步开放夜市委托，拒接无惩罚，前三段全部跳过也能自由选归宿',()=>{
 for(const [i,count] of [[0,0],[1,1],[3,2],[4,2],[5,3],[9,3]]){
  const g=trial(i);
  assert.equal(V.badges(g).offer,count);assert.equal(V.priority(g).length,count);
  for(const route of ['A','B','C'])assert.equal(V.status(g,route+'1'),'locked');
 }
 const g=trial(9);assert.equal(V.take(g,'C1',1),false);
 for(const k of ['B','C','A']){
  const stock=structuredClone(g.stock),day=g.day,coins=g.coins;
  assert.equal(P.finish(g,k),true);
  assert.equal(V.status(g,k+'1'),'offer');assert.equal(V.status(g,k+'2'),'locked');
  assert.equal(V.take(g,k+'1',0),true);assert.equal(g.day,day);assert.equal(g.coins,coins);assert.deepEqual(g.stock,stock)
 }
 assert.deepEqual(g.endings,['B','C','A']);assert.equal(Object.keys(g.jobs.events).length,3);
});
test('必须持有所需鱼货；交付前卖鱼会恢复缺货，不会凭空结算',()=>{
 let g=trial(10);assert.equal(V.take(g,'D1',2),false);assert.equal(V.take(g,'D1',0),true);assert.equal(V.status(g,'D1'),'ready');
 P.sell(g,0,true);assert.equal(V.status(g,'D1'),'taken');assert.equal(V.deliver(g,'D1'),null);
 g.stock[0]=1;const value=g.coins;const line=V.deliver(g,'D1');
 assert.ok(line);assert.equal(g.coins,value+28);assert.equal(g.stock[0],0);assert.equal(V.deliver(g,'D1'),null)
});
test('七项水下目标彼此分区，未返港不写领取，禁止跨任务误交和重复入袋',()=>{
 let g=trial(10);
 for(const id of ['D3','B1','C1','A1'])V.take(g,id,1);
 assert.equal(V.targets(g).length,3);
 for(const k of ['D','B','C']){
  const targets=V.targets(g,[],k);assert.equal(targets.length,1);
  const o=targets[0];assert.equal(o.job,k+(k==='D'?'3':'1'));assert.equal(o.y,60+o.depth*21);
  assert.deepEqual(V.targets(g,[o.job],k),[]);
  assert.equal(V.mark(g,o.job,'kitchen',0),false);assert.equal(V.status(reload(g),o.job),'taken');
  assert.equal(V.mark(g,o.job,'dive'),true);assert.equal(V.mark(g,o.job,'dive'),false);
  assert.equal(V.targets(g,[],k).length,0)
 }
 assert.equal(V.mark(g,'A1','dive'),false);assert.equal(V.mark(g,'A1','kitchen',1),false);
 assert.equal(V.mark(g,'A1','kitchen',0),true);assert.equal(V.badges(g).ready,4);
 assert.equal(V.ids.filter(id=>V.entries[id].target).length,7);
});
test('十二个事件两条分支均能读档、收款、次日拆信、回看，每条只结算一次',()=>{
 for(const pick of [0,1]){
  let g=trial(10);const end=g.endings.slice();
  for(const id of V.ids){
   const q=V.entries[id];assert.ok(episodes.entries[id]);assert.equal(V.status(g,id),'offer');
   assert.ok(V.take(g,id,pick));assert.equal(V.take(g,id,1-pick),false);g=reload(g);
   if(q.target){assert.equal(V.status(g,id),'taken');assert.ok(V.mark(g,id,'dive'))}
   if(q.dish!=null){
    const before=P.total(g.stock),used=P.fishFor(g,q.dish);
    const plate=P.serve(g,q.dish,used,3,'light','light');assert.ok(plate);assert.equal(P.total(g.stock),before-1);
    assert.ok(V.mark(g,id,'kitchen',q.dish));assert.equal(V.mark(g,id,'kitchen',q.dish),false)
   }
   g=reload(g);assert.equal(V.status(g,id),'ready');
   const coins=g.coins,n=P.total(g.stock);assert.deepEqual(V.deliver(g,id),q.options[pick].finish);
   assert.equal(P.total(g.stock),n-(q.n||0));assert.equal(g.coins,coins+q.fee);
   assert.equal(V.letter(g,id),null);assert.equal(V.status(g,id),'done');
   assert.equal(V.deliver(g,id),null);assert.equal(g.coins,coins+q.fee);
   g=reload(g);P.sleep(g);g=reload(g);assert.equal(V.status(g,id),'mail');assert.equal(V.priority(g)[0],id);
   assert.deepEqual(V.letter(g,id),q.options[pick].next);assert.equal(V.letter(g,id),null);g=reload(g);
   assert.equal(V.sequence(g,id).length,5);assert.equal(V.sequence(g,id).at(-1)[1],q.options[pick].next[1]);
   assert.equal(V.status(g,id),'read');assert.equal(V.take(g,id,pick),false);
   assert.deepEqual(g.endings,end);assert.equal(g.route,'A')
  }
  assert.equal(V.badges(g).read,12);assert.equal(V.badges(g).locked,0);
 }
});
test('全部 4096 种组合都保留三条归宿，不串台词，未读回信持续保留',()=>{
 const g=trial(10);
 for(const id of V.ids)g.jobs.events[id]={day:g.day-1,stage:'read',pick:0};
 for(let bits=0;bits<4096;bits++){
  V.ids.forEach((id,j)=>g.jobs.events[id].pick=(bits>>j)&1);
  const copy=V.read(g.jobs,g.day);const saved={...g,jobs:copy};
  for(const id of V.ids){
   const pick=copy.events[id].pick,txt=V.sequence(saved,id);
   assert.deepEqual(txt.at(-1),V.entries[id].options[pick].next);
   assert.notDeepEqual(txt.at(-1),V.entries[id].options[1-pick].next)
  }
  for(const route of ['A','B','C'])assert.equal(P.finish(saved,route),true)
 }
 const letters=trial(11);P.sleep(letters);P.sleep(letters);assert.equal(V.badges(reload(letters)).mail,4);
});

