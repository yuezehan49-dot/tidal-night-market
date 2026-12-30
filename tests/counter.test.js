'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),V=require('../voyages'),R=require('../regulars'),C=require('../counter');
require('./checkpoints');
const sample=()=>TideReview.make(10,P);
const save=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
const val=a=>a.reduce((sum,n,i)=>sum+n*P.price[i],0);
test('按单留鱼合并木匠和五位熟客，留存六尾后分别交货，最后库存归零',()=>{
 let g=sample();g.ginger=true;g.stock=[10,4,3,2];g.soup='spicy';g.soupVisit=true;
 for(let i=0;i<5;i++)R.serve(g,P,i,i===4?5:0,0,3,R.patrons[i].fav);
 P.sleep(g);g.stock=[4,2,1,1];V.take(g,'D1',0);
 const start=g.coins,q=C.plan(g,'orders');assert.deepEqual(q,[1,1,0,0]);
 const ticket=C.ticket(g,P),bill=ticket(q);
 assert.deepEqual(bill.need,[3,1,1,1]);assert.equal(bill.income,28);assert.deepEqual(bill.keep,bill.need);
 assert.equal(ticket(q),null);g=save(g);
 assert.equal(g.coins,start+28);assert.ok(V.deliver(g,'D1'));
 assert.deepEqual(C.demand(g),[2,1,1,1]);
 for(const id of [1,2,3,4,0]){
  const rq=R.get(g,id);assert.ok(rq.due&&rq.stocked);
  const plate=R.serve(g,P,id,rq.dish,rq.fish,3,rq.client.fav,rq.day);assert.equal(plate.tip,10);g=save(g)
 }
 assert.equal(g.coins,start+28+28+413);assert.equal(P.total(g.stock),0);
 assert.equal(C.ticket(g,P),null)
});
test('逐种预览不扣库存，所有分鱼组合均按面摊价入账一次',()=>{
 const g=sample();g.stock=[3,2,2,1];const before=JSON.stringify(g);
 let n=0;
 for(let a=0;a<=3;a++)for(let b=0;b<=2;b++)for(let c=0;c<=2;c++)for(let d=0;d<=1;d++){
  const qty=[a,b,c,d],q=C.quote(g,P,qty);n++;
  assert.equal(JSON.stringify(g),before);
  assert.equal(q.income+val(q.keep),val(g.stock));
  const next=save(g),t=C.ticket(next,P),receipt=t(qty);
  if(!P.total(qty)){assert.equal(receipt,null);continue}
  assert.deepEqual(receipt,q);assert.equal(t(qty),null);
  assert.equal(next.coins,g.coins+val(qty));assert.equal(next.revenue,g.revenue+val(qty));
  assert.deepEqual(next.stock,q.keep);assert.equal(next.sold-g.sold,P.total(qty));assert.equal(next.firstFish,g.firstFish);
  assert.deepEqual(save(next),next)
 }
 assert.equal(n,72)
});
test('第一尾单独成交，0 尾、超量、旧单和不完整数量不结账',()=>{
 const g=P.newGame();g.stock=[0,3,1,0];
 assert.equal(C.ticket(g,P),null);assert.equal(C.quote(g,P,[0,2,0,0]),null);
 P.sell(g,1);assert.deepEqual(C.plan(g,'each'),[0,1,0,0]);const old=C.ticket(g,P);
 const before=JSON.stringify(g);
 for(const v of [null,-1,[0,2,0,0,0],[0,,1,0],[],[0,3,1,0],[-1,0,0,0],[0,.3,0,0],[0,'2',0,0],[0,1,0,NaN],[0,0,0,0]]){
  assert.equal(old(v),null);assert.equal(JSON.stringify(g),before)
 }
 P.sell(g,1);assert.equal(old([0,1,0,0]),null);assert.deepEqual(g.stock,[0,1,1,0])
});

