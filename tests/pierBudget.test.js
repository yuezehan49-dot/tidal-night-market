'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),B=require('../pierBudget'),C=require('../counter'),H=require('./revivalFixture');
function early(){
 const g=P.newGame();P.settle(g,{bag:[1,0,0,0],xp:2,trash:1});a.equal(P.sell(g,0),12);P.evening(g);P.sleep(g);
 P.settle(g,{bag:[3,1,0,0],xp:11,trash:0});P.evening(g);
 return H.roundTrip(g)
}
test('第一尾单独卖，留鱼开张与先安家分别提前算到 48 枚和 36 枚，试算不扣钱',()=>{
 const g=P.newGame();a.deepEqual(B.goals(g,P),[]);a.equal(B.option(g,P,'shop'),null);
 P.settle(g,{bag:[1,0,0,0],xp:2,trash:1});P.sell(g,0);
 a.equal(B.option(g,P,'shop').more,4);a.equal(B.option(g,P,'shop',false).more,3);
 for(const [id,n] of [['shop',3],['home',2]]){
  let sale=early(),before=JSON.stringify(sale);
  const plan=B.option(sale,P,id);a.equal(JSON.stringify(sale),before);
  a.equal(plan.more,0);a.deepEqual(plan.qty,[n,0,0,0]);a.equal(plan.left,4-n);
  const sell=C.ticket(sale,P);a.equal(sell(plan.qty).income,n*12);a.equal(sell(plan.qty),null);
  a.equal(sale.coins,P.cost[id]);a.ok(P.build(sale,id));a.equal(sale.coins,0);
  a.deepEqual(sale.stock,[3-n,1,0,0]);a.deepEqual(H.roundTrip(sale),sale);
  if(id==='home'){
   a.equal(P.capacity(sale),11);a.equal(B.option(sale,P,'shop').more,3);
   P.sleep(sale);P.settle(sale,{bag:[2,1,0,0],xp:18,trash:0});P.evening(sale);
   const second=B.option(sale,P,'shop');
   a.equal(second.surplus,4);a.equal(C.ticket(sale,P)(second.qty).income,52);a.ok(P.build(sale,'shop'));
   a.equal(sale.coins,4);a.deepEqual(sale.stock,[0,1,0,0])
  }
  const plate=P.serve(sale,0,1,3,'light','light');a.equal(plate.earned,49);a.deepEqual(H.roundTrip(sale),sale)
 }
});
test('按数量再按金额挑选，对照 960 组库存、订单与补鱼假设的独立逐一枚举',()=>{
 let n=16813;const pick=x=>{n=(Math.imul(1103515245,n)+12345)>>>0;return Math.floor(n/8192)%x};
 const g=P.newGame();
 for(let trial=0;trial<960;trial++){
  g.coins=pick(105);g.sold=1+pick(3);g.stock=Array.from({length:4},()=>pick(5));
  g.rush.queue=Array.from({length:pick(5)},()=>({fish:pick(4),dish:0}));
  const id=['shop','home','both','bag','tank'][pick(5)],keep=!!pick(2),p=B.option(g,P,id,keep);
  const {extra,held}=C.pantry(g),limit=Math.max(0,P.total(extra)-Number(keep));
  const choices=[];
  for(let i=0;i<=extra[0];i++)for(let j=0;j<=extra[1];j++)for(let k=0;k<=extra[2];k++)for(let l=0;l<=extra[3];l++){
   const units=i+j+k+l,price=i*12+j*16+k*26+l*38;
   if(units<=limit)choices.push({units,price,gap:Math.max(g.sold===1&&units===0?1000:0,p.goal.cost-g.coins-price)})
  }
  const best=choices.sort((a,b)=>a.gap-b.gap||a.units-b.units||a.price-b.price)[0];
  a.equal(p.bill.units,best.units);a.equal(p.bill.income,best.price);a.ok(p.bill.keep.every((n,k)=>n>=held[k]));
  const enough=count=>{
   const h={...g,stock:g.stock.slice()};h.stock[0]+=count;
   const list=C.pantry(h).extra.slice();
   if(keep&&P.total(list))list[list.findIndex(n=>n>0)]--;
   return h.sold+P.total(list)>=2&&g.coins+list.reduce((v,n,i)=>v+n*P.price[i],0)>=p.goal.cost
  };
  a.equal(enough(p.more),true);if(p.more)a.equal(enough(p.more-1),false)
 }
});
test('有订单时只卖空闲鱼。折饭补屋等到首桌以后才列出，伙计和两层均不重复采购',()=>{
 const g=H.get('#play=T09');g.coins=0;
 const goals=()=>B.goals(g,P).map(x=>x.id);
 a.deepEqual(goals(),['home','roof','tank','bag','crew']);
 const q=B.option(g,P,'roof',false);a.equal(q.goal.cost,16);a.equal(q.held,3);a.deepEqual(q.qty,[0,1,0,0]);
 a.equal(C.ticket(g,P)(q.qty).income,16);a.ok(P.build(g,'home',true));a.deepEqual(goals(),['tank','bag','crew']);
 a.ok(g.stock.every((n,i)=>n>=C.demand(g)[i]));a.deepEqual(H.roundTrip(g),g)
});
test('接近上限时第一尾、整批与留一尾报价均不留下半笔交易',()=>{
 for(const field of ['revenue','coins','sold']){
  const g=early(),qty=[3,1,0,0],pay=C.ticket(g,P);
  g[field]=999999999;const state=JSON.stringify(g);
  a.equal(pay(qty),null);a.equal(P.sell(g,0),0);a.equal(P.splitSale(g,true),null);a.equal(JSON.stringify(g),state)
 }
 const blank=P.newGame();blank.stock=[1,0,0,0];blank.coins=999999999;
 a.equal(P.sell(blank,0),0);a.equal(blank.sold,0);a.equal(blank.stock[0],1)
});

