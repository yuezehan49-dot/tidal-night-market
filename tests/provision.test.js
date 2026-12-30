'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),V=require('../voyages'),C=require('../counter'),B=require('../provision'),L=require('../living'),A=require('../cookbook');
require('./checkpoints.js');
const make=()=>TideReview.make(10,P),load=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
function prep(){
 const g=make();
 V.take(g,'D2',0);V.take(g,'A1',1);
 for(const [k,f] of [['A',1],['D2',2],['A1',0]])assert.ok(C.reserve(g,P,k,f));
 return g
}
test('留鱼只改备菜单，委托与头盘每成一单只划自己的鱼',()=>{
 let g=prep(),original=JSON.stringify(g);
 const a=B.arrange(g,'D2',1);
 assert.equal(a.change,true);assert.equal(a.next.need,2);assert.equal(a.saved,2);
 assert.equal(JSON.stringify(g),original);
 assert.deepEqual(C.demand(g),[1,1,1,0]);assert.deepEqual(C.plan(g,'orders'),[7,5,3,2]);
 assert.equal(C.ticket(g,P)(C.plan(g,'orders')).income,318);
 assert.deepEqual(g.stock,[1,1,1,0]);g=load(g);
 assert.deepEqual(C.pantry(g).extra,[0,0,0,0]);assert.equal(A.headline(g).held,false);
 assert.equal(C.ingredient(g,1).held,true);assert.equal(C.ingredient(g,0,-1,'D2').held,false);
 assert.deepEqual(B.saved(g).map(o=>o.fish),[1,2,0]);
 for(const id of ['D2','A','A1']){
  const entry=g.prep[id];
  assert.equal(C.ingredient(g,entry.dish,-1,id).used,entry.fish);
  const taste=id==='D2'?'spicy':'light';
  assert.ok(P.serve(g,entry.dish,entry.fish,3,taste,taste));
  if(id==='A')L.finish(g,id,3);
  else{assert.ok(V.mark(g,id,'kitchen',entry.dish));assert.ok(V.deliver(g,id))}
  g=load(g);assert.equal(g.prep[id],undefined);assert.deepEqual(C.demand(g),g.stock)
 }
 assert.deepEqual(g.prep,{});assert.deepEqual(g.stock,[0,0,0,0]);assert.equal(g.coins,680)
});
test('改留、取消、同鱼多单和厨师交付失误不会乱扣库存',()=>{
 const g=prep();g.stock=[1,1,0,0];
 assert.equal(C.reserve(g,P,'D2',2),false);assert.equal(C.reserve(g,P,'D2',1),true);
 assert.deepEqual(C.demand(g),[1,2,0,0]);assert.equal(C.ingredient(g,0,-1,'D2').held,true);
 assert.equal(A.headline(g).held,true);assert.equal(B.arrange(g,'A').next.left,1);
 assert.equal(B.saved(g).filter(x=>x.missing).length,2);assert.equal(V.mark(g,'D2','kitchen',5),false);assert.ok(g.prep.D2);
 assert.equal(C.reserve(g,P,'D2',null),true);assert.equal(C.reserve(g,P,'D2',null),false);
 assert.equal(A.headline(g).held,false);assert.deepEqual(C.demand(g),[1,1,0,0]);
 assert.deepEqual(g.stock,[1,1,0,0]);assert.deepEqual(g.prep,load(g).prep)
});


