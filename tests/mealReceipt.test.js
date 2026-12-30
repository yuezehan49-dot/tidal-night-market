'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),C=require('../cookbook'),R=require('../regulars'),H=require('../rush'),T=require('../visitors');
const S=require('../mealReceipt'),Q=require('./entry'),L=require('../ledger'),D=require('../living');
const stage=code=>Q.at('#play='+code,P).record;
const sum=items=>Object.values(items).reduce((a,b)=>a+b,0);
function snap(g){
 const money=g.ledger?.find(row=>row.day===g.day)?.money;
 return {coins:g.coins,money:{...money}}
}
function reconcile(g,before,book){
 assert.ok(book);const {money,amount,ledger,sale,margin}=book.summary;
 assert.equal(amount,g.coins-before.coins);assert.equal(margin,amount-sale);
 assert.equal(sum(money),amount);assert.equal(sum(ledger),amount);
 assert.equal(book.items.reduce((s,m)=>s+m.amount,0),amount);
 const after=snap(g).money;
 for(const k of Object.keys(L.income))assert.equal((after[k]||0)-(before.money[k]||0),ledger[k]||0,k);
 for(const m of book.items){
  assert.equal(m.amount,sum(m.money));assert.equal(m.amount,sum(m.ledger));
  assert.equal(m.sale,P.price[m.fish]);assert.equal(m.margin,m.amount-m.sale)
 }
}
function pair(run,reverse=false,wrong=false){
 const ids=run.state.stoves.flatMap((v,i)=>v?[i]:[]);
 const seconds=ids.map(i=>run.state.stoves[i].order.seconds);
 for(const i of ids){
  if((run.state.stoves[i].order.fav==='spicy')!==wrong)assert.ok(run.season(i));
  assert.equal(run.use(i).type,'started')
 }
 run.update((Math.max(...seconds)*.54+Math.min(...seconds)*.76)/2);
 if(reverse)ids.sort((a,b)=>run.state.stoves[b].order.id-run.state.stoves[a].order.id);
 for(const i of ids)assert.equal(run.use(i)?.quality,3)
}

test('所有起点和六道菜的试做报价，都能按同一口味与星数对上正式收款',()=>{
 let covered=0;
 for(const {code} of Q.list(P)){
  const original=stage(code);
  for(let dish=0;dish<6;dish++){
   const card=C.card(original,dish);
   if(!card?.ready)continue;
   for(const quality of [1,2,3])for(const taste of ['light','spicy']){
    const g=structuredClone(original),snapshot=JSON.stringify(g);
    const order={dish,fish:card.fish,client:card.guest.name};
    const trial={quality,taste},preview=C.trial(g,dish,card.fish,trial);
    const mock=S.practice(trial,preview.bill,order);
    assert.equal(mock.preview,true);assert.equal(JSON.stringify(g),snapshot);
    const before=snap(g),meal=P.serve(g,dish,card.fish,quality,taste,card.guest.fav);
    const paid=S.single(meal,order);
    assert.equal(paid.preview,false);
    assert.deepEqual(paid.summary,mock.summary);
    reconcile(g,before,paid);covered++
   }
  }
 }
 assert.ok(covered>1000)
});
test('同一道煎鱼的图鉴加价、声望、口味与街坊加赏逐笔可对，重新翻票不重算',()=>{
 const g=stage('H07'),before=snap(g),meal=P.serve(g,0,0,3,'light','light');
 const book=S.single(meal,{dish:0,fish:0});
 reconcile(g,before,book);
 const {money:m,ledger,amount}=book.summary;
 assert.deepEqual([m.base,m.medal,m.rank,m.heat,m.flavor,m.street,amount],[29,3,9,12,8,6,67]);
 assert.equal(ledger.meal,61);assert.equal(ledger.streetTip,6);assert.match(S.explain(meal.quote),/街坊加赏 \+6/);
 assert.match(S.includes(meal.quote),/街坊加赏 6 枚/);
 g.revival.level=1;g.revival.premium=false;g.room.herbs=3;g.day++;
 assert.deepEqual(S.single(meal,{dish:0,fish:0}),book)
});
test('头盘试做不拿酬金，实做只加一次，口味不同会同时影响当班、口味与加赏',()=>{
 for(const taste of ['light','spicy']){
  const g=stage('H07'),v=C.headline(g),trial={quality:3,taste};
  const preview=C.previewHeadline(g,v.fish,trial),order={dish:v.i,fish:v.fish,daily:preview.payment};
  const book=S.practice(trial,preview.bill,order),before=snap(g);
  const meal=P.serve(g,v.i,v.fish,3,taste,v.guest.fav,false,v.omitHerbs);
  const paid=D.finish(g,'A',D.scoreDish(3,meal.matched));
  assert.equal(paid.payment,order.daily);
  assert.equal(book.summary.amount,taste==='light'?102:83);
  assert.equal(book.summary.ledger.daily,taste==='light'?23:18);
  const actual=S.single(meal,order);
  assert.deepEqual(actual.summary,book.summary);reconcile(g,before,actual)
 }
});
test('熟客单按原赏钱和加成分账，未合口味的单没有额外小费',()=>{
 for(const taste of ['light','spicy']){
  const g=stage('H07'),before=snap(g),q=R.get(g,0);
  const actual=R.serve(g,P,0,q.dish,q.fish,3,taste,q.day);
  const book=S.single(actual,{dish:q.dish,fish:q.fish,client:q.client.name});
  reconcile(g,before,book);
  const m=book.summary.money;
  assert.equal(m.loyal+m.loyalExtra,actual.tip);
  assert.equal(m.loyalExtra>0,taste==='light');
  assert.equal(book.summary.ledger.streetTip,m.street+m.loyalExtra)
 }
});

