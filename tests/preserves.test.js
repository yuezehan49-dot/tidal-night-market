'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const H=require('./revivalFixture'),P=require('../model'),Y=require('../revival'),J=require('../preserves'),S=require('../signature');
const C=require('../shallow'),L=require('../ledger'),A=require('../archives'),Landing=require('../landing');
global.window={};require('../dive');require('../story');
const load=H.roundTrip;
function make(){
 const g=H.start();
 for(let i=0;i<3;i++){a.ok(Y.buy(g,i));a.ok(Y.buy(g,i));a.ok(J.start(g,i));a.ok(!J.start(g,i));a.ok(!J.collect(g,i))}
 return load(g)
}
test('工作台加工保护备菜单，原料守恒，1–2 天的时长可跨档且不能重复收取',()=>{
 const g=make();P.sleep(g);a.ok(J.collect(g,0));a.ok(!J.collect(g,0));
 a.equal(J.info(g,1).left,1);a.ok(!J.collect(g,2));const h=load(g);P.sleep(h);
 for(const i of [1,2]){a.ok(J.collect(h,i));a.equal(J.info(h,i).stock,1)}
 load(h);
 for(const bad of [x=>x.stock++,x=>x.day=h.day+1,x=>x.used=-1,x=>x.used=.5,x=>x.day=h.day-1]){
  const v=structuredClone(h);bad(v.revival.preserves[0]);a.throws(()=>load(v))
 }
 const p=H.start();a.ok(Y.buy(p,0));a.ok(Y.buy(p,0));a.ok(S.add(p,1));a.equal(J.info(p,0).free,1);
 const old=structuredClone(p);a.ok(!J.start(p,0));a.deepEqual(p,old)
});
test('节庆挂灯、报价、收款与账本同源，取消不耗酱料，原票不能再用',()=>{
 const g=make();while(g.day<28)P.sleep(g);
 for(const i of [0,1,2]){a.ok(J.collect(g,i));a.ok(Y.buy(g,i))}
 a.equal(J.topping(g,4),null);a.ok(Y.festival(g));a.equal(J.topping(g,2),null);
 for(const [i,id,bonus] of [[4,15,38],[3,14,12]]){
  const x=H.chase(g,id),flavor=Y.dishes[i].fav,before=structuredClone(g);
  const order=Y.order(g,i,x),quote=Y.quote(g,i,x,2,flavor);
  a.ok(order);a.equal(quote.topping.price,bonus);a.deepEqual(g,before);
  a.equal(Y.finish(g,P,order,0,flavor),null);a.deepEqual(g,before);
  const cash=g.coins,prior=L.open(g).money.signature;
  const sale=Y.finish(g,P,order,2,flavor);
  a.equal(sale.earned,quote.earned);a.equal(g.coins-cash,quote.earned);
  a.equal(L.open(g).money.signature-prior,sale.earned);
  a.equal(Y.estimate(g,i,quote.tag,2,flavor).earned+bonus,sale.earned);
  a.equal(Y.finish(g,P,order,2,flavor),null);load(g)
 }
 a.deepEqual(g.revival.preserves.map(q=>q.used),[1,1,1])
});
test('阿涛深海配鱼声望四级，当前在途锁定，第三尾按订单补缺，变更不动本趟',()=>{
 const low=H.start();if(!low.crew)a.ok(P.build(low,'crew'));
 a.match(C.denied(low,5),/声望 4 级/);a.ok(!C.change(low,5));a.equal(P.chooseCrew(low,5),null);
 a.throws(()=>load({...low,crewOrder:5}));
 const g=H.get('#play=H10'),orig=P.crewManifest(g);a.ok(C.change(g,5));a.deepEqual(P.crewManifest(g),orig);
 a.deepEqual(C.choose(g,[0,0,0,99]).fish,[0,0,1,2]);a.deepEqual(C.choose(g,[0,0,99,0]).fish,[0,0,2,1]);
 P.sleep(g);const cargo=P.crewManifest(g);a.ok([5,6].includes(g.crewCatch));a.equal(P.total(cargo),3);
 a.ok(C.change(g,1));a.deepEqual(P.crewManifest(load(g)),cargo);
 const old=g.stock.slice();P.evening(g);a.deepEqual(g.stock,old.map((n,i)=>n+cargo[i]));a.ok(!P.evening(g));load(g)
});
test('深海配鱼、临时返航与整档恢复一致，不会在回港时丢货或重复增加',()=>{
 const g=H.get('#play=H10');C.change(g,5);P.sleep(g);
 const map=new Map(),db=A.create({key:'test',parse:P.readProgress,backend:()=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)})});
 a.ok(db.auto(g));const s=window.createDive({zone:'D',coast:require('../coast').survey(g,'D'),capacity:P.capacity(g),clean:g.clean,waste:g.waste,xp:g.xp,chest:g.chest,hasLamp:g.lamp,elite:g.elite,rescued:g.rescued,ultimate:g.heart}).state;
 s.cargo=[];s.bag[0]++;s.xp+=2;
 const {next}=Landing.prepare(g,s,true,window.TideStory);
 a.ok(db.reserve(g,next,'D'));a.deepEqual(db.pending(g).next,load(next));a.equal(next.crewCount-g.crewCount,3)
});
