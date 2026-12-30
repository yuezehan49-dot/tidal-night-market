'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),Q=require('../morningPlan'),NN=require('../neighbors'),C=require('../counter'),R=require('../rush');
const X=require('../ledger'),A=require('../agenda'),L=require('../living');
require('./checkpoints');
const runs=require('./runs');
const start=i=>P.readProgress(TideReview.make(i,P));
const entry=require('./entry');
const saves=()=>entry.list(P).map(o=>entry.at(o.hash,P).record);
const ids=a=>a.map(o=>o.id);
test('90 个进度查看预报不写回，实睡后天气、信箱、订单和开账与试算一致',()=>{
 const list=saves();
 assert.equal(list.length,90);
 for(const g of list){
  const copy=structuredClone(g),d=Q.preview(g);
  assert.deepEqual(g,copy);
  assert.deepEqual(d.leaving,NN.farewell(g,'rest'));
  assert.deepEqual(d.today,X.report(g)[0]);
  assert.equal(d.weather,NN.weather(g)||'晴');
  P.sleep(copy);assert.deepEqual(d.next,copy);
  assert.equal(d.dawn,NN.weather(copy)||'晴');
  assert.deepEqual(d.tally.map(r=>r.at),copy.stock);
  assert.equal(d.mail,A.list(copy,P).mail);
  assert.equal(d.mail,d.newMail+d.unread);
  assert.equal(d.orders,A.list(copy,P).groups.guests.length);
  assert.equal(d.fresh+d.already,d.orders);
  assert.deepEqual(d.tally.map(r=>r.need),C.demand(copy));
  assert.equal(d.gap,P.total(A.list(copy,P).missing));
  assert.ok(d.left<=d.gap);
  assert.ok(ids(d.early).includes('goal'));
  for(const tab of [0,1]){
   const deck=tab?d.early:d.open;
   const n=Q.page(d,tab).pages;
   assert.ok(n>0);assert.equal(new Set(ids(deck)).size,deck.length);
   assert.deepEqual(Array.from({length:n},(_,i)=>Q.page(d,tab,i).rows).flat(),deck);
   assert.equal(Q.page(d,tab,-1).index,0);
   assert.equal(Q.page(d,tab,999).index,n-1)
  }
  assert.equal(X.report(copy)[0].begin,g.coins);
  d.next.stock[0]+=1;assert.deepEqual(g.stock,copy.stock.map((n,i)=>n-d.tally[i].before))
 }
});
test('第一晚提醒听雨和压葱，第二天才能去听第一条鱼；挂灯、送饭、汤各按自己的次日状态显示',()=>{
 const g=start(0);
 Object.assign(g,{period:'dusk',stock:[3,1,0,0],visits:1,said:['1.1','1.2']});P.sell(g,1);
 const d=Q.preview(g);
 assert.deepEqual(ids(d.open.filter(o=>o.urgent)),['scene1A','scene1B']);
 assert.deepEqual(ids(d.early),['goal','scene1C']);
 assert.equal(d.today.net,16);
 assert.equal(g.day,1);
 const a=start(4);a.lit=a.day;a.lamp=true;
 assert.match(Q.preview(a).early[0].detail,/邮差/);
 a.lit=0;a.gift='sent';a.giftDay=a.day;
 assert.match(Q.preview(a).early[0].detail,/饭盒/);assert.equal(a.reunion,false);
 a.gift='skipped';a.soup='spicy';
 assert.match(Q.preview(a).early[0].detail,/守灯人/);assert.equal(a.soupVisit,false)
});
test('当日送货与下趟配比独立，定量、按单、手动与预排缺货均按真实到货算',()=>{
 for(const auto of [false,true])for(const away of [false,true])for(const carried of [0,1,2,3])for(const rule of [0,1,2,3,4]){
  const g=start(16);
  Object.assign(g,{crew:true,crewAuto:auto,crewAway:away,crewCatch:carried,crewOrder:rule,crewLast:away?0:g.day,stock:[0,0,0,0]});
  R.reserve(g,P,[{dish:0,fish:0},{dish:0,fish:0},{dish:0,fish:0},{dish:0,fish:1},{dish:1,fish:1},{dish:2,fish:2}]);
  assert.equal(g.rush.queue.length,6);
  const d=Q.preview(g);assert.equal(d.need,6);
  assert.equal(d.before,away?3:0);assert.equal(d.tomorrow,auto?3:0);
  assert.ok(ids(d.early).includes('supper'));assert.ok(ids(d.early).includes('stock'));
  assert.deepEqual(d.tally.map(r=>r.before),away?[3-carried,carried,0,0]:[0,0,0,0]);
  P.sleep(g);assert.deepEqual(d.tally.map(r=>r.at),g.stock);
  P.evening(g);
  assert.deepEqual(d.tally.map(r=>r.at+r.tomorrow),g.stock);
  assert.deepEqual(d.tally.map(r=>r.left),A.list(g,P).missing);
  assert.equal(d.tally[2].left,1)
 }
});
test('第三晚到第四早折饭券保留次数，已盖章的当天无法再领；第十顿后不再安排',()=>{
 const g=start(17);assert.ok(P.build(g,'home',true));
 for(let i=0;i<10;i++){
  const before=Q.preview(g);assert.ok(ids(before.open).includes('roof'));
  assert.ok(P.serveRoof(g,3,P.roofOrder(g).fav));
  const done=Q.preview(g);assert.ok(!ids(done.open).includes('roof'));
  const row=done.early.find(r=>r.id==='roof');
  if(i===9){assert.equal(row,undefined);break}
  assert.ok(row.title.includes('第 '+(i+2)+' 顿'));
  assert.ok(row.detail.includes(P.roofOrder(g).fav==='light'?'清淡':'香辣'));
  P.sleep(g);assert.equal(P.roofOrder(g).n,i+1)
 }
});
test('同一局第六晚三封新信先到，第七天保留已到未读；当天领过的差事次日可做',()=>{
 const g=runs.after.load(1,P),d=Q.preview(g);
 assert.equal(d.shifts,0);assert.equal(d.unread,0);assert.equal(d.newMail,3);assert.equal(d.orders,2);
 assert.equal(d.today.sold,9);assert.equal(d.today.net,754);
 assert.ok(ids(d.early).includes('letters'));assert.ok(!ids(d.open).includes('letters'));
 P.sleep(g);
 const b=Q.preview(g);assert.equal(b.unread,3);assert.equal(b.newMail,0);assert.equal(b.shifts,3);
 assert.equal(g.coins,1263);
 assert.ok(L.finish(g,'B',10));assert.equal(Q.preview(g).shifts,2)
});
