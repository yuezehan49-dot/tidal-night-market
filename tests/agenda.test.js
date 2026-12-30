'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),R=require('../regulars'),V=require('../voyages'),L=require('../living'),X=require('../ledger');
const A=require('../agenda'),C=require('../counter'),J=require('../journey'),runs=require('./runs');
require('./checkpoints');
const sample=i=>P.readProgress(TideReview.make(i,P)),from=i=>runs.after.load(i,P);
const all=()=>[...TideReview.list.map((_,i)=>sample(i)),...runs.list.map((_,i)=>runs.load(i,P)),...runs.after.list.map((_,i)=>from(i))];
test('36 个入口的清单不修改原记录，只列当前已开放的工作。所有待办都有对应的旧入口',()=>{
 const records=all();assert.equal(records.length,36);
 for(const g of records){
  const old=structuredClone(g),d=A.list(g,P),b=V.badges(g),rows=d.groups;
  assert.equal(d.pay-d.prior,X.report(g)[0].money.daily);assert.equal(d.mail,b.mail);assert.equal(d.waiting,b.done);
  assert.equal(rows.letters.length,b.mail+b.done+b.read);assert.equal(rows.new.length,b.offer);
  assert.equal(rows.guests.length,R.list(g).length);
  assert.equal(rows.shifts.length,g.endings.length);
  assert.equal(rows.now.length,b.mail+b.ready+b.taken+R.list(g).filter(o=>o.due).length+g.endings.length-d.paid);
  assert.deepEqual(d.missing,C.demand(g).map((n,i)=>Math.max(0,n-g.stock[i])));
  for(const [tab,items] of Object.entries(rows)){
   assert.equal(new Set(items.map(o=>o.kind+'/'+o.id)).size,items.length);
   for(const o of items){
    for(const k of ['badge','who','title','verb','detail','icon'])assert(o[k]&&!o[k].includes('undefined'),k+' '+tab);
    if(o.kind==='job')assert(V.unlocked(g,o.id));
    if(o.kind==='guest')assert(R.get(g,o.id));
    if(o.kind==='shift')assert(L.isOpen(g,o.id))
   }
   const pages=A.page(d,tab,88).pages;
   assert.equal(A.page(d,tab,-99).n,0);assert.equal(A.page(d,tab,1e6).n,pages-1);
   const card=Array.from({length:pages},(_,p)=>A.page(d,tab,p).rows);
   assert(card.every(v=>v.length<=4));assert.deepEqual(card.flat(),items)
  }
  assert.deepEqual(g,old)
 }
});
test('同日多份委托，已接、可交、等回信、未拆、已读在清单中只走一遍',()=>{
 const g=sample(10),source=g.coins;
 const find=(tab,id='D1')=>A.list(g,P).groups[tab].find(o=>o.id===id);
 assert.equal(find('new').stage,'offer');assert(V.take(g,'D1',0));
 assert(!find('new'));assert.equal(find('now').stage,'ready');
 V.deliver(g,'D1');assert.equal(find('letters').stage,'done');assert(!find('now'));
 assert.equal(g.coins,source+V.entries.D1.fee);assert(!V.deliver(g,'D1'));assert(!V.letter(g,'D1'));
 P.sleep(g);assert.equal(find('letters').stage,'mail');assert.equal(find('now').verb,'拆信');
 assert(V.letter(g,'D1'));assert(!find('now'));assert.equal(find('letters').stage,'read');
 assert(!V.letter(g,'D1'));assert.equal(g.coins,source+V.entries.D1.fee);
 assert.deepEqual(P.readProgress(g),g)
});
test('清单收入固定为首次达标，后续重跑仅刷新纪录，次日回零',()=>{
 let g=sample(10),start=g.coins;
 assert.equal(A.list(g,P).paid,0);
 for(const [k,n,max] of [['A',1,3],['B',4,14],['C',8,14]]){
  const paid=L.finish(g,k,n);assert.equal(paid.payment,L.pay(k,n));
  const repeat=L.finish(g,k,max);assert.equal(repeat.payment,0);
  const shift=A.list(g,P).groups.shifts.find(o=>o.id===k);
  assert.equal(shift.prize,paid.payment);assert.equal(g.paper[k].record,max);assert.equal(g.paper[k].last,n)
 }
 assert.equal(A.list(g,P).pay,13+32+44);
 assert.equal(A.list(g,P).paid,3);assert.equal(g.coins-start,89);assert.equal(X.report(g)[0].money.daily,89);
 assert.deepEqual(P.readProgress(g),g);P.sleep(g);assert.equal(A.list(g,P).paid,0);assert.equal(A.list(g,P).pay,0)
});
test('缺鱼和来日预约分开计算，未到店不能把提前备的鱼直接做了',()=>{
 const g=from(4);
 g.ledger=null;g.stock[0]=0;
 const l=A.list(g,P);
 assert.equal(l.groups.guests[0].badge,'缺鱼');assert.equal(l.missing[0],1);
 assert.equal(l.groups.guests[1].verb,'掌勺');assert.equal(l.groups.now.filter(o=>o.kind==='guest').length,2);
 g.regulars[0].order.day=g.day+1;
 const a=A.list(g,P);
 assert.equal(a.groups.now.filter(o=>o.kind==='guest').length,1);
 assert.equal(a.groups.guests.find(o=>!o.id).verb,'看预约');assert.equal(a.missing[0],1)
});
test('通关后九个实机节点来自同一条可续玩的旅程，18 期晚报、12 封信、15 场街坊戏和三种归宿均可核对',()=>{
 const shelf=runs.after;
 assert.equal(shelf.list.length,9);
 const days=[6,6,7,8,10,11,12,14,14],coins=[957,1263,1367,1933,2205,2663,2727,2793,2793];
 let last=runs.load(6,P);
 for(const [i,item] of shelf.list.entries()){
  const g=from(i);
  assert.deepEqual(P.readProgress(g),g);assert.equal(g.day,item.day);assert.equal(g.day,days[i]);assert.equal(g.coins,coins[i]);
  assert.equal(P.total(g.stock),item.stock);assert.deepEqual(g.endings,['B','A','C']);assert.equal(g.route,'C');
  assert.deepEqual(g.photos,last.photos);assert.deepEqual(g.neighbors.choices,last.neighbors.choices);
  for(const k of ['A','B','C'])assert(g.paper[k].count>=last.paper[k].count);
  for(const [id,e] of Object.entries(last.jobs.events))assert.equal(g.jobs.events[id].pick,e.pick);
  assert.deepEqual(J.chart(g,P).current,6);assert.equal(J.chart(g,P).pages[5].rows[1].detail,'开办净海船队');
  last=g
 }
 const week=from(5);assert.equal(X.weekly(week).money.daily,810);assert.equal(A.list(week,P).pay,135);
 assert.equal(new Set(L.routes.flatMap(z=>L.news(week,z)).map(e=>e.name)).size,18);
 for(const k of L.routes){
  const r=week.paper[k];assert.equal(r.count,6);assert.equal(r.stars,18);assert.equal(r.collected,k==='A'?18:84)
 }
 assert.equal(A.list(from(7),P).mail,1);assert.equal(A.list(last,P).mail,0);
 assert.deepEqual(J.chart(last,P).tally,{endings:3,kept:15,mail:12,routes:18,menu:6,photos:5});
 assert.deepEqual(V.badges(last),{offer:0,ready:0,taken:0,done:0,mail:0,read:12,locked:0});
 assert.deepEqual(last.stock,[11,8,3,5]);last.coins=0;assert.equal(from(8).coins,2793)
})
test('有当日头盘但还没有账本的实机旧档，23 枚留在开账余额，不重新发钱',()=>{
 const g=runs.load(8,P),balance=g.coins;
 assert.equal(g.ledger,null);assert.equal(A.list(g,P).pay,23);assert.equal(A.list(g,P).prior,23);
 assert.equal(X.report(g)[0].money.daily,0);assert.equal(X.report(g)[0].begin,balance);
 assert.equal(P.finish(g,'C'),true);assert.equal(L.finish(g,'C',14).payment,56);
 const data=A.list(g,P);
 assert.equal(data.pay,79);assert.equal(data.prior,23);assert.equal(X.report(g)[0].money.daily,56);
 assert.equal(X.report(g)[0].begin,balance);assert.equal(g.coins,balance+56);
 P.sleep(g);assert.equal(A.list(g,P).prior,0);assert.equal(A.list(g,P).pay,0)
});

test('头盘在清单可直接分清原料缺货、有余和只剩预订三种情况',()=>{
 const g=sample(10),line=()=>A.list(g,P).groups.shifts.find(q=>q.id==='A').detail;
 g.stock[1]=0;assert.match(line(),/待备菜/);
 g.stock[1]=1;assert.match(line(),/有食材/);
 g.regulars[0].order={day:g.day,dish:1,fish:1};assert.match(line(),/只剩预订/);
 g.stock[1]=2;assert.match(line(),/有食材/);
});
