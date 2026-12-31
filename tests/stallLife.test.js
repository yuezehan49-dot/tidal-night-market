'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const B=require('../marketBuzz'),W=require('../workbench'),F=require('../bonds'),Y=require('../revival');
const P=require('../model'),G=require('../guidebook'),Book=require('../fishBook'),E=require('./entry');
const {get,roundTrip}=require('./revivalFixture'),S=require('../stallLines');
const stage=code=>get('#play='+code);

test('十二种菜按火候与合口程度给短评，错味不触发满星夸奖',()=>{
 const names=[...P.food,...Y.dishes.map(d=>d.name)];
 assert.deepEqual(Object.keys(S.dishes),names);
 for(const name of names){
  const comments=[1,2,3].map(q=>B.review(name,q,true));
  assert.equal(new Set(comments).size,3);assert.ok(comments.every(Boolean));
  assert.match(B.review(name,3,false),/火候刚好/);assert.notEqual(B.review(name,3,false),comments[2]);
  assert.equal(B.review(name,1,false),comments[0])
 }
 assert.equal(B.review('未知',3,true),'');assert.equal(B.review(P.food[0],0,true),'')
});
test('招牌菜备料显示玩家选择的鲜箱原料，月华金汤鱼面不再显示鱿鱼切圈',()=>{
 global.window={};require('../kitchen');
 const {prepFor}=window.TidePantryText;
 for(const d of Y.dishes)for(const id of d.ids){
  const fish=Book.list[id].name,tip=prepFor(d.kind,0,fish);
  assert.ok(tip.startsWith(fish)&&!tip.includes('undefined'));
  if(d.fest===7)assert.ok(!tip.includes('鱿鱼'))
 }
 assert.equal(prepFor(2,2),'鱿鱼切圈，墨汁留下')
});
test('所有试玩起点打开价目表、口碑和工作台不移动任何一份存货，不写进度',()=>{
 for(const {hash} of E.list(P)){
  const g=get(hash),before=structuredClone(g);
  const rows=[...B.board(g),...B.board(g,true)];
  assert.equal(rows.length,12);
  for(const r of rows){
   assert.equal(r.margin,r.amount-r.sale-r.cost);
   assert.ok(Number.isSafeInteger(r.margin));
   if(r.estimated)assert.ok(!r.ready)
  }
  assert.equal(W.routes(g).length,4);assert.equal(B.wall(g).level,g.revival.level);
  assert.deepEqual(g,before,hash)
 }
});
test('家常菜跟随摊位换鱼，三星合口预估与实收一致',()=>{
 for(const id of [0,1,2,3]){
  const g=stage('C03'),r=B.board(g,false,id).find(r=>r.i===0);
  const coins=g.coins;
  assert.equal(r.sale,P.price[id]);
  const q=P.serve(g,r.i,id,3,'light','light');
  assert.equal(q.earned,r.amount);assert.equal(g.coins-coins-r.sale,r.margin)
 }
});
test('招牌按鲜价与实际香料补货价比较，报价不冒充可结账的真鱼',()=>{
 const g=stage('H04'),preview=B.board(g,true)[0];
 assert.ok(preview.estimated&&!preview.ready);assert.equal(preview.sale,Book.list[Y.dishes[0].ids[0]].price);
 assert.equal(Y.order(g,0,undefined),null);
 assert.equal(Y.quote(g,0,{id:16,at:0}),null);
 assert.equal(Y.estimate(g,2,-1,3,'light'),null);
 for(const r of B.board(stage('H08'),true).filter(x=>x.ready)){
  const h=stage('H08'),d=Y.dishes[r.i],fish=Y.usable(h,r.i)[0];
  const before=h.coins,ticket=Y.order(h,r.i,fish),result=Y.finish(h,P,ticket,3,d.fav);
  assert.equal(result.earned,r.amount);assert.equal(h.coins-before,r.amount);
  assert.equal(r.cost,d.need.reduce((s,k)=>s+Y.crops[k].cost,0));
  assert.equal(Y.finish(h,P,ticket,3,d.fav),null);assert.deepEqual(roundTrip(h),h)
 }
});
test('五档口碑沿用复兴均分，定价切换只改后续报价',()=>{
 const g=stage('H08'),before=structuredClone(g);
 for(const [index,title] of Y.plans.entries()){
  const h=structuredClone(g);h.revival.level=index+1;h.revival.premium=false;
  const v=B.wall(h);assert.equal(v.title,title);assert.equal(v.quote,S.wall[index]);
  assert.equal(v.avg,Y.score(h).avg);assert.equal(v.percent,[0,0,5,5,20][index]);
  assert.equal(Y.premium(h),index>=3);
  if(index>=3)assert.equal(B.wall(h).percent,v.percent+10)
 }
 const amount=B.board(g)[0].amount,price=B.wall(g).percent;
 assert.ok(Y.premium(g));assert.notEqual(B.board(g)[0].amount,amount);assert.notEqual(B.wall(g).percent,price);
 assert.ok(Y.premium(g));assert.deepEqual(g,before)
});
test('工作台和原入口共用装备与账本，跳级、重复、缺钱、伪造购买均不扣款',()=>{
 const g=stage('C03');assert.ok(Y.join(g));
 const original=structuredClone(g);
 for(const id of ['suit2','shop','part2','crew',null,'suit0','suit9'])assert.equal(W.purchase(g,id),false);
 assert.deepEqual(g,original);
 const other=structuredClone(g);
 for(const id of ['tank','bag']){
  assert.ok(W.purchase(g,id));assert.ok(P.build(other,id));assert.ok(!W.purchase(g,id));assert.ok(!P.build(g,id));
  assert.deepEqual(g,other)
 }
 assert.equal(W.purchase(g,'suit1'),false);
 assert.deepEqual(roundTrip(g),g);
 const h=stage('H04'),copy=structuredClone(h);
 for(const i of [1,2,3]){
  assert.ok(W.purchase(h,'suit'+i));assert.ok(Book.upgrade(copy,i));
  assert.equal(W.purchase(h,'suit'+i),false);assert.deepEqual(h,copy)
 }
 assert.deepEqual(roundTrip(h),h)
});
test('零件打造只发生一次，尚未开垦或声望不足时工作台也不能跳过限制',()=>{
 const g=get(),original=structuredClone(g);assert.ok(!W.purchase(g,'part0'));assert.deepEqual(g,original);
 assert.ok(Y.join(g));assert.ok(!W.purchase(g,'part0'));assert.ok(Y.promote(g,1));
 const h=structuredClone(g);
 assert.ok(W.purchase(g,'part0'));assert.ok(Y.craft(h,0));assert.deepEqual(g,h);
 assert.ok(!W.purchase(g,'part0'));assert.ok(!W.purchase(g,'part1'));assert.deepEqual(roundTrip(g),g)
});
test('六组问候两种回复，取消不计次数，父子各记自己的每日好感',()=>{
 const base=stage('H08');
 for(const i of [0,2,3,4,8,9,10]){
  const g=structuredClone(base),q=F.greeting(g,i);assert.equal(q.options.length,2);
  assert.equal(F.answer(g,i,g.day-1,0),null);assert.equal(F.answer(g,i,g.day,2),null);assert.deepEqual(g,base);
  const other=structuredClone(g),vanilla=structuredClone(g);
  const a=F.answer(g,i,g.day,0),b=F.answer(other,i,g.day,1);
  assert.ok(a&&b);assert.notEqual(a[1],b[1]);assert.equal(F.answer(g,i,g.day,1),null);
  assert.ok(F.greet(vanilla,i));assert.deepEqual(g,vanilla);assert.deepEqual(g,other);
  assert.equal(F.greeting(g,i),null);assert.deepEqual(roundTrip(g),g)
 }
 assert.equal(F.greeting(P.newGame(),0),null);
 assert.ok(F.answer(base,2,base.day,0));assert.ok(F.answer(base,3,base.day,1))
});
test('满月双节跟随时段，查找入口指向对应功能',()=>{
 const g=stage('H04');assert.equal(Y.holiday(g,14),true);assert.ok(Book.when(g,15));
 assert.ok(!Book.when(g,14));assert.ok(Book.when(stage('H05'),14));assert.ok(Book.when(stage('H05'),23));
 for(const [term,goal] of [['口碑墙','buzz'],['装备成长','workshop'],['满月节庆','celebrate']]){
  const row=G.find(term)[0];assert.equal(G.resolve(row,{mode:'harbor',g}).goal,goal);
  assert.notEqual(G.resolve(row,{mode:'dive',g}).to,'renewal')
 }
});
