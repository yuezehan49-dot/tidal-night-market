'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),F=require('../fittings'),L=require('../ledger'),runs=require('./runs');
const day=n=>runs.load(n,P);
const all=n=>[n,n,n,n];
const sets=Array.from({length:256},(_,i)=>all(0).map((_,r)=>(i>>(r*2))&3));
test('四处各四式，共 256 种混搭，价格与账页完全相符，收过钱才改变持有和展示',()=>{
 const initial=day(6),before=structuredClone(initial);
 assert.deepEqual([1,2,3].map(i=>F.quote(initial,all(i)).cost),[138,185,237]);
 for(const set of sets){
  const g=structuredClone(initial),q=F.quote(g,set);
  assert.deepEqual(g,before);
  const bill=set.reduce((sum,n,r)=>sum+F.racks[r][2][n],0);
  assert.equal(q.cost,bill);assert.equal(q.left,g.coins-bill);assert.equal(q.afford,true);
  assert.equal(q.changed.length,set.filter(Boolean).length);
  const paid=F.apply(g,set,q.cost);
  if(bill)assert.deepEqual(paid,q);else assert.equal(paid,false);
  assert.equal(g.coins,q.left);assert.deepEqual(g.fittings.arranged,set);
  assert.deepEqual(g.fittings.owned,set.map(n=>1|1<<n));
  assert.equal(L.report(g)[0].money.fittings,bill);assert.equal(L.weekly(g).coins,q.left);
  assert.deepEqual(P.readProgress(g),g);
  const restore={...g,ledger:before.ledger,fittings:before.fittings,coins:before.coins};
  assert.deepEqual(restore,before)
 }
});
test('买过的可随意反复换，正好够钱也可买，重载不重复记账',()=>{
 let g=day(6);const start=g.coins;
 for(const n of [1,2,3]){const set=all(n);assert(F.apply(g,set,F.quote(g,set).cost));g=P.readProgress(g)}
 assert.equal(g.coins,start-560);assert.deepEqual(g.fittings.owned,all(15));
 const frozen=structuredClone(g.ledger);
 for(const set of sets){
  const q=F.quote(g,set);assert.equal(q.cost,0);assert.equal(q.buys.length,0);
  assert.equal(!!F.apply(g,set,0),!!q.changed.length);assert.deepEqual(g.fittings.arranged,set);
  assert.deepEqual(g.ledger,frozen);assert.equal(g.coins,start-560)
 }
 const solo=day(1);solo.coins=138;solo.ledger=null;
 const selected=all(1);assert(F.apply(solo,selected,138));selected.fill(2);
 assert.deepEqual(solo.fittings.arranged,all(1));assert.equal(solo.coins,0);
 assert.equal(L.report(solo)[0].begin,138);assert.deepEqual(P.readProgress(solo),solo)
});
test('没开店、没做过菜、预算不足、改价或参数损坏时不扣钱、不改装',()=>{
 for(const g of [P.newGame(),day(0)]){
  const before=structuredClone(g);assert.equal(F.quote(g,all(1)),null);
  assert.equal(F.apply(g,all(1),138),false);assert.deepEqual(g,before)
 }
 const g=day(1),before=structuredClone(g),q=F.quote(g,all(3));
 assert(!q.afford);assert.equal(q.left,-93);assert.equal(F.apply(g,all(3),q.cost),false);
 for(const fake of [undefined,137,139,'138',null,0,NaN])assert.equal(F.apply(g,all(1),fake),false);
 for(const set of [null,{},[],[1,1,1],all(4),all(-1),all(0.1),all('1'),Array(4),[1,1,1,1,1]]){
  assert.equal(F.quote(g,set),null);assert.equal(F.apply(g,set,0),false)
 }
 assert.deepEqual(g,before)
});
test('旧档照原样营业，装饰栏和账本兼容，导入不允许穿戴未拥有的部件',()=>{
 const initial=day(6),g=structuredClone(initial);
 delete g.fittings;for(const row of g.ledger)delete row.money.fittings;
 assert.deepEqual(P.readProgress(g),initial);
 for(const entry of [null,{}, {arranged:all(2),owned:all(1)},{arranged:all(0),owned:all(31)},
    {arranged:all(0),owned:all(2)},{arranged:all(0),owned:all('15')},{arranged:all(0),owned:[1,1,1]},
    {arranged:[0,0,3.2,0],owned:all(15)}]){
  assert.throws(()=>P.readProgress({...initial,fittings:entry}),/装饰/)
 }
 assert.throws(()=>P.readProgress({...P.newGame(),fittings:{arranged:all(1),owned:all(3)}}),/装饰/);
 const independent=P.readProgress(initial);
 independent.fittings.owned.fill(15);assert.deepEqual(initial.fittings,F.fresh())
});
