'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),B=require('../pierBudget'),C=require('../counter'),H=require('../playHints'),E=require('./entry');
const at=k=>E.at('#play='+k,P).record;
const load=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
test('学菜前和正式待客后不显示开张预留。没鱼能修灶，首次接客仍需补鱼',()=>{
 const g=at('S01');a.equal(B.opening(g,P),null);
 const sales=C.ticket(g,P)(g.stock.slice());a.equal(sales.income,40);
 const p=B.opening(g,P);a.ok(p.canBuild);a.equal(p.ready,false);
 a.equal(p.more,1);a.equal(p.next,'fish');a.match(p.line,/第一桌还差一尾/);
 a.match(B.effect(B.goals(g,P)[0],0),/再捕一尾/);
 const plan=B.option(g,P,'shop',true);
 a.ok(plan.enough);a.equal(B.shopTip(g,P,plan,true).ready,false);
 a.ok(P.build(g,'shop'));a.equal(g.coins,4);
 a.equal(B.opening(g,P).next,'fish');a.equal(P.objective(g)[0],'dive');
 P.sleep(g);P.settle(g,{bag:[1,1,0,0],xp:14,trash:0});
 a.equal(B.opening(g,P).next,'cook');a.equal(P.objective(g)[0],'shop');
 a.ok(P.serve(g,0,0,3,'light','light'));a.equal(B.opening(g,P),null);
 a.deepEqual(g.stock,[0,1,0,0]);a.deepEqual(load(g),g)
});
test('先安家带着一尾晚霞鲷，出海补足后按次序卖鱼、修灶、端菜',()=>{
 const g=at('S02'),original=structuredClone(g);a.equal(B.opening(g,P).more,4);a.deepEqual(g,original);
 P.sleep(g);P.settle(g,{bag:[3,1,0,0],xp:18,trash:0});
 const q=B.opening(g,P),plan=B.option(g,P,'shop',true);a.ok(q.ready);a.equal(q.next,'sell');a.equal(q.units,4);a.equal(q.left,1);
 a.match(B.shopTip(g,P,plan,true).receipt,/52 枚.*余 4 枚、1 尾/);
 a.match(q.line,/卖 4 尾得 52 枚.*留一尾晚霞鲷/);
 a.equal(B.shopTip(g,P,plan,false),null);
 a.deepEqual(plan.qty,[3,1,0,0]);a.equal(C.ticket(g,P)(plan.qty).income,52);
 a.equal(B.opening(g,P).next,'build');a.ok(P.build(g,'shop'));a.equal(B.opening(g,P).next,'cook');
 a.ok(P.serve(g,0,1,3,'light','light'));a.equal(B.opening(g,P),null);a.deepEqual(load(g),g)
});
test('85 种余额、120 种库存，对照逐尾补银鳞和按鱼价从高到低卖出的结果',()=>{
 const g=P.newGame();g.sold=2;
 for(let cash=0;cash<=84;cash++)for(let n=0;n<120;n++){
  const goods=g.stock=[n%5,Math.floor(n/5)%4,Math.floor(n/20)%3,Math.floor(n/60)];
  g.coins=cash;
  const q=B.opening(g,P);
  const price=goods.flatMap((qty,i)=>Array(qty).fill(P.price[i])).sort((x,y)=>y-x);
  const all=price.reduce((x,y)=>x+y,cash);
  let more=0;
  while(!price.length||price.slice(0,-1).reduce((x,y)=>x+y,cash)<48){price.push(12);more++}
  a.doesNotMatch(q.line,/undefined|NaN/);
  a.equal(q.more,more);a.equal(q.ready,!more);a.equal(q.canBuild,all>=48);
  a.equal(q.short,Math.max(0,48-all));
  if(!more){
   let money=cash,i=0;
   while(money<48)money+=price[i++];
   a.equal(q.units,i);a.equal(q.left,price.length-i);a.ok(q.left>0)
  }
  const tip=B.shopTip(g,P,B.option(g,P,'shop',true),true);
  a.equal(tip.ready,q.ready)
 }
});
test('浅水补首桌鱼用触屏或键盘提示，目标、蓄力与现场交互优先',()=>{
 const s={depth:4};
 a.match(H.firstCatch(s,1,false,true),/右上返港/);a.match(H.firstCatch(s,1,false,false),/R 返港/);
 a.equal(H.firstCatch(s,0,false,true),'');a.equal(H.firstCatch(s,1,true,true),'');
 for(const k of ['entering','atPier','guard','rescue','charging','winding','mark','hand','pierGoal','chestNear','lampNear']){
  a.equal(H.firstCatch({...s,[k]:true},1,false,true),'',k)
 }
 a.equal(H.firstCatch({depth:10},2,false,true),'')
});
test('在玩法里查首桌留鱼能定位到修灶，无论身上有多少钱都不会选中其他开销',()=>{
 const G=require('../guidebook'),g=at('C02');
 for(const query of ['留鱼开张','带目标下海','看留鱼方案','第一桌','首桌鱼']){
  const row=G.find(query)[0];a.equal(row.id,'budget');
  for(const mode of ['dive','harbor'])a.equal(G.resolve(row,{g,mode,query}).goal,'shop')
 }
 a.ok(P.build(g,'shop'));const text=G.resolve(G.find('留鱼开张')[0],{g,mode:'harbor',query:'留鱼开张'});
 a.equal(text.to,'');a.match(text.note,/一楼已修好/)
});