test('空手返港先做多次试算，阿涛三尾只实收一次，换完气瓶留下 22 尾含三尾预订',()=>{
 const L=require('../landing'),DR=require('../uiDrawer'),g=H.get('#play=T09');
 a.ok(P.build(g,'crew'));a.ok(P.crewSchedule(g,true));a.ok(P.build(g,'bag'));a.equal(g.coins,40);
 const d={zone:'D',bag:[0,0,0,0],xp:g.xp,trash:0,waste:g.waste,cargo:[],chest:g.chest};
 const original=structuredClone({g,d});
 a.equal(DR.shortcut(DR.diveGroups(g,d),{code:'KeyZ'}),'pierCash');
 for(let i=0;i<4;i++){
  const {next,unit,crewArrival}=L.prepare(g,d,false,{},'','live');
  a.ok(crewArrival);a.equal(unit,0);a.equal(P.total(next.stock),23);
  const q=B.option(next,P,'tank',false);
  a.equal(q.held,3);a.equal(q.loose,20);a.deepEqual(q.qty,[1,0,0,0]);a.equal(q.after,52);a.equal(q.surplus,2);
  a.deepEqual({g,d},original)
 }
 const {next}=L.prepare(g,d,false,{},'','return');
 a.equal(next.crewCount,3);a.equal(P.sell(next,0),12);a.ok(P.build(next,'tank'));P.evening(next);
 a.equal(next.coins,2);a.equal(next.crewCount,3);a.equal(P.total(next.stock),22);a.equal(P.total(C.pantry(next).held),3);
 a.deepEqual(B.goals(next,P).map(x=>x.id),['home','roof']);
 a.equal(DR.shortcut(DR.diveGroups(next,d),{code:'KeyZ'}),'pierCash');
 const roof=B.option(next,P,'roof',false);a.deepEqual(roof.qty,[0,1,0,0]);a.equal(roof.after,18);
 a.equal(P.sell(next,1),16);a.ok(P.build(next,'home',true));a.equal(next.coins,2);a.equal(P.roofOrder(next).n,0);
 a.equal(DR.shortcut(DR.diveGroups(next,d),{code:'KeyZ'}),'')
})
