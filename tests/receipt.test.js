'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),N=require('../neighbors'),B=require('../pierBudget'),C=require('../counter');
const I=require('../interludes'),A=require('../acts'),S=require('../passage'),X=require('../archives'),T=require('../stovetop');
require('./checkpoints');
const read=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
const stage=n=>read(TideReview.make(n,P));
function trade(g,qty,id='shop',keep=true){
 const ticket=C.ticket(g,P),q=ticket(qty);
 a.ok(q);a.equal(ticket(qty),null);P.log(g,B.saleText(q.income));P.evening(g);
 if(N.receive(g))P.log(g,B.herbText);
 g.afterSale=B.remember(g,P,{id,keep},qty);return g
}
function first(gift=false){
 const g=stage(0);
 Object.assign(g,{visits:1,period:'dusk',stock:[4,1,0,0],said:['1.1','1.2']});
 P.sell(g,0);
 if(gift){N.award(g,'1A',0);P.sleep(g)}
 return trade(g,[3,0,0,0])
}
function check(g){
 const before=structuredClone(g);
 const bill=B.receipt(g,P),h=read(g);
 a.deepEqual(g,before);a.deepEqual(h.afterSale,g.afterSale);a.deepEqual(B.receipt(h,P),bill);
 a.deepEqual(h.stock,g.stock);a.equal(h.coins,g.coins);a.equal(h.sold,g.sold);a.equal(h.revenue,g.revenue);
 a.deepEqual(h.ledger,g.ledger);a.deepEqual(h.journal,g.journal);a.deepEqual(read(h),h);
 return bill
}
test('面摊交货单 · 从教学、案板、掌勺、幕间到单据只接同一笔交易',()=>{
 for(const gift of [false,true]){
  const g=first(gift);
  for(const step of ['lesson','board','learned']){
   g.passage=S.at(step);
   if(step==='board')g.passage.practice=T.practice(0,2);
   const bill=check(g);
   a.equal(bill.old,1);a.equal(bill.giftHerb,gift);a.equal(bill.money,36);a.equal(bill.units,3);a.equal(bill.goal.id,'shop');
   a.match(S.position(g,P),/偷师|煎鱼/)
  }
  g.said.push('1.3');a.ok(I.record(g,1,P.cost));g.passage=S.at('interlude',{n:1,page:1});check(g);
  g.passage=null;g.chapterShown=1;check(g);
  a.match(X.describe(g),/面摊交货 · 36 枚/);
  a.equal(g.coins,48);a.deepEqual(g.stock,[0,1,0,0]);a.equal(g.neighbors.herb,Number(gift));
  delete g.afterSale;a.ok(P.build(g,'shop'));a.equal(g.coins,0);a.equal(read(g).afterSale,undefined)
 }
});
test('精简教学及交货对白有自己的页码，单据不能抢先替代对白',()=>{
 const g=first();A.queue(g,{'1.3':[['你','练手']]},['1.3'],true);check(g);
 a.doesNotMatch(S.position(g,P),/面摊交货/);
 g.said.push('1.3');A.clearQueue(g);a.equal(check(g).money,36);
 for(const sellAll of [false,true]){
  const h=stage(3);h.period='day';
  const id=sellAll?'2.2-全卖':'2.2-留鱼';
  const qty=sellAll?h.stock.slice():[2,0,0,0];trade(h,qty,'tank',!sellAll);
  A.queue(h,{[id]:[['你','面摊']]},[id],false);
  a.equal(check(h).item.keep,!sellAll);
  a.throws(()=>read({...h,pending:[sellAll?'2.2-留鱼':'2.2-全卖']}));
  A.clearQueue(h);a.ok(S.position(h,P).includes('面摊交货'));check(h)
 }
});
test('雇伙计后同日先交货再卸货，卖光也能区分阿涛送来的三尾',()=>{
 for(const sellAll of [false,true]){
  const g=stage(3);g.period='day';a.ok(P.build(g,'crew'));
  const qty=sellAll?g.stock.slice():[2,0,0,0],n=P.total(g.stock),cash=g.coins;
  trade(g,qty,'tank');
  g.pending=[sellAll?'2.2-全卖':'2.2-留鱼'];
  const b=check(g);
  a.equal(b.delivered,true);a.equal(b.giftHerb,false);a.equal(b.old,4);
  a.equal(g.coins,cash+b.money);a.equal(g.crewCount,3);a.equal(P.total(g.stock),n-b.units+3);
  a.equal(P.evening(g),false);check(g)
 }
});
test('账目、当日、材料、场景和目标都能核对，旧存档没有单据仍可读',()=>{
 const g=first(true),p=g.afterSale;
 for(const f of [{day:1},{sold:5},{coins:12},{id:'crew'},{id:'constructor'},{keep:0},{qty:[0,0,0,0]},
  {qty:[3,0,1,0]},{qty:[2,0,0,0]},{qty:[3.1,0,0,0]},{qty:[]},{qty:[3,0,0,0,0]},{code:'move'}])
  a.throws(()=>read({...g,afterSale:{...p,...f}}));
 for(const f of [{journal:[]},{journal:g.journal.slice(0,1)},{period:'day'},{ledger:null},{afterSale:false},{afterSale:null},
  {pending:['2.3']},{passage:S.at('room')},{neighbors:{...g.neighbors,herb:0}}])a.throws(()=>read({...g,...f}));
 delete g.afterSale;a.equal(read(g).afterSale,undefined)
});
test('多次供货只复现最后一笔，拆分金额和今日累计分开',()=>{
 const g=stage(3);
 trade(g,[1,0,0,0],'home',false);const one=structuredClone(g.afterSale);
 a.equal(check(g).money,12);delete g.afterSale;
 trade(g,[2,1,0,0],'tank',true);
 a.equal(check(g).money,40);a.equal(g.ledger[0].money.sale,52);
 a.throws(()=>read({...g,afterSale:one}));a.equal(S.position(g,P),'面摊交货 · 40 枚')
});
