'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),S=require('../signature'),Y=require('../revival'),D=require('../deepCatch'),B=require('../fishBook'),R=require('../ingredientRoute'),H=require('./revivalFixture');
const start=(order=[1,4,5,3,0,2],at='H04')=>{
 const g=H.get('#play='+at);
 if(!Y.started(g))assert.ok(Y.join(g));
 assert.ok(S.change(g,order));
 return g
};
function take(run){
 function until(fn){for(let i=0;!fn()&&i<900;i++)run.step(1/60);assert.ok(fn())}
 until(run.ready);assert.ok(run.prime());until(()=>Math.abs(run.s.aim.cursor-run.s.aim.center)<.012);
 assert.ok(run.release());return run.s.catch.at(-1).id
}
test('整单和指定菜都能调换共用鱼。预览不入箱、不改航次、不解锁图鉴',()=>{
 const g=start(),before=S.plan(g);
 H.chase(g,15);
 const original=JSON.stringify(g),r=R.review(g,1),v=r.list.find(v=>v.id===0);
 assert.equal(r.focus,1);assert.equal(r.p.rows[0].item.id,15);assert.equal(r.p.rows[1].item,null);
 assert.equal(v.can,true);assert.deepEqual([v.slot,v.assigned,v.swap],[1,0,true]);
 assert.ok(r.list.every(v=>[0,4,13,15].includes(v.id)));assert.equal(JSON.stringify(g),original);
 H.chase(g,v.id);
 const a=S.plan(g);
 assert.deepEqual(a.rows.slice(0,2).map(q=>q.item.id),[0,15]);
 assert.equal(R.review(g,1).focus,-1);
 assert.deepEqual(R.difference(before,a),{before:6,added:2,filled:[0,1],left:[2,3,4,5],kept:2,total:6,ready:0});
 assert.deepEqual(H.roundTrip(g),g)
});
test('只在指定水层的实际鱼群标可追。满月、换日、装备和空菜单分别核算',()=>{
 const g=start([3,0]);
 assert.ok(R.review(g,0).list.every(v=>v.stage==='later'&&v.wait===2&&!v.can));
 P.evening(g,'night');
 assert.deepEqual(R.review(g,0).list.filter(v=>v.can).map(v=>v.id),[14,23]);
 P.sleep(g);
 assert.ok(R.review(g,0).list.every(v=>!v.can&&v.when.day===21&&v.when.period==='night'));
 const early={...g,route:null,xp:0,fishBook:{...g.fishBook,suit:0}};
 assert.ok(R.review(early).list.every(v=>v.stage==='locked'&&!v.can));
 early.fishBook.suit=3;assert.ok(R.review(early).list.some(v=>v.can));
 S.change(g,[]);assert.deepEqual(R.review(g).list,[]);assert.deepEqual(H.roundTrip(g),g)
});
test('三次手动捕捞六份。首趟与中途换目标、跟游、补单和实际掌勺连续结算',()=>{
 const g=start();const initial=g.coins;
 for(const [id,number] of [[15,1],[0,2],[23,3]]){
  if(id===23)P.evening(g,'night');
  const view=R.review(g),v=view.list.find(x=>x.id===id);assert.ok(v?.can);
  const run=D.begin(g,v.layer,{focus:id});assert.equal(run.s.target.id,id);
  for(let i=0;i<number;i++){
   const t=R.track(g,run.alive());let f=run.s.target;
   if(i){
    assert.ok(run.cycle(1));run.pause(true);assert.equal(R.closest(run,t.hints),null);
    run.pause(false);f=R.closest(run,t.hints);assert.ok(f);assert.ok(run.pick(f))
   }
   const hit=t.hints.get(f.id);assert.ok(hit);assert.equal(take(run),f.id);
   const after=R.track(g,run.alive());
   assert.ok(S.plan(g).rows[hit.slot].item);
   assert.equal(R.difference(t.p,after.p).added,1);
   assert.ok([...after.hints.keys()].every(k=>run.alive().some(f=>f.id===k)));
   assert.deepEqual(H.roundTrip(g),g)
  }
  run.stop();assert.equal(R.difference(view.p,S.plan(g)).added,number)
 }
 assert.equal(R.review(g).list.length,0);assert.equal(S.plan(g).ready,0);
 assert.ok(Y.restock(g,S.plan(g)));assert.equal(S.plan(g).ready,6);assert.equal(g.coins,initial-59);
 const ticket=Y.order(g,1,S.plan(g).rows[0].item),cash=Y.finish(g,P,ticket,3,'light');
 assert.ok(cash);assert.equal(g.coins,initial-59+cash.earned);assert.equal(S.plan(g).ready,5);
 assert.deepEqual(H.roundTrip(g),g)
});
test('鲜箱最后一格自动返航。只卖一尾余货后能补上第六份，六份受保护',()=>{
 const g=start(Array(6).fill(4),'H02');
 assert.equal(R.review(g).cap,1);
 assert.equal(S.plan(g).fishGap,2);
 for(const n of [1,0]){
  assert.ok(R.review(g).list[0].can);
  const d=D.begin(g,1,{focus:15});assert.equal(take(d),15);assert.equal(d.s.done,'鲜箱已满');
  const {p,here,list,cap}=R.review(g);assert.equal(p.fishGap,n);assert.equal(here,0);assert.equal(cap,0);
  assert.ok(list.every(v=>!v.can));assert.equal(D.begin(g,1),null);
  assert.equal(B.sell(g,[p.rows[0].item]),false);
  if(n)assert.ok(B.sell(g,[p.loose[0]]));
  assert.deepEqual(H.roundTrip(g),g)
 }
 assert.equal(R.review(g).list.length,0)
});
test('288 组备菜单逐个试放全部 32 种鱼，核对补单选项及实际可追鱼群',()=>{
 let seed=41255;
 const pick=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n};
 const choices=[...new Set(S.dishes.flatMap(d=>d.ids))],base=start();
 for(let i=0;i<288;i++){
  const g={...base,day:14+pick(14),period:B.periods[pick(3)],
   revival:{...base.revival,stock:[pick(4),pick(4),pick(4)],prep:Array.from({length:1+pick(6)},()=>pick(6))},
   fishBook:{...base.fishBook,trips:pick(75),box:Array.from({length:pick(13)},(_,at)=>{
    const id=choices[pick(choices.length)];return {id,at,cm:B.list[id].hi}
   })}};
  const view=R.review(g),expect=[];
  for(const f of B.list){
   const extra={id:f.id,cm:f.lo,at:B.now(g)},after=S.plan({...g,fishBook:{...g.fishBook,box:[...g.fishBook.box,extra]}});
   if(after.kept>view.p.kept)expect.push(f.id)
  }
  assert.deepEqual(view.list.map(q=>q.id).sort((a,b)=>a-b),expect);
  for(const q of view.list){
   const trip=D.preview(g,q.layer).group.filter(f=>f.id===q.id);
   assert.equal(q.can,!!trip.length);assert.equal(q.count,trip.length);
   assert.equal(view.p.rows[q.slot].item,null)
  }
  for(const q of view.p.rows.filter(q=>!q.item)){
   const specific=R.review(g,q.slot);assert.ok(specific.list.length);
   assert.ok(specific.list.every(v=>expect.includes(v.id)))
  }
 }
});