test('双灶按原桌号列小票，倒序上菜不换账，三次齐出只记三份，六桌与日账一致',()=>{
 const g=stage('H07'),before=snap(g),run=H.create(g,P,{count:6});
 for(let i=0;i<3;i++)pair(run,true);
 const book=S.shift(run.state);
 reconcile(g,before,book);assert.equal(book.summary.amount,611);
 assert.deepEqual(book.items.map(m=>m.seat),[1,2,3,4,5,6]);
 assert.deepEqual(run.state.receipts.map(m=>m.order.id),[2,1,4,3,6,5]);
 assert.deepEqual(book.items.map(m=>m.money.pair),[6,0,6,0,6,0]);
 assert.deepEqual(book.summary.ledger,{meal:530,rush:58,loyal:0,streetTip:23,tourist:0,daily:0});
 assert.equal(book.summary.money.chain,40);assert.equal(book.summary.money.rushExtra,17);
 const frozen=structuredClone(run.state);assert.deepEqual(S.shift(run.state),book);assert.deepEqual(run.state,frozen);
 assert.deepEqual(P.readProgress(structuredClone(g)).ledger,g.ledger)
});
test('熟客双灶分别列出熟客、连桌及两种加成，不把已计入实收的熟客小费加两遍',()=>{
 const g=stage('H07'),before=snap(g),run=H.create(g,P,{seats:[0,4]});pair(run,true);
 const book=S.shift(run.state);reconcile(g,before,book);
 const m=book.summary.money;
 assert.equal(book.summary.amount,184);assert.equal(m.loyal+m.loyalExtra,run.state.loyal);
 assert.equal(m.chain+m.pair+m.rushExtra,run.state.tips);
 assert.deepEqual([m.loyal,m.loyalExtra,m.chain,m.pair,m.rushExtra],[22,6,6,6,4]);
 assert.equal(book.summary.ledger.streetTip,16)
});
test('游客小票按票面桌号，跳桌或中途收摊只认已经做出的菜和已领加价',()=>{
 for(const slots of [null,[3,5],[0,2,5]]){
  const g=stage('H07'),before=snap(g),d=T.plan(g,P,0,slots),run=H.create(g,P,{tour:d.ticket});
  assert.equal(S.shift(run.state),null);pair(run,true);
  if(!slots){pair(run,true);pair(run,true)}else run.close();
  const book=S.shift(run.state);reconcile(g,before,book);
  assert.deepEqual(book.items.map(m=>m.seat),slots?slots.slice(0,2).map(n=>n+1):[1,2,3,4,5,6]);
  assert.equal(book.summary.amount,T.today(g,0).reduce((s,m)=>s+m.earned,0));
  for(const r of book.items){
   const stub=T.today(g,0).find(m=>m.slot===r.seat-1);
   assert.deepEqual([r.money.tourist,r.amount,r.dish],[stub.bonus,stub.earned,stub.dish])
  }
  if(!slots)assert.deepEqual([book.summary.amount,book.summary.ledger.tourist],[753,142])
 }
});
test('备货单中途关火不预收，最后一份葱花只给先上桌的菜，口味错误没有小费',()=>{
 const g=stage('T18'),before=snap(g);g.neighbors.herb=2;g.room.herbs=1;
 const run=H.create(g,P,{scheduled:true});pair(run,true,true);run.close();
 const book=S.shift(run.state);reconcile(g,before,book);
 assert.equal(book.items.length,2);assert.equal(g.rush.queue.length,1);
 assert.deepEqual(book.items.map(m=>m.money.herbs),[0,5]);
 assert.equal(book.summary.ledger.rush,0);assert.equal(book.summary.money.flavor,0);
 const trial=H.practice(P,run.state.orders);pair(trial);assert.equal(S.shift(trial.state),null)
});
test('高价鱼做低星家常菜时显示实际少收金额，送饭和失配金额不生成小票',()=>{
 const g=stage('T09'),before=snap(g),meal=P.serve(g,0,3,1,'light','spicy');
 const book=S.single(meal,{dish:0,fish:3});reconcile(g,before,book);
 assert.ok(book.summary.margin<0);assert.match(S.margin(book.summary),/少收/);
 assert.equal(S.single({...meal,earned:meal.earned+5},{dish:0,fish:3}),null);
 assert.equal(S.single(null,{}),null);assert.equal(S.practice(null,null,{}),null);
 assert.equal(S.shift(null),null);
 const cook=stage('H07'),run=H.create(cook,P,{count:2});pair(run);
 run.state.earned++;assert.equal(S.shift(run.state),null);
 const family=stage('S03');family.family='圆场';family.neighbors.relay=family.day;family.ginger=true;P.sleep(family);
 const gift=P.serve(family,4,2,3,'light','light',true);assert.ok(gift);
 assert.equal(S.single(gift,{dish:4,fish:2}),null)
});
