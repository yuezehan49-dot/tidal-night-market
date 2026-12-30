'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),R=require('../rush'),C=require('../counter'),V=require('../voyages'),A=require('../agenda');
require('./checkpoints');
const fresh=()=>P.readProgress(TideReview.make(16,P));
const meals=[0,1,2,3,4,5].map((dish,i)=>({dish,fish:[0,1,2,3,0,1][i]}));
const save=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
const copy=v=>structuredClone(v);
function deliver(service,pot=0){
 const slot=service.state.stoves[pot];
 if(slot.order.fav==='spicy')service.season(pot);
 assert.equal(service.use(pot).type,'started');
 service.update(slot.order.seconds*.65*service.state.pace);
 const paid=service.use(pot);assert.equal(paid.good,true);
 return paid
}
function* permutations(arr){
 if(!arr.length)yield [];
 else for(const item of arr){
  for(const rest of permutations(arr.filter(v=>v!==item)))yield [item,...rest]
 }
}
test('无现货也能预排，菜单目测菜价、卖价与四种鱼的缺口，不扣库存或发钱',()=>{
 const g=fresh();g.stock=[0,0,0,0];
 const before=copy(g),queue=copy(meals),plan=R.schedule(g,P,queue);
 assert.deepEqual(plan.used,[2,2,1,1]);assert.deepEqual(plan.used,plan.missing);
 assert.equal(plan.price,292);assert.equal(plan.sale,120);assert.equal(plan.ready,false);
 assert.equal(R.schedule(g,P,[{dish:0,fish:3}]).price-P.price[3],-9);
 assert.deepEqual(g,before);assert.ok(R.reserve(g,P,queue));queue[0].dish=4;
 assert.equal(g.rush.queue[0].dish,0);assert.deepEqual({...g,rush:before.rush},before);
 assert.equal(R.create(g,P,{scheduled:true}),null);assert.deepEqual(C.demand(g),plan.used);
 assert.deepEqual(C.pierPlan(g,P).items.map(q=>q.left),plan.missing);
 assert.equal(A.list(g,P).groups.now.filter(q=>q.kind==='supper').length,1);
 assert.equal(A.list(g,P).groups.now.at(-1).badge,'缺 6 尾');assert.deepEqual(save(g),g);
 assert.equal(R.reserve(g,P,[]),true);assert.deepEqual(g,before)
});
test('六桌 720 种菜序，逐份双灶先上右桌再上左桌，指定鱼只减一次，未上桌保留原客人',()=>{
 let total=0;
 for(const menu of permutations(meals)){
  const g=fresh(),cash=g.coins;
  assert.ok(R.reserve(g,P,menu));
  const list=R.schedule(g,P),guests=g.rush.queue.slice(),source=list.orders.map(q=>q.client);
  assert.equal(new Set(source).size,6);
  const r=R.create(g,P,{scheduled:true,relaxed:total%2===0});
  for(const pot of [1,0,1,0,1,0]){
   const old=g.stock.slice();
   const bill=deliver(r,pot),seat=bill.order.id-1;guests.splice(guests.indexOf(guests.find(q=>q.guest===bill.order.guest)),1);
   old[menu[seat].fish]--;assert.deepEqual(g.stock,old);
   assert.deepEqual(g.rush.queue||[],guests);
   assert.equal(bill.order.client,source[seat]);assert.equal(bill.order.fav,list.orders[seat].fav)
  }
  assert.equal(r.state.ended,true);assert.equal(r.state.earned,g.coins-cash);assert.equal(g.rush.completed,1);
  assert.deepEqual(g.rush.menu,menu.map(q=>q.dish));assert.deepEqual(g.stock,[0,0,0,0]);assert.equal(R.create(g,P,{scheduled:true}),null);
  assert.deepEqual(save(g),g);total++
 }
 assert.equal(total,720)
});
test('中途关火跨天再接单，单双灶之间保持同一桌的口味，补单不虚增完整场次',()=>{
 let g=fresh();
 R.reserve(g,P,meals.slice(0,3));
 const initial=R.schedule(g,P),before=g.coins;let r=R.create(g,P,{scheduled:true});
 const first=deliver(r,1);r.close();assert.equal(r.use(0),null);
 g=save(g);P.sleep(g);g=save(g);
 const remaining=R.schedule(g,P);
 assert.deepEqual(remaining.orders.map(q=>[q.client,q.fav,q.fish]),[0,2].map(i=>{const q=initial.orders[i];return [q.client,q.fav,q.fish]}));
 const next=R.create(g,P,{scheduled:true});const second=deliver(next,1);next.close();g=save(g);
 const last=R.create(g,P,{scheduled:true});
 assert.equal(last.state.stoves[1],null);assert.equal(last.use(1),null);
 const third=deliver(last);last.close();
 assert.equal(P.total(g.stock),3);assert.equal(g.rush.completed,0);assert.equal(g.rush.served,3);
 assert.equal(first.earned+first.tip+second.earned+second.tip+third.earned+third.tip,g.coins-before);
 assert.equal(g.rush.queue,undefined);assert.equal(A.list(g,P).groups.now.some(q=>q.kind==='supper'),false);
 assert.deepEqual(save(g),g)
});

