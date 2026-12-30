'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const T=require('../freshTrade'),S=require('../signature'),F=require('../bonds'),B=require('../fishBook');
const X=require('../ledger'),Y=require('../revival'),P=require('../model'),H=require('./revivalFixture');
const stock=()=>{let g=H.get('#play=H02');a.ok(Y.join(g));a.ok(S.change(g,[0,1,2,3,4,5]));return g};
test('六种挑货范围共用同一批未留鱼，菜料、送礼与将降价按实际库存计算',()=>{
 const g=stock(),p=S.plan(g),before=JSON.stringify(g);
 const give=new Set([2,8,10].flatMap(i=>F.presents(g,i)));
 for(let k=0;k<T.filters.length;k++){
  const liked=[p.loose[3],p.loose[16],p.loose[3],p.rows[1].item];
  const {list,counts,picked}=T.view(g,liked,k);
  a.deepEqual(counts,[41,23,18,33,0,2]);a.equal(picked.length,2);
  for(const q of list){
   a.ok(!p.owner(q.item));a.equal(q.forWhom.length>0,give.has(q.item));
   if(k===3)a.ok(q.forWhom.length);
   if(k===5)a.ok(liked.includes(q.item));
   a.equal(q.total,B.price(g,q.item).total)
  }
 }
 a.equal(JSON.stringify(g),before);
 a.ok(F.give(g,2,1,F.presents(g,2)[0]));a.equal(T.view(g,[],3).list.some(q=>q.forWhom.includes(2)),false);
 a.deepEqual(H.roundTrip(g),g)
});
test('批量勾重复先保留每种最新、同时留最长，改选后只收所选 13 尾的 577 枚',()=>{
 const g=stock(),p=S.plan(g),v=T.view(g),invoice=T.ticket(g,v.extra);
 a.deepEqual([v.extra.length,invoice.amount,invoice.bonus,invoice.meal,invoice.gifts],[13,595,55,7,12]);
 const kept=p.loose.filter(x=>!v.extra.includes(x));
 a.equal(kept.length,new Set(p.loose.map(x=>x.id)).size);
 for(const x of kept)a.ok(p.loose.filter(y=>y.id===x.id).every(y=>y.at<x.at||y.at===x.at&&y.cm<=x.cm));
 const low=T.view(g,v.extra,1,2).list;
 const part=[...v.extra.filter(x=>x!==low[4].item),low[0].item],bill=T.ticket(g,part);
 a.deepEqual([bill.amount,bill.bonus],[577,53]);
 const left=g.fishBook.box.filter(x=>!part.includes(x));
 a.equal(T.settle(g,bill),577);a.equal(g.coins,3370);a.equal(g.fishBook.box.length,34);
 a.equal(X.open(g).deepSold,13);a.equal(X.open(g).money.freshFish,577);
 a.ok(left.every((x,i)=>g.fishBook.box[i]===x));a.equal(S.plan(g).kept,6);
 a.deepEqual(H.roundTrip(g),g);a.equal(T.settle(g,bill),false);a.equal(T.settle(g,invoice),false)
});
test('同种同长同批鱼也按箱格和对象核对，重复项、伪造价格、旧页、已预留、余额越界都不交货',()=>{
 const g=stock(),free=S.plan(g).loose;
 let [x,y]=free.filter(o=>o.id===9&&o.at===free.at(-1).at);
 a.ok(x&&y);y.cm=x.cm;
 const offered=T.ticket(g,[y]);a.ok(offered);
 for(const bad of [null,[],[x,x],[x,{...y}],[S.plan(g).rows[0].item]])a.equal(T.ticket(g,bad),null);
 const saved=JSON.stringify(g);
 for(const bill of [null,{lines:[]},{...offered,amount:1},{...offered,lines:[{...offered.lines[0],item:x}]},JSON.parse(JSON.stringify(offered))]){
  a.equal(T.settle(g,bill),false);a.equal(JSON.stringify(g),saved)
 }
 let coins=g.coins;g.coins=999999999;a.equal(T.settle(g,offered),false);g.coins=coins;
 a.ok(T.settle(g,offered));a.ok(g.fishBook.box.includes(x));a.ok(!g.fishBook.box.includes(y));
 a.deepEqual(H.roundTrip(g),g)
});
test('有新备菜单时，旧交货单不得卖走刚预留的鱼',()=>{
 const g=H.get('#play=H02');a.ok(Y.join(g));const x=S.plan(g,[4]).rows[0].item;
 const offered=T.ticket(g,[x]);a.ok(offered);
 a.ok(S.add(g,4));const before=JSON.stringify(g);
 a.equal(T.settle(g,offered),false);a.equal(JSON.stringify(g),before);
 a.equal(T.ticket(g,[x]),null)
});
test('二十二天黄昏失去 206 枚鲜价，白天的交货单作废，未选中的鱼不会被移走',()=>{
 const g=H.get('#play=D05'),r=T.view(g,[],4),bill=T.ticket(g,r.list.map(q=>q.item));
 a.equal(r.list.length,21);a.ok(r.list.every(q=>q.left===1));
 a.equal(bill.amount,2246);a.equal(bill.bonus,206);
 P.evening(g,'dusk');
 a.equal(T.settle(g,bill),false);const now=T.view(g);
 a.deepEqual(now.counts,[21,11,10,0,0,0]);
 a.equal(T.ticket(g,now.list.map(q=>q.item)).amount,2040);
 a.equal(g.coins,4363);a.deepEqual(H.roundTrip(g),g)
});
