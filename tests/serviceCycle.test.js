'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),Y=require('../revival'),S=require('../signature'),B=require('../marketBuzz'),E=require('./entry'),H=require('./revivalFixture');
const slip=require('../mealReceipt');
const stage=()=>H.get('#play=H10');
test('九十个旧入口可从无研发字段迁入，菜价、任务、鱼货和金额不变',()=>{
 for(const {hash} of E.list(P)){
  const g=H.get(hash),v=structuredClone(g);delete v.revival.study;delete v.revival.fixed;
  const next=H.roundTrip(v);assert.deepEqual(next,g,hash);
  assert.deepEqual(B.board(g,true),B.board(next,true))
 }
});
test('白天研发两阶，黄昏进货，晚市收款一次，次日保留改良和真实口碑',()=>{
 const g=stage(),before=P.menuPrice(g,0),r=g.revival,herbs=r.stock[0],day=g.day;
 const q=Y.research(g,0);
 assert.ok(Y.improve(g,q));assert.ok(!Y.improve(g,q));assert.equal(P.menuPrice(g,0),before+4);
 assert.ok(Y.improve(g,Y.research(g,0)));assert.equal(r.stock[0],herbs-3);assert.ok(!Y.improve(g,Y.research(g,0)));
 assert.equal(P.menuPrice(g,0),before+8);const quote=P.dishQuote(g,0,3,true);
 P.evening(g);assert.equal(g.period,'dusk');const delivered=g.crewCount;
 assert.ok(!P.evening(g));assert.equal(g.crewCount,delivered);
 const wallet=g.coins,qty=Y.score(g).total;
 const bill=P.serve(g,0,0,3,'light','light');assert.equal(g.coins-wallet,quote.earned);
 assert.equal(slip.single(bill,{dish:0,fish:0}).summary.money.study,8);
 assert.equal(g.period,'night');assert.equal(Y.score(g).total,qty+1);
 assert.ok(!Y.improve(g,Y.research(g,1)));P.sleep(g);
 const next=H.roundTrip(g);assert.equal(next.day,day+1);assert.equal(next.period,'day');
 assert.equal(Y.researched(next,0),8);assert.ok(!Y.improve(next,q))
});
test('招牌菜研发不挪用订单，改良小票、鲜鱼报价、实际账本一致',()=>{
 const g=stage(),r=g.revival;
 assert.ok(S.add(g,0));assert.equal(S.plan(g).free[1],0);
 assert.ok(!Y.improve(g,Y.research(g,6)));assert.ok(S.remove(g,0));
 const item=Y.usable(g,0)[0],before=Y.quote(g,0,item,3,'light');
 assert.ok(Y.improve(g,Y.research(g,6)));assert.ok(Y.buy(g,1));
 const q=Y.quote(g,0,item,3,'light');assert.equal(q.earned,before.earned+4);
 const ticket=Y.order(g,0,item),money=g.coins;
 assert.equal(Y.finish(g,P,ticket,3,'light').earned,q.earned);
 assert.equal(g.coins-money,q.earned);assert.ok(!Y.finish(g,P,ticket,3,'light'));
 assert.deepEqual(H.roundTrip(g),g)
});
test('研发要求真实出餐与原料，无效菜号、伪造等级或库存不平不能越级',()=>{
 const g=stage();assert.equal(Y.research(g,12),null);assert.ok(!Y.improve(g,{id:0,day:g.day,stage:1}));
 const h=structuredClone(g);h.revival.study[0]=1;assert.throws(()=>H.roundTrip(h));
 h.revival.study[0]=3;assert.throws(()=>H.roundTrip(h));h.revival.study=[0];assert.throws(()=>H.roundTrip(h));
 const first=H.get('#play=C01');assert.ok(!Y.improve(first,Y.research(first,0)));
 const h4=H.get('#play=H04');assert.equal(Y.research(h4,6).reason,'再做 1 份');assert.ok(!Y.improve(h4,Y.research(h4,6)))
});
test('开垦后每道菜各自定价，固定价按两星收款，真实评价和小票不变形',()=>{
 for(const quality of [1,2,3]){
  const g=stage(),others=B.board(g).slice(1),q=P.dishQuote(g,0,2,true);
  const stars=Y.score(g).stars,cash=g.coins;
  assert.ok(Y.setFixed(g,0,true,g.day));assert.ok(!Y.setFixed(g,0,true,g.day));
  assert.deepEqual(B.board(g).slice(1),others);
  const bill=P.serve(g,0,0,quality,'light','light');
  assert.equal(g.coins-cash,q.earned);assert.equal(bill.earned,q.earned);
  assert.equal(Y.score(g).stars,stars+quality);
  const receipt=slip.single(bill,{dish:0,fish:0});assert.equal(receipt.summary.money.flat,6);
  assert.equal(receipt.summary.money.heat,0);assert.equal(receipt.summary.amount,q.earned);
  assert.ok(!Y.setFixed(g,0,false,g.day));assert.ok(Y.fixed(H.roundTrip(g),0));
  P.sleep(g);assert.ok(Y.setFixed(g,0,false,g.day));assert.equal(P.dishQuote(g,0,3,true).heat,12)
 }
});
test('双灶六道固定定价实收与汇总、星数、研发加成一致',()=>{
 const g=stage();for(let i=0;i<6;i++)assert.ok(Y.setFixed(g,i,true,g.day));
 assert.ok(Y.improve(g,Y.research(g,0)));const stars=g.stars,before=g.coins;
 const state=H.six(g),receipt=slip.shift(state);
 assert.equal(g.stars,stars+18);assert.equal(receipt.summary.money.flat,36);assert.equal(receipt.summary.money.heat,0);
 assert.equal(receipt.summary.money.study,receipt.items.filter(q=>q.dish===0).length*4);
 assert.equal(g.coins-before,receipt.summary.amount);assert.deepEqual(H.roundTrip(g),g)
});
test('满月双倍只翻菜价，调价前的备菜凭据失效，研发与固定价各加一次',()=>{
 const g=stage();assert.ok(Y.festival(g));
 const item=Y.usable(g,3)[0],old=Y.order(g,3,item),low=Y.quote(g,3,item,1,'light');assert.ok(old);
 assert.ok(Y.setFixed(g,9,true,g.day));assert.ok(!Y.finish(g,P,old,1,'light'));
 assert.ok(Y.improve(g,Y.research(g,9)));const amount=B.board(g,true)[3].amount;
 const before=g.coins,bill=Y.finish(g,P,Y.order(g,3,item),1,'light');
 assert.equal(bill.earned,low.earned+10);assert.equal(amount,bill.earned);assert.equal(g.coins-before,bill.earned);
 assert.equal(bill.quality,1);assert.deepEqual(H.roundTrip(g),g)
});
test('定价拒绝未开垦、跨日、无效菜号或伪造价格，调价不动钱和鱼',()=>{
 const h=H.get();assert.ok(!Y.setFixed(h,2,true,h.day));
 const g=H.start(),before=structuredClone(g);
 for(const id of [null,12,-1,8.5,'6'])assert.ok(!Y.setFixed(g,id,true,g.day));
 assert.ok(!Y.setFixed(g,1,true,g.day-1));assert.ok(!Y.setFixed(g,1,6,g.day));
 P.evening(g);assert.ok(Y.setFixed(g,1,true,g.day));assert.ok(Y.setFixed(g,1,false,g.day));
 P.evening(before);assert.deepEqual(g,before);
 for(const ids of [[0,0],[12],[true],[-1],6]){g.revival.fixed=ids;assert.throws(()=>H.roundTrip(g))}
});