test('所有自选和快捷卖鱼都只拦本次将动用的预留鱼，无关缺口不干扰交易',()=>{
 const g=prep();g.stock=[3,3,3,2];const before=JSON.stringify(g);
 const all=B.sale(g,-1);assert.deepEqual(all.risk,[1,1,1,0]);assert.deepEqual(all.safe,[2,2,2,2]);
 const split=B.sale(g,-2);assert.deepEqual(split.risk,[0,1,1,0]);
 assert.equal(split.bill.income,P.splitSale(g).amount);
 assert.equal(B.sale(g,2).loss,0);
 for(let d=0;d<3;d++)for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++){
  const qty=[a,b,c,d],q=B.sale(g,-3,qty);
  if(!P.total(qty)){assert.equal(q,null);continue}
  const risk=[+(a===3),+(b===3),+(c===3),0];
  assert.deepEqual(q.risk,risk);assert.equal(q.loss,P.total(risk));
  assert.equal(q.bill.units-q.loss,q.alternative.units);
  assert.equal(q.bill.income,q.alternative.income+risk.reduce((n,x,i)=>n+x*P.price[i],0));
  assert.ok(q.safe.every((n,i)=>n<=qty[i]&&n<=2))
 }
 assert.equal(JSON.stringify(g),before);
 g.stock=[0,0,1,2];assert.equal(B.sale(g,2).loss,1);assert.equal(B.sale(g,3).loss,0);
 assert.equal(B.sale(g,-2).loss,0);assert.equal(B.sale(g,-3,[2,2,1,1]),null);
 assert.equal(B.sale(g,1),null);assert.equal(B.sale(g,6),null);
 assert.equal(B.sale(P.newGame(),0),null)
});
test('空仓三单合并伙计配鱼、备菜单和水下追踪，预看改菜不会更改随船鱼种',()=>{
 const g=prep();g.stock.fill(0);
 assert.ok(C.reserve(g,P,'D2',0));
 assert.ok(P.build(g,'crew'));assert.deepEqual(P.crewManifest(g),[2,1,0,0]);
 const h=C.pierPlan(g,P);assert.equal(h.need,3);assert.equal(h.missing,3);assert.equal(h.left,0);
 const s={x:300,worldY:60,xp:g.xp,capacity:8,bag:[0,0,0,0]};
 const plan=C.supplies(g,P,s,[]);assert.equal(plan.need,3);assert.equal(plan.left,0);
 const old=JSON.stringify(g),swap=B.arrange(g,'A1',2);
 assert.equal(swap.next.left,1);assert.equal(swap.plan.left,1);assert.equal(JSON.stringify(g),old);
 assert.ok(P.evening(g));assert.equal(P.evening(g),false);assert.deepEqual(g.stock,[2,1,0,0]);assert.equal(load(g).prep.D2.fish,0)
});
test('留鱼跨日不变，缺图纸时的煎鱼做好后才重排，已走过的留店归宿有效',()=>{
 const g=make();g.route='B';g.chest=false;
 for(let i=0;i<5;i++){L.finish(g,'A',1);P.sleep(g)}
 assert.equal(L.menu(g,P).dish,0);assert.ok(C.reserve(g,P,'A',3));assert.equal(L.menu(g,P).fish,3);
 g.chest=true;P.sleep(g);assert.equal(L.menu(load(g),P).dish,0);
 assert.equal(A.headline(g).fish,3);
 L.finish(g,'A',3);assert.deepEqual(g.prep,{});assert.equal(B.arrange(g,'A'),null);
 assert.equal(C.reserve(g,P,'A',1),false);P.sleep(g);
 assert.equal(L.menu(g,P).dish,1)
});
test('登记怪味汤沿用委托指定原料，交菜后不能重复占用',()=>{
 const g=make();V.take(g,'A1',0);V.mark(g,'A1','kitchen',0);V.deliver(g,'A1');P.sleep(g);V.letter(g,'A1');
 V.take(g,'A2',0);V.deliver(g,'A2');P.sleep(g);V.letter(g,'A2');
 assert.ok(V.take(g,'A3',1));assert.ok(C.reserve(g,P,'A3',3));
 assert.equal(C.ingredient(g,5,-1,'A3').used,3);assert.equal(load(g).prep.A3.dish,5);
 assert.ok(V.mark(g,'A3','kitchen',5));assert.equal(C.reserve(g,P,'A3',3),false);
 assert.deepEqual(g.prep,{})
});
test('旧档默认没有留鱼。拒绝伪造菜品、鱼种、尚未接到的委托、完成的当班和未知键',()=>{
 const g=make();delete g.prep;assert.deepEqual(load(g).prep,{});
 for(const prep of [null,[],false,7,{A:1},{A:{dish:1,fish:0}},{A:{dish:'1',fish:1}},{A:{dish:1,fish:4}},
  {A:{dish:1,fish:1.3}},{A:{dish:1,fish:'1'}},{A1:{dish:0,fish:0}},{D1:{dish:0,fish:0}},
  {constructor:{dish:0,fish:1}},{B:{dish:1,fish:1}}])assert.throws(()=>load({...g,prep}));
 for(const id of ['D1','D2','B','A2','a','A1','constructor'])assert.equal(C.reserve(g,P,id,1),false);
 assert.equal(C.reserve(g,P,'A',2),false);assert.equal(C.reserve(g,P,'A',null),false);
 assert.equal(C.reserve(g,P,'A',1),true);const prep=g.prep;L.finish(g,'A',1);
 assert.throws(()=>load({...g,prep:{A:{dish:1,fish:1}}}));assert.deepEqual(prep,{})
});

