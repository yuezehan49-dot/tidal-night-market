'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),Ledger=require('../ledger'),Rush=require('../rush'),M=require('../manual');
global.window=globalThis;global.TideNav=require('../navigation');require('../dive');
require('./checkpoints');

test('手册九页，标题与水下、灶台、救援、航线会找到合适的说明',()=>{
 assert.equal(M.pages.length,9);
 assert.equal(new Set(M.pages.map(p=>p.id)).size,9);
 for(const p of M.pages){assert.equal(M.lookup(p.id),p);assert.equal(p.lines.length,6)}
 assert.equal(M.lookup('no').id,'first');
 const g=TideReview.make(16,P),before=structuredClone(g);
 for(const [mode,live,expected]of [['title',null,'first'],['dive',{},'dive'],['dive',{depth:21},'reef'],['dive',{depth:35,guard:{}},'fight'],['dive',{hand:{}},'net'],['boss',{},'fight'],['harbor',null,'after'],['sail',null,'after']]){
  assert.equal(M.current(mode,g,live),expected)
 }
 assert.equal(M.current('harbor',P.newGame(),null),'first');
 assert.deepEqual(g,before)
});

test('练习双灶有独立的两条鱼和客单，多次端菜和提前收摊不写主游戏',()=>{
 const g=TideReview.make(16,P),before=structuredClone(g);
 for(const relaxed of [false,true]){
  const r=M.pans(P,Ledger,Rush,relaxed);
  assert.deepEqual(r.state.orders.map(o=>o.fav),['light','spicy']);
  assert(r.season(1));r.use(0);r.use(1);
  r.pause(true);r.update(7);assert.equal(r.state.time,0);
  r.pause(false);r.update(3.6*r.state.pace);
  for(const i of [0,1])assert(r.use(i).good);
  assert.equal(r.state.pairs,1);assert.equal(r.state.receipts.length,2);
  const q=M.pans(P,Ledger,Rush,relaxed);assert.equal(q.state.receipts.length,0);q.close();assert.equal(q.use(0),null)
 }
 assert.deepEqual(before,g)
});

test('浅海练习一次只能结算一网，暂停时鱼群、氧气、网口和按键保持不变',()=>{
 for(const id of ['dive','net'])for(const relaxed of [false,true])for(const dt of [1/144,1/60,.075]){
  const n=M.water(id,null,relaxed,true),s=n.s;
  assert(!n.result);assert.equal(s.oxygen,100);
  if(id==='net'){
   n.click(338,133);n.fire();
   for(let i=0;i<4/dt&&!s.hand?.glow;i++)n.step(dt);
   assert(s.hand?.glow)
  }
  n.pause(true);const before=structuredClone(s);n.click(651,212);n.fire();n.step(.32,{dx:1,dy:-1});assert.deepEqual(s,before);
  assert(n.hint().includes('暂停'));n.pause(false);n.fire();
  for(let i=0;i<3/dt&&!n.result;i++)n.step(dt);
  assert(n.result?.count>=1);assert(n.result.bag[0]>=1);assert(n.result.xp>=2);assert(!n.result.expired);
  const end=structuredClone(n.result);n.fire();n.step(.18);assert.deepEqual(n.result,end)
 }
});

test('练习可自行移动、点鱼追踪，空网和耗尽氧气正常离开',()=>{
 const a=M.water('dive');a.step(.1,{dx:1});assert(a.s.x>286);
 a.click(338,133);assert.equal(a.s.mark?.id,0);
 const b=M.water('net');b.click(285,278);assert(b.s.hand.y>270);
 const c=M.water('dive');for(let i=0;i<120&&!c.result;i++)c.step(1);
 assert.equal(c.result.expired,true);assert.equal(c.result.count,0);
 assert.throws(()=>M.water('fake'))
});
