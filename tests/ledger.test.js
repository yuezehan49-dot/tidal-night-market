'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),X=require('../ledger'),T=require('../counter'),R=require('../regulars'),V=require('../voyages'),L=require('../living'),H=require('../loft'),Rush=require('../rush');
require('./checkpoints');
const start=n=>P.readProgress(TideReview.make(n,P));
function catchTrip(g,bag){
 P.settle(g,{xp:g.xp+P.total(bag)*2,bag,waste:g.waste||[],trash:0,zone:'D',coast:{fixed:g.waste,taken:[]}});P.evening(g)
}
function check(g){
 const previous=JSON.stringify(g);
 const week=X.weekly(g);
 assert.equal(week.coins,g.coins);assert.deepEqual(week.stock,g.stock);
 let current=g.coins,stock=g.stock;
 for(const item of week.history){
  assert.equal(item.coins,current);assert.equal(item.begin+item.gain-item.cost,current);
  assert.deepEqual(item.stock,stock);
  for(let i=0;i<4;i++){assert.equal(item.before[i]+X.delta(item,i),stock[i]);assert.ok(item.before[i]>=0)}
  assert.equal(item.quantities.cook,item.sold+item.gifts);
  assert.equal(item.money.meal,P.total(item.takings));
  assert.equal(item.money.sale,P.total(item.fish.sold.map((n,i)=>P.price[i]*n)));
  current=item.begin;stock=item.before
 }
 assert.equal(JSON.stringify(g),previous);
 assert.equal(week.begin,current);assert.deepEqual(week.before,stock);
 assert.deepEqual(X.weekly(P.readProgress(JSON.parse(previous))),week)
}
test('账本兼容旧档，不按老板已有的钱、鱼和招待次数编造流水',()=>{
 const g=start(10);delete g.ledger;
 const old=P.readProgress(g),week=X.weekly(old);assert.deepEqual(week.before,g.stock);
 assert.equal(week.begin,g.coins);assert.equal(week.net,0);assert.equal(week.history.length,1);
 assert.equal(X.report(old)[0].served,0);check(old)
});
test('初次供货、同种全卖、留鱼和自选分鱼都按实际鱼价结一次，预览不动账',()=>{
 const g=P.newGame();catchTrip(g,[2,1,1,0]);
 const before=JSON.stringify(g);assert.equal(P.splitSale(g),null);assert.equal(JSON.stringify(g),before);
 P.sell(g,0);const one=JSON.stringify(g);
 const receipt=T.ticket(g,P);T.quote(g,P,[0,1,0,0]);P.splitSale(g);assert.equal(JSON.stringify(g),one);
 receipt([0,1,0,0]);assert.equal(receipt([0,0,1,0]),null);
 P.splitSale(g,true);
 const row=X.report(g)[0];assert.equal(row.money.sale,54);assert.equal(g.sold,3);assert.deepEqual(row.before,[0,0,0,0]);assert.deepEqual(g.stock,[1,0,0,0]);check(g)
});
test('双灶六桌实收、连单小费、修屋雇人及夜里交鱼的开账和结余精确衔接',()=>{
 const g=start(9);P.finish(g,'A');P.sleep(g);
 assert.equal(g.coins,140);P.sell(g,0);P.build(g,'home');
 const rush=Rush.create(g,P,{count:6});
 for(let i=0;i<3;i++){
  for(const k of [0,1]){const {order:o}=rush.use(k);if(o.fav==='spicy')rush.season(k)}
  for(let n=0;n<34;n++)rush.update(.1);
  for(const k of [0,1])assert.equal(rush.use(k).type,'served')
 }
 const d=X.report(g)[0];assert.deepEqual(d.plates,[3,3,0,0,0,0]);
 assert.equal(d.money.rush,58);assert.equal(d.money.meal,321);assert.equal(d.coins,495);
 assert.equal(d.money.rush,rush.state.tips);assert.equal(d.money.meal+d.money.rush,rush.state.earned);
 assert.equal(d.net,12+rush.state.earned-36);P.build(g,'crew');P.crewSchedule(g,true);P.sleep(g);
 const [today,last]=X.report(g);assert.equal(last.money.crew,58);assert.equal(last.cost,94);assert.equal(last.quantities.crew,3);
 assert.equal(today.begin,last.coins);assert.deepEqual(last.stock,today.before);assert.equal(P.total(today.before),8);check(g)
});
test('折饭自带食材、赠餐和放鱼入缸分别核算，赠餐和折饭不收钱',()=>{
 const g=start(3);g.ginger=true;
 assert.ok(P.build(g,'home',true));assert.ok(H.buy(g,'tank'));assert.ok(H.fish(g,1,true));
 P.serve(g,4,0,3,'spicy','light',true);assert.ok(P.serveRoof(g,3,'spicy'));
 let d=X.report(g)[0];assert.equal(d.money.home,16);assert.equal(d.money.room,54);
 assert.equal(d.gifts,1);assert.equal(d.barter,1);assert.equal(d.sold,0);
 assert.equal(d.quantities.cook,1);assert.equal(d.quantities.toTank,1);assert.equal(d.gain,0);
 P.sleep(g);assert.ok(H.fish(g,1,false));d=X.report(g)[0];assert.equal(d.quantities.fromTank,1);assert.equal(d.net,0);check(g)
});
test('交鱼委托、每日差事、熟客与重跑不串账或重付',()=>{
 const g=start(10);assert.ok(V.take(g,'D1',0));assert.ok(V.deliver(g,'D1'));assert.equal(V.deliver(g,'D1'),null);
 const a=L.finish(g,'B',9);assert.equal(L.finish(g,'B',14).payment,0);
 const o=R.serve(g,P,0,0,0,3,'light');assert.ok(o.earned>0);
 let d=X.report(g)[0];assert.equal(d.money.job,V.entries.D1.fee);assert.equal(d.quantities.job,1);assert.equal(d.money.daily,a.payment);
 P.sleep(g);const req=R.get(g,0);assert.ok(req?.stocked);
 const again=R.serve(g,P,0,req.dish,req.fish,3,'light',req.day);assert.ok(again?.tip);
 d=X.report(g)[0];assert.equal(d.money.loyal,again.tip);assert.equal(d.gain,again.earned);check(g)
});
test('持续经营 31 天只保留最近七个游戏日，周汇总与每一天的原始余额逐项相符',()=>{
 const g=start(10),balances=[];
 for(let i=0;i<31;i++){
  const open=g.coins,startStock=g.stock.slice();
  catchTrip(g,[1,i%2,i%3,0]);
  P.sell(g,0);if(i%2)P.serve(g,1,1,1+i%3,i%3?'light':'spicy','spicy');
  if(i%4)L.finish(g,'C',4+i%11);
  balances.push([open,g.coins,startStock,g.stock.slice()]);
  const week=X.weekly(g),subset=balances.slice(-7);
  assert.equal(week.history.length,Math.min(i+1,7));
  assert.deepEqual(week.history.map(d=>[d.begin,d.coins,d.before,d.stock]),subset.reverse());
  assert.equal(g.ledger.length,week.history.length);check(g);P.sleep(g)
 }
});
test('下潜暂存可核对本趟渔获和伙计送鱼，拒绝改写上趟的账目',()=>{
 const g=start(3);g.period='day';P.build(g,'crew');P.crewSchedule(g,true);
 const a=P.readProgress(g);catchTrip(g,[1,1,1,0]);assert.equal(g.crewCount,3);
 assert.ok(X.matchesLanding(a,g,[1,1,1,0],3));
 assert.ok(!X.matchesLanding(a,g,[1,1,0,0],3));
 P.sleep(g);assert.ok(X.matchesLanding(a,g,[1,1,1,0],3));
 g.ledger[1].money.crew=0;
 assert.ok(!X.matchesLanding(a,g,[1,1,1,0],3))
});
test('坏账档案在读入前拦截，包括数量不符、收支虚构、负库存、重复日期和超出窗口',()=>{
 const g=start(3);P.sell(g,0);P.sleep(g);P.serve(g,0,0,1,'spicy','spicy');
 for(const edit of [
  a=>a[0].money.meal++,a=>a[1].money.sale--,a=>a[0].fish.sea[0]+=999,
  a=>a[1].fish.cook=[],a=>a[1].day=a[0].day,a=>a[0].money.rush=999999,
  a=>a[1].fish.toTank[0]=-1,a=>a.push(...a,...a,...a)
 ]){
  const bad=JSON.parse(JSON.stringify(g));edit(bad.ledger);assert.throws(()=>P.readProgress(bad))
 }
 assert.throws(()=>X.cash(g,'any',1));assert.throws(()=>X.move(g,'cook',1,99));
 check(g)
});

test('摊位近七天菜钱按上菜日排列，只含家常与招牌，赏钱、委托与送饭不入列',()=>{
 const E=require('./entry');
 for(const {code} of E.list(P)){
  const g=E.at('#play='+code,P).record,old=structuredClone(g),days=X.plateDays(g);
  assert.ok(days.length>0&&days.length<=7);
  assert.equal(days.at(-1).day,g.day);
  days.forEach((l,i)=>{
   const row=g.ledger?.find(t=>t.day===l.day);
   assert.equal(l.day,g.day-days.length+i+1);
   assert.equal(l.total,row?P.total(row.takings)+row.money.signature:0);
   assert.equal(l.count,row?P.total(row.plates)+P.total(row.special):0)
  });
  assert.deepEqual(g,old)
 }
 const g=E.at('#play=H05',P).record;
 assert.deepEqual(X.plateDays(g).at(-1),{day:14,total:538,count:2});assert.equal(X.report(g)[0].gain,666)
})