const Q=require('./entry'),H=require('../rush');
const sample=code=>Q.at('#play='+code,P).record;

test('每个试玩入口四种鱼的分项、总订量、到店时间和可用余量能对上',()=>{
 for(const {code} of Q.list(P)){
  const g=sample(code),before=JSON.stringify(g),need=C.demand(g);
  for(const later of [false,true])for(let i=0;i<4;i++){
   const q=B.fishOrders(g,i,later),note=code+' / '+i;
   assert.equal(q.orders.reduce((n,o)=>n+o.n,0),need[i],note);
   assert.equal(q.orders.reduce((n,o)=>n+(o.due?o.n:0),0),q.now,note);
   assert.equal(q.waiting+q.now,need[i],note);
   assert.equal(q.extra,Math.max(0,g.stock[i]-need[i]),note);
   assert.equal(q.missing,Math.max(0,need[i]-g.stock[i]),note);
   assert.equal(q.conflict,q.orders.length>1&&need[i]>g.stock[i],note);
   for(const o of q.orders)if(o.ready)assert.ok(o.due&&o.n<=q.home,note)
  }
  assert.equal(JSON.stringify(g),before,code)
 }
});
test('头盘与双灶鲷鱼饭各算一尾，双灶要看整批现货，指定鱼不能换',()=>{
 const g=sample('T18');
 for(const [i,key] of ['A1','A','D2'].entries()){
  const q=B.fishOrders(g,i);
  assert.deepEqual(q.orders.map(o=>[o.kind,o.id,o.ready]),[['prep',key,true],['rush',i+1,true]]);
  assert.equal(q.orders[0].fixed,i===1);assert.equal(q.orders[0].spare,-1);
  assert.equal(B.shared(g,i,'prep',key).others,1);assert.equal(B.shared(g,i,'rush',i+1),null)
 }
 assert.equal(C.reserve(g,P,'A',0),false);
 g.stock[2]=0;assert.equal(B.fishOrders(g,0).orders[1].ready,false);
 const empty=B.fishOrders(g,3);assert.deepEqual(empty.orders,[]);assert.equal(empty.missing,0)
});
test('两位熟客共用一尾鱼，白天开火才计当日卸货，交鱼和次日预测不垫货',()=>{
 const g=sample('T03'),q=B.shared(g,0,'regular',1);
 assert.equal(q.own.n,1);assert.equal(q.rest[0].id,4);
 assert.deepEqual([q.left,q.others,q.missing],[0,1,1]);
 assert.deepEqual(B.balance(g,0,1,1,true),{left:0,incoming:2,remaining:2,missing:0});
 assert.deepEqual(B.balance(g,0,1,1),{left:0,incoming:0,remaining:0,missing:1});
 assert.equal(B.shared(g,0,'regular',0),null);
 g.period='night';assert.equal(B.balance(g,0,1,1,true).incoming,0)
});
test('木匠只收自己的一尾，另外两份熟客单保留，交过后不再列入分鱼',()=>{
 const g=sample('T03'),coins=g.coins;
 assert.ok(V.take(g,'D1',0));
 assert.deepEqual(B.shared(g,0,'cargo','D1').rest.map(o=>o.id),[1,4]);
 assert.ok(V.deliver(g,'D1'));assert.equal(V.deliver(g,'D1'),null);
 assert.equal(g.coins,coins+28);assert.equal(B.shared(g,0,'cargo','D1'),null);
 assert.deepEqual(B.fishOrders(g,0).orders.map(o=>[o.kind,o.ready]),[['regular',false],['regular',false]]);
 assert.equal(B.shared(g,0,'regular',1),null)
});
test('同一食客有两尾交货和一份订菜，缺一尾时仍只提示将交的两尾',()=>{
 const g=sample('T03'),coins=g.coins;
 g.jobs.events.A1={stage:'read',pick:0,day:g.day-1};
 assert.ok(V.take(g,'A2',1));assert.equal(B.shared(g,1,'cargo','A2'),null);
 g.stock[1]=2;
 const q=B.shared(g,1,'cargo','A2');
 assert.deepEqual([q.own.n,q.left,q.others,q.missing,q.rest[0].id],[2,0,1,1,0]);
 assert.equal(B.shared(g,1,'regular',0).others,2);
 assert.ok(V.deliver(g,'A2'));assert.equal(g.coins,coins+68);
 assert.equal(g.stock[1],0);assert.equal(B.fishOrders(g,1).need,1)
});
test('同种鱼十一份需求保持次序，六桌双灶与两个同名顾客不会相互覆盖',()=>{
 const g=sample('T03');
 for(const id of ['D1','D2','A1'])assert.ok(V.take(g,id,0));
 for(const id of ['D2','A1'])assert.ok(C.reserve(g,P,id,0));
 assert.ok(H.reserve(g,P,Array.from({length:6},()=>({dish:0,fish:0}))));
 const q=B.fishOrders(g,0);
 assert.equal(q.need,11);assert.equal(q.missing,10);
 assert.deepEqual(q.orders.map(o=>o.id),[1,4,'D1','D2','A1',1,2,3,4,5,6]);
 assert.equal(B.shared(g,0,'regular',1).rest.filter(o=>o.kind==='rush').length,6)
});
test('共用最后一尾时只推荐真正有空余的鱼，预览不写单，改留后刷新两个鱼种',()=>{
 const g=prep();assert.ok(C.reserve(g,P,'A1',2));g.stock[2]=1;
 const before=JSON.stringify(g),q=B.fishOrders(g,2);
 assert.deepEqual(q.orders.map(o=>o.spare),[0,0]);assert.equal(B.arrange(g,'A1',0).change,true);
 assert.equal(JSON.stringify(g),before);
 assert.ok(C.reserve(g,P,'A1',0));assert.equal(B.fishOrders(g,2).missing,0);
 assert.deepEqual(B.fishOrders(g,0).orders.map(o=>o.id),['A1']);
 assert.deepEqual(g.stock,[8,6,1,2])
});
test('分鱼明细不接受非法鱼种、超过现货的交付数或无效需求',()=>{
 const g=sample('T03');
 for(const n of [-1,4,'1',1.5,NaN])assert.equal(B.fishOrders(g,n),null);
 for(const n of [0,-1,'1',1.5,NaN,2])assert.equal(B.balance(g,0,n,1,true),null);
 assert.equal(B.balance(g,0,1,-1),null);assert.equal(B.balance(g,0,1,0).missing,0)
});
