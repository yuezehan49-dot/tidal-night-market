'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),B=require('../pierBudget'),G=require('../guidebook'),H=require('../playHints'),C=require('../counter');
const copy=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
const land=(g,bag)=>P.settle(g,{bag,xp:bag[0]*2+bag[1]*3,trash:0});
test('手头不算已交，当天捕两尾可分成两笔学菜，鱼篓只在第二笔扩到八格',()=>{
 const g=P.newGame();a.equal(P.apprenticeship(g).missing,2);a.equal(P.apprenticeship(g,2).ready,true);
 land(g,[1,1,0,0]);
 const start=P.apprenticeship(g);a.equal(start.done,0);a.equal(start.fish,2);a.ok(start.ready);a.match(start.note,/先交一尾/);
 a.equal(P.objective(g)[0],'chef');a.deepEqual(copy(g),g);
 a.equal(P.sell(g,1,true),16);a.equal(P.capacity(g),4);
 a.equal(P.apprenticeship(g).done,1);a.equal(P.apprenticeship(g).fish,1);a.match(P.objective(g)[1],/再交一尾/);
 a.equal(P.sell(g,0),12);a.equal(P.apprenticeship(g),null);
 a.equal(P.capacity(g),8);a.equal(g.coins,28);a.equal(g.day,1);
 a.equal(g.firstFish,1);a.match(P.objective(g)[1],/安家差 8.*开摊差 20/);a.equal(P.objective(g)[0],'dive')
});
test('分两趟交，第二单余鱼可以留给修缮，试算不卖鱼',()=>{
 let g=P.newGame();land(g,[1,0,0,0]);a.match(P.apprenticeship(g).note,/这一尾可以先卖/);
 P.sell(g,0);a.match(P.objective(g)[1],/再捕一尾/);a.equal(P.apprenticeship(g).missing,1);
 P.sleep(g);land(g,[1,1,0,0]);a.equal(P.apprenticeship(g).missing,0);a.deepEqual(B.firstRepairs(g,P),[]);
 P.sell(g,1);g=copy(g);
 const before=JSON.stringify(g),[home,shop]=B.firstRepairs(g,P);
 a.equal(home.id,'home');a.equal(home.saveOne,false);a.equal(home.plan.surplus,4);a.match(home.line,/卖 1 尾.*余 4/);
 a.equal(shop.id,'shop');a.equal(shop.plan.short,8);a.match(shop.line,/还差 8/);a.equal(JSON.stringify(g),before);
 const sell=C.ticket(g,P);a.equal(sell(home.plan.qty).income,12);a.equal(sell(home.plan.qty),null);
 a.equal(g.coins,40);a.ok(P.build(g,'home'));a.equal(g.coins,4);a.equal(P.capacity(g),11);
 a.deepEqual(B.firstRepairs(g,P),[]);a.match(P.objective(g)[1],/还差 44/);a.deepEqual(copy(g),g)
});
test('比较修缮时覆盖每个不足 48 枚的余额与多档鱼价，够钱优先留一尾，不碰备菜预留',()=>{
 const g=P.newGame();g.sold=2;
 for(let i=0;i<48;i++)for(const stock of [[0,0,0,0],[1,0,0,0],[0,2,0,0],[2,1,0,0],[1,1,1,1],[4,0,1,0]]){
  g.coins=i;g.stock=stock;
  for(const prep of [{},{A:{fish:0,dish:0}}]){
   g.prep=prep;
   const {extra}=C.pantry(g),available=extra.reduce((n,v,k)=>n+v*P.price[k],0);
   const low=Math.min(...P.price.filter((_,k)=>extra[k]>0));
   const preserved=Number.isFinite(low)?available-low:0;
   const offers=B.firstRepairs(g,P);a.equal(offers.length,2);
   for(const {id,plan:q,saveOne} of offers){
    const due=P.cost[id];a.equal(q.enough,i+available>=due);
    a.equal(saveOne,i+preserved>=due);
    a.equal(q.short,Math.max(due-i-available,0));a.ok(q.qty.every((v,k)=>v<=extra[k]));
    if(q.enough)a.equal(q.after-due,q.surplus);
    if(q.need===0)a.equal(q.bill.units,0);
    if(saveOne&&q.loose)a.ok(q.left>=1)
   }
  }
 }
 g.coins=48;a.deepEqual(B.firstRepairs(g,P),[]);g.coins=0;g.shop=true;a.deepEqual(B.firstRepairs(g,P),[])
});
test('初学交易可查，触屏提示分清已经够交、有追踪和试算在途',()=>{
 const base={touch:true,sold:1,stock:0,n:1,cap:'试算',verb:'出招',nearby:null,s:{weapon:1,depth:5,near:-1}};
 a.match(H.dive(base).cap,/鱼够了/);
 a.equal(H.dive({...base,s:{...base.s,pierGoal:{}}}).cap,'试算');
 a.match(H.dive({...base,s:{...base.s,mark:{id:0}}}).cap,/追过去/);
 a.equal(H.dive({...base,nearby:{id:1}}).cap,'试算');
 a.equal(G.find('怎么学菜')[0].id,'apprentice');
 for(const t of ['一尾能卖，两尾学菜 · M 潜点图','再捕一尾学菜 · M 潜点图','家里鱼已够 · R 返港学菜'])a.doesNotMatch(H.heading(t,true),/[A-Z]/)
});