test('按单留鱼保护备货单，出售余货后 66 枚入账，家中指定食材仍可上齐',()=>{
 const g=fresh();R.reserve(g,P,meals.slice(0,3));
 assert.deepEqual(C.demand(g),[1,1,1,0]);
 assert.deepEqual(C.plan(g,'orders'),[1,1,0,1]);
 assert.equal(C.ticket(g,P)(C.plan(g,'orders')).income,66);assert.equal(g.coins,206);
 assert.deepEqual(C.pantry(g).extra,[0,0,0,0]);assert.equal(C.ingredient(g,2).held,true);
 assert.deepEqual(C.spent(g,g.rush.queue,'rush'),[0,0,0,0]);
 const r=R.create(g,P,{scheduled:true});assert.ok(r);
 deliver(r,0);deliver(r,1);deliver(r,0);
 assert.equal(P.total(g.stock),0);assert.deepEqual(C.demand(g),[0,0,0,0]);assert.deepEqual(save(g),g)
});
test('预排与其他留鱼合并，去掉双灶不会删委托，阿涛只补浅海鱼种',()=>{
 const g=TideReview.make(10,P);g.stock=[1,1,1,0];g.crew=true;g.crewOrder=4;
 V.take(g,'D2',0);V.take(g,'A1',1);
 for(const [key,fish] of [['A',1],['D2',2],['A1',0]])assert.ok(C.reserve(g,P,key,fish));
 const prep=copy(g.prep);
 assert.ok(R.reserve(g,P,meals.slice(0,3)));
 assert.deepEqual(C.demand(g),[2,2,2,0]);
 assert.deepEqual(C.spent(g,g.rush.queue,'rush'),[1,1,1,0]);
 assert.equal(A.list(g,P).groups.now.at(-1).badge,'另有预订');
 const q=P.chooseCrew(g);
 assert.deepEqual(q.missing,[1,1,1,0]);assert.deepEqual(q.fish,[2,1,0,0]);assert.deepEqual(q.left,[0,0,1,0]);
 P.dispatchCrew(g);
 const m=C.supplies(g,P,{capacity:8,bag:[0,0,0,0],xp:g.xp,x:286,worldY:144},[]);
 assert.equal(m.need,6);assert.equal(m.left,1);assert.deepEqual(m.items.map(i=>i.left),[0,0,1,0]);
 assert.ok(R.reserve(g,P,[]));assert.deepEqual(g.prep,prep);assert.deepEqual(C.demand(g),[1,1,1,0]);assert.deepEqual(P.crewManifest(g),[2,1,0,0]);
 assert.deepEqual(save(g),g)
});
test('预排菜、鱼种、客人和开灶互斥条件都校验。重复点击旧票据不能消费新菜单',()=>{
 const g=fresh();
 for(const bad of [null,{},Array(7).fill({dish:0,fish:0}),[{dish:2,fish:1}],[{dish:0,fish:-1}],
   [{dish:8,fish:1}],[{dish:1,fish:1,guest:6}],[{dish:2,fish:2,guest:2},{dish:0,fish:3,guest:2}]]){
  assert.equal(R.reserve(g,P,bad),false);const v=copy(g);v.rush.queue=bad;assert.throws(()=>save(v))
 }
 assert.equal(R.reserve(TideReview.make(10,P),P,meals),false);
 assert.equal(R.reserve(P.newGame(),P,meals),false);
 R.reserve(g,P,meals.slice(0,3));
 assert.equal(R.create(g,P,{scheduled:true,seats:[0,1]}),null);
 assert.equal(R.create(g,P,{scheduled:true,dishes:[0,1]}),null);
 assert.equal(R.create(g,P,{scheduled:true,pool:g.stock.slice()}),null);
 const old=R.create(g,P,{scheduled:true});old.use(0);old.update(3);
 R.reserve(g,P,meals.slice(0,2));const snap=copy(g);
 assert.equal(old.use(0),null);assert.deepEqual(g,snap);
 const current=R.schedule(g,P,[...g.rush.queue,meals[4],meals[2],meals[3],meals[5]]);
 assert.equal(new Set(current.orders.map(q=>q.guest)).size,6)
});
