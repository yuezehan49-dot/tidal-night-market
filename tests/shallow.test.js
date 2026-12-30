'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const P=require('../model.js'),S=require('../shallow.js'),C=require('../counter.js');
const R=require('../regulars.js'),V=require('../voyages.js');
require('./checkpoints.js');
const entry=(n=4)=>TideReview.make(n,P);
function morning(){
 const g=entry(16);g.stock=[3,2,2,2];
 V.take(g,'A1',0);P.serve(g,0,1,3,'light','light');V.mark(g,'A1','kitchen',0);V.deliver(g,'A1');
 for(const [id,dish,fish] of [[0,0,0],[1,0,1],[2,2,2],[3,3,3],[4,5,0]])R.serve(g,P,id,dish,fish,3,R.patrons[id].fav);
 P.sleep(g);V.letter(g,'A1');V.take(g,'A2',0);V.take(g,'D1',1);
 P.build(g,'crew');P.crewSchedule(g,true);P.evening(g);P.sell(g,1,true);
 return g
}
const copy=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
test('新雇伙计照旧两银一鲷，改配比只影响下一次出海，切换手动不刷货',()=>{
 for(let order=0;order<4;order++){
  const g=entry(),plain=structuredClone(g);
  assert.equal(S.change(g,order),false);assert.equal(P.chooseCrew(g,order),null);
  assert.deepEqual(g,plain);
  P.build(g,'crew');P.crewSchedule(g,true);
  assert.equal(S.change(g,order),order!==1);
  assert.equal(S.change(g,order),false);
  for(let i=0;i<8;i++)P.crewSchedule(g,i%2!==0);
  assert.deepEqual(P.crewManifest(g),[2,1,0,0]);
  assert.equal(P.dispatchCrew(g),false);
  assert.deepEqual(copy(g),g);
  const start=g.stock.slice();P.sleep(g);
  const cargo=[3-order,order,0,0];
  assert.deepEqual(P.crewManifest(g),cargo);
  assert.deepEqual(g.stock,start.map((n,i)=>n+[2,1,0,0][i]));
  P.crewSchedule(g,false);P.evening(g);P.evening(g);
  assert.equal(g.crewCount,6);assert.equal(P.crewManifest(g),null);
  assert.deepEqual(g.ledger[0].fish.crew,cargo);
  assert.deepEqual(g.caught,plain.caught);assert.deepEqual(copy(g),g);
  P.sleep(g);assert.ok(P.dispatchCrew(g));assert.deepEqual(P.crewManifest(g),cargo);
 }
});
test('按单补缺仅补两种浅海鱼，扣掉现有和在途后总能填满可补的份额',()=>{
 const g=entry();P.build(g,'crew');let seen=0;
 for(const carried of [null,0,1,2,3])for(let a=0;a<=6;a++)for(let b=0;b<=6;b++)for(let k=0;k<5;k++){
  g.crewAway=carried!==null;g.crewCatch=carried??1;g.stock=[k,3,1,0];
  const old=structuredClone(g),wanted=[a,b,8,4],q=S.choose(g,wanted,4);
  assert.equal(q.covered,Math.min(3,q.missing[0]+q.missing[1]));
  assert.equal(q.fish[0]+q.fish[1],3);assert.deepEqual(q.left.slice(2),[7,4]);
  if(!q.missing[0]&&!q.missing[1])assert.deepEqual(q.fish,[2,1,0,0]);
  assert.deepEqual(g,old);seen++
 }
 assert.equal(seen,1225)
});
test('五桌预约与两件委托，预告、下水和送达名单一致，傍晚原材料无缺口',()=>{
 const g=morning();assert.deepEqual(C.demand(g),[3,3,1,1]);
 assert.deepEqual(g.stock,[3,0,1,1]);assert.equal(C.pierPlan(g,P,true).left,2);
 assert.ok(S.change(g,4));const plan=C.pierPlan(g,P,true);
 assert.equal(plan.left,0);assert.deepEqual(plan.items.map(row=>row.arrival),[0,3,0,0]);
 P.sleep(g);assert.deepEqual(P.crewManifest(g),[0,3,0,0]);
 P.evening(g);assert.deepEqual(g.stock,C.demand(g));
 assert.equal(P.chooseCrew(g).n,1);
 const n=g.coins;assert.ok(V.deliver(g,'D1'));assert.ok(V.deliver(g,'A2'));
 assert.equal(g.coins,n+96);assert.deepEqual(g.stock,R.demand(g));
 for(const p of R.list(g))assert.ok(R.serve(g,P,p.id,p.dish,p.fish,3,p.client.fav,p.day));
 assert.deepEqual(g.stock,[0,0,0,0]);assert.deepEqual(copy(g),g)
});
test('过夜先收旧船，次晨按实有库存再配。四种旧船和五种新规则的备菜单只预览',()=>{
 for(let old=0;old<4;old++)for(let n=0;n<5;n++){
  const g=morning();P.sleep(g);g.crewCatch=old;g.period='night';S.change(g,n);
  const before=copy(g),q=C.pierPlan(g,P,true);assert.deepEqual(g,before);
  const oldStock=g.stock.slice();P.sleep(g);
  assert.deepEqual(g.stock,oldStock.map((v,i)=>v+q.items[i].before));
  assert.deepEqual(P.crewManifest(g),q.items.map(v=>v.arrival));
  P.evening(g);assert.deepEqual(g.stock,oldStock.map((v,i)=>v+q.items[i].arrival+q.items[i].before));
  assert.deepEqual(copy(g),g)
 }
});
test('没有配鱼字段的老档照旧，拒绝伪造配比、非法选项与未雇用却写入特殊鱼篓的存档',()=>{
 const g=entry();
 for(const k of ['crewOrder','crewCatch'])assert.throws(()=>copy({...g,[k]:0}));
 P.build(g,'crew');delete g.crewOrder;delete g.crewCatch;
 const loaded=copy(g);assert.deepEqual(P.crewManifest(loaded),[2,1,0,0]);
 for(const k of ['crewOrder','crewCatch'])for(const v of [-1,.5,5,'',null,'鲷鱼',[],{}])assert.throws(()=>copy({...loaded,[k]:v}));
 assert.throws(()=>copy({...loaded,crewCatch:4}));
 for(const v of [null,9,-1,'3'])assert.equal(S.change(loaded,v),false)
});
