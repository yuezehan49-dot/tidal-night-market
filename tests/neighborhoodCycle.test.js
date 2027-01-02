'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),F=require('../bonds'),Y=require('../revival'),S=require('../signature'),H=require('./revivalFixture');
const stage=()=>H.get('#play=H04');
test('每日拜访优先引导交往支线，问候二选一，结算后换人，雾夜条件仍保留',()=>{
 for(const index of [0,1]){
  const g=stage(),snapshot=structuredClone(g),day=g.day;
  assert.equal(F.visits(g)[0],4);assert.equal(F.relation(g,4).goal.type,'visit');
  assert.equal(F.relation(g,7),null);assert.equal(F.relation(g,11),null);assert.equal(F.relation(g,10),null);
  const q=F.greeting(g,4),next=F.preview(g,4,'greet');
  assert.equal(q.options.length,2);assert.equal(next.unlocked,true);assert.equal(next.goal.type,'time');
  assert.equal(F.answer(g,4,day-1,index),null);assert.deepEqual(g,snapshot);
  const response=F.answer(g,4,day,index);assert.equal(response[1],q.options[index].reply);
  assert.equal(F.answer(g,4,day,1-index),null);assert.equal(F.preview(g,4,'greet'),null);
  assert.ok(!F.visits(g).includes(4));assert.equal(F.relation(g,4).gap,1);
  assert.deepEqual(next.goal,F.goal(g,'keeper'));assert.ok(!F.advance(g,'keeper',0));
  P.sleep(g);assert.ok(F.visits(g).includes(4));P.evening(g,'night');
  assert.equal(F.goal(g,'keeper').type,'play');assert.deepEqual(H.roundTrip(g),g)
 }
});
test('赠礼预览不扣款，实际升好感只扣一次，档案与可解锁条件一致',()=>{
 const g=stage(),cash=g.coins,price=F.gifts(g,4)[0].price;
 const q=F.preview(g,4,'gift');assert.equal(q.lv,2);assert.ok(q.unlocked);assert.equal(g.coins,cash);
 assert.ok(F.give(g,4,0));assert.ok(!F.give(g,4,0));assert.equal(g.coins,cash-price);
 assert.equal(F.preview(g,4,'gift'),null);assert.equal(F.preview(g,4,'other'),null);
 assert.deepEqual(q.goal,F.goal(g,'keeper'));assert.equal(F.relation(g,4).lv,2);
 assert.ok(F.visits(g).includes(4));assert.deepEqual(H.roundTrip(g),g)
});
test('连续拜访后只在满级时揭示小秘密，预览与实际结果一致，读档不重置',()=>{
 const g=stage();
 for(let i=0;i<4;i++){
  if(i)P.sleep(g);
  assert.equal(F.relation(g,0).secret,false);
  const q=F.preview(g,0,'gift');assert.equal(q.newSecret,i===3);
  assert.ok(F.give(g,0,0));assert.equal(F.relation(g,0).lv,q.lv)
 }
 assert.equal(F.relation(H.roundTrip(g),0).secret,true);
 assert.equal(F.relation(g,0).gap,0)
});
test('双节挂灯和入夜各一次，夜鱼切换，收藏鱼不计入备菜，隔日自动关闭',()=>{
 const g=stage(),day=g.day;assert.equal(Y.fairNight(g,P,day),null);
 assert.ok(!Y.festival(g,day-1));assert.ok(Y.festival(g,day));assert.ok(!Y.festival(g,day));
 const cal=Y.calendar(g);assert.ok(cal.canWait);assert.deepEqual(cal.events.map(e=>e.today),[true,true]);
 assert.deepEqual(cal.events[0].fish.map(f=>f.now),[false,false]);
 const extra=cal.events[1].fish.find(f=>f.extra);assert.equal(extra.id,29);
 assert.ok(!Y.dishes[4].ids.includes(extra.id));assert.equal(Y.fairNight(g,P,day-1),null);
 assert.equal(Y.fairNight(g,P,day).delivery,true);const n=g.crewCount;
 assert.equal(Y.fairNight(g,P,day),null);assert.equal(g.crewCount,n);
 assert.deepEqual(Y.calendar(g).events[0].fish.map(f=>f.now),[true,true]);assert.equal(g.day,day);
 P.sleep(g);assert.deepEqual(Y.calendar(g).events.map(e=>e.date),[21,28]);
 assert.equal(Y.calendar(g).lit,false);assert.ok(!Y.festival(g));assert.deepEqual(H.roundTrip(g),g)
});
test('节庆备菜认真实预留，评鉴达标才发珍珠，双节进度相互独立',()=>{
 const g=stage(),r=g.revival;assert.ok(Y.festival(g));
 assert.ok(S.add(g,4));H.chase(g,15);assert.ok(Y.buy(g,1));
 assert.deepEqual(Y.calendar(g).events[1].missing,[2]);assert.ok(!Y.calendar(g).events[1].ready);
 assert.ok(Y.buy(g,2));assert.ok(Y.calendar(g).events[1].ready);
 const ticket=Y.order(g,4,Y.usable(g,4)[0]);assert.ok(ticket);
 assert.equal(Y.finish(g,P,ticket,2,'spicy').reward,0);
 assert.equal(Y.calendar(g).events[1].complete,false);assert.ok(Y.calendar(g).events[1].served);
 const parts=r.parts;assert.equal(H.serve(g,4,15).reward,128);
 assert.equal(H.serve(g,4,15).reward,0);assert.equal(r.parts,parts+3);assert.equal(r.pearls,1);
 assert.deepEqual(Y.calendar(g).events.map(f=>f.complete),[false,true]);
 H.serve(g,3,14);assert.deepEqual(Y.calendar(H.roundTrip(g)).events.map(f=>f.complete),[true,true])
});
test('下届满月保留两节回看，海王诞仍锁定，全员相识的零件奖励同日不重复',()=>{
 const g=H.get('#play=H10');assert.ok(Y.festival(g));
 const cal=Y.calendar(g);assert.equal(cal.friends,12);assert.equal(cal.favor,false);
 assert.deepEqual(cal.events.map(f=>[f.date,f.replay,f.complete]),[[21,true,false],[28,true,false]]);
 assert.ok(Y.access(g,4));P.evening(g);const n=g.crewCount;
 assert.ok(!Y.fairNight(g,P,g.day).delivery);assert.equal(g.crewCount,n);
 assert.equal(H.serve(g,3,14).favor,2);assert.equal(H.serve(g,3,14).favor,0);
 assert.equal(Y.calendar(H.roundTrip(g)).favor,true);P.sleep(g);assert.ok(!Y.calendar(g).favor)
});
