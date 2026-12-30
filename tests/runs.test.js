'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const P=require('../model'),L=require('../ledger'),N=require('../neighbors'),Snapshots=require('./runs');
const at=i=>Snapshots.load(i,P);
test('九个实机节点可在新版本接手，每次重开独立，旧档兼容',()=>{
 assert.equal(Snapshots.list.length,9);
 for(const [i,s] of Snapshots.list.entries()){
  const source=at(i),clone=at(i);
  assert.deepEqual(P.readProgress(source),source);
  assert.equal(source.day,s.day);assert.equal(source.coins,s.coins);assert.equal(P.total(source.stock),s.stock);
  assert.equal(source.pending.length,0);
  source.stock[0]=9000;source.neighbors.choices={};source.coast.D.fixed.length=0;source.photos.length=0;
  assert.deepEqual(at(i),clone)
 }
 for(const bad of [-1,9,0.5,'0'])assert.throws(()=>at(bad));
 assert(!fs.readFileSync(require.resolve('./runs'),'utf8').match(/https?:|\/Users\/|tide\.qa/))
});
test('邮路从先修摊到通关续玩，前七处实测记录保持同一条时间线',()=>{
 const snapshots=Array.from({length:7},(_,i)=>at(i));
 assert.deepEqual(snapshots.map(g=>g.day),[1,2,3,4,5,6,6]);
 assert.deepEqual(snapshots.map(g=>g.coins),[0,144,509,509,509,509,957]);
 assert.deepEqual(snapshots.map(g=>Object.keys(g.neighbors.choices).length),[2,6,10,12,12,15,15]);
 assert.deepEqual(snapshots.map(g=>g.photos.length),[1,1,3,4,5,5,5]);
 const [first,family,before,dock,feast,dawn,last]=snapshots;
 assert.equal(first.firstBuild,'shop');assert.equal(family.family,'');assert.equal(before.gift,'sent');
 assert(dock.elite&&dock.rescued&&dock.buckle&&dock.traced&&!dock.heart);
 assert(feast.trial&&feast.heart&&!feast.feast&&!feast.route);
 assert.deepEqual(dawn.endings,['B']);assert.deepEqual(last.endings,['B']);
 assert.equal(last.paper.B.best,14);assert.equal(last.paper.B.count,1);assert.equal(last.rush.served,9);
 for(const [i,g] of snapshots.entries()){
  const prev=snapshots[i-1],w=L.weekly(g);
  assert.equal(w.coins,g.coins);assert.deepEqual(w.stock,g.stock);
  if(prev){
    for(const k of ['xp','served','sold','visits','crewCount','clean'])assert(g[k]>=prev[k]);
    for(const id of Object.keys(prev.neighbors.choices))assert.deepEqual(g.neighbors.choices[id],prev.neighbors.choices[id])
  }
 }
 for(const k of N.ids)assert(last.neighbors.choices[k])
});
test('无刺豚、无雇员、未替父子送饭的实机旅程照样可以留店与继续经营',()=>{
 const initial=at(7),night=at(8);
 for(const g of [initial,night]){
  assert.equal(g.firstBuild,'home');assert.equal(g.gift,'skipped');
  assert(g.rescued&&g.trial&&!g.elite&&!g.crew);assert.deepEqual(g.endings,['A']);
  assert.equal(g.route,'A')
 }
 assert.equal(initial.paper.A.count,0);assert.equal(night.paper.A.count,1);assert(night.coins>initial.coins)
})