test('家常菜优先未订原料，可手动选鱼，固定配方不随之改变',()=>{
 const g=sample();
 R.serve(g,P,0,0,0,3,'light');P.sleep(g);V.take(g,'D1',0);g.stock=[1,1,2,1];
 const before=structuredClone(g);
 assert.deepEqual(C.pantry(g),{held:[1,1,0,0],extra:[0,0,2,1],need:[1,1,0,0]});
 for(const dish of [0,4,5]){
  assert.equal(C.ingredient(g,dish).used,2);
  assert.equal(C.ingredient(g,dish,3).used,3);
  assert.equal(C.ingredient(g,dish,1).held,true);
  assert.equal(C.ingredient(g,dish,0).need,1);
  assert.equal(C.ingredient(g,dish,4).used,2)
 }
 for(const dish of [1,2,3])for(let id=0;id<4;id++)assert.equal(C.ingredient(g,dish,id).used,dish);
 assert.equal(C.ingredient(g,6),null);assert.deepEqual(g,before);
 g.stock=[0,1,0,0];assert.ok(C.ingredient(g,0).held);
 g.stock[1]=0;assert.equal(C.ingredient(g,0).enough,false);assert.equal(C.ingredient(g,2).enough,false)
});
test('按单预留后两灶只用余鱼，随后能交付木匠和熟客的两份需求',()=>{
 const Rush=require('../rush');
 let g=sample();R.serve(g,P,0,0,0,3,'light');P.sleep(g);V.take(g,'D1',0);
 g.stock=[1,1,2,0];const pool=C.pantry(g).extra;
 const full=Rush.plan(g,P,6);
 assert.deepEqual(C.spent(g,full),[1,1,0,0]);
 const a=Rush.create(g,P,{count:6,pool});assert.equal(a.state.orders.length,2);
 assert.deepEqual(C.spent(g,a.state.orders),[0,0,0,0]);
 for(const i of [0,1]){if(a.state.stoves[i].order.fav==='spicy')a.season(i);a.use(i)}
 a.update(4);a.use(0);a.use(1);
 assert.equal(a.state.earned,168);assert.deepEqual(g.stock,[1,1,0,0]);
 g=save(g);assert.equal(V.status(g,'D1'),'ready');assert.ok(V.deliver(g,'D1'));
 const q=R.get(g,0);assert.ok(q?.due);assert.ok(R.serve(g,P,0,q.dish,q.fish,3,q.client.fav,q.day));
 assert.deepEqual(save(g).stock,[0,0,0,0])
});
test('双灶安全模式按余货排单，256 种库存不挤占已预留原料，所选桌数与预览一致',()=>{
 const Rush=require('../rush');
 const g=sample();g.ginger=true;g.soup='spicy';g.soupVisit=true;
 for(let i=0;i<5;i++)R.serve(g,P,i,i===4?5:0,0,3,R.patrons[i].fav);
 V.take(g,'D1',0);
 for(let n=0;n<256;n++){
  g.stock=[n%4,(n>>2)%4,(n>>4)%4,(n>>6)%4];
  const {extra,held}=C.pantry(g),menu=Rush.plan(g,P,6,extra);
  assert.deepEqual(held.map((x,i)=>x+extra[i]),g.stock);
  assert.deepEqual(extra,C.plan(g,'orders'));
  assert.deepEqual(C.spent(g,menu),[0,0,0,0]);
  assert.deepEqual(Rush.plan(g,P,3,extra),menu.slice(0,3));
  if(P.total(extra)<2)assert.equal(Rush.create(g,P,{pool:extra}),null);
  else assert.equal(menu.length,Math.min(6,P.total(extra)))
 }
 for(const pool of [[1,0],[-1,1,0,2],[4,1,1,1],[0,1.5,0,1],null,{}])assert.equal(Rush.create(g,P,{pool}),null)
});

test('返港的预留、余鱼、缺口互不重复，两个到期订单只有一尾就只报能做一桌',()=>{
 const g=sample();g.ginger=true;g.stock=[10,4,3,2];g.soup='spicy';g.soupVisit=true;
 assert.equal(C.onLanding(g,P),null);
 for(let i=0;i<5;i++)R.serve(g,P,i,i===4?5:0,0,3,R.patrons[i].fav);
 assert.equal(C.onLanding(g,P).ready.length,0);P.sleep(g);
 g.stock=[1,0,2,0];V.take(g,'D1',0);
 const before=structuredClone(g),q=C.onLanding(g,P);
 assert.equal(q.requested,6);assert.equal(q.kept,2);assert.equal(q.free,1);
 assert.deepEqual(q.missing,[2,1,0,1]);assert.equal(q.due,5);
 assert.equal(q.ready.filter(n=>n.fish===0).length,1);
 assert.equal(q.ready.length,2);assert.deepEqual(g,before);
 g.stock=[0,0,0,0];assert.equal(C.onLanding(g,P).ready.length,0);
 g.stock=[3,1,1,1];assert.equal(C.onLanding(g,P).ready.length,5)
})
