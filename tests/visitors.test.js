'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const V=require('../visitors'),P=require('../model'),H=require('./revivalFixture'),J=require('./bondFixture');
const Y=require('../revival'),C=require('../counter'),R=require('../rush'),L=require('../ledger'),Coach=require('../rushCoach');
const DR=require('../uiDrawer'),G=require('../guidebook'),{roundTrip}=H;
function serve(g,run,k=0,match=true,heat=.655){
 const stove=run.state.stoves[k];assert.ok(stove);
 if((stove.taste===stove.order.fav)!==match)assert.ok(run.season(k));
 const old=g.coins,count=g.visitors.count,before=structuredClone(g.stock);
 assert.equal(run.use(k).type,'started');assert.equal(run.use(k),null);
 run.update(stove.order.seconds*heat*run.state.pace);
 assert.deepEqual(g.stock,before);
 const bill=run.use(k);assert.ok(bill);assert.equal(bill.quality,R.quality(heat));
 assert.equal(g.coins-old,bill.earned+bill.tip);assert.equal(g.visitors.count,count+1);
 assert.deepEqual(roundTrip(g).visitors,g.visitors);return bill
}
function clear(g,d,slow=false){
 const run=R.create(g,P,{tour:d.ticket,relaxed:slow}),old=g.coins;assert.ok(run);
 for(let i=0;i<d.orders.length;i++)serve(g,run,run.state.stoves[1]?1:0);
 assert.ok(run.state.ended);assert.equal(run.state.earned,g.coins-old);
 return run.state
}
test('日常游客船声望四级开放，满月临时双班不抢普通班的票',()=>{
 const g=H.get();assert.equal(V.open(g),false);assert.equal(V.plan(g,P),null);assert.equal(Y.join(g),true);
 assert.equal(V.capacity(g),0);assert.equal(Y.festival(g),true);assert.equal(V.capacity(g),12);
 P.sleep(g);assert.equal(V.capacity(g),0);
 const h=H.full(true);assert.equal(V.capacity(h),0);
 J.play(h,'king',0);J.play(h,'turtle',0);assert.equal(Y.promote(h,3),true);
 assert.equal(V.capacity(h),6);
 const list=DR.harborGroups(h).flatMap(o=>o.items);assert.ok(list.some(i=>i.id==='visitors'));
 assert.equal(G.find('游客船')[0].route,'visitors')
});
test('六个原单、两种口味、每班一份高价金汤，试算与试做不动库存和船票',()=>{
 const g=J.full(),before=structuredClone(g),d=V.plan(g,P);
 assert.ok(d.ready);assert.equal(d.offer,142);assert.equal(d.price,410);
 assert.equal(new Set(d.cards.map(o=>o.requested)).size,6);assert.equal(new Set(d.cards.map(o=>o.fav)).size,2);
 assert.equal(d.cards.find(o=>o.dish===3).fee,42);
 const run=R.create(g,P,{tour:d.ticket});assert.ok(run);assert.equal(run.state.tour,true);
 const trial=Coach.demo(P,run.state.orders);assert.equal(trial.receipts.length,6);
 assert.ok(run.use(0));run.update(3);run.close();assert.deepEqual(g,before)
});
test('先结右灶的二号票，读档后另五桌接单，重用旧票、跨日、重复点击都无效',()=>{
 const g=J.full(),d=V.plan(g,P),x=R.create(g,P,{tour:d.ticket}),overlap=R.create(g,P,{tour:d.ticket});
 const first=serve(g,x,1);assert.equal(first.order.slot,1);assert.equal(first.earned+first.tip,100);
 assert.equal(overlap.use(1),null);assert.equal(R.create(g,P,{tour:d.ticket}),null);
 x.close();assert.equal(x.use(0),null);const h=roundTrip(g),p=V.plan(h,P);
 assert.equal(p.stubs.length,1);assert.equal(p.offer,124);assert.deepEqual(p.ticket.ids,[0,2,3,4,5]);
 const second=clear(h,p,true);assert.equal(h.visitors.waves,1);assert.equal(h.visitors.count,6);assert.equal(h.visitors.bonus,142);
 assert.equal(h.visitors.perfect,6);assert.equal(V.vacancy(h),0);assert.equal(L.open(h).money.tourist,142);
 assert.equal(V.today(h).reduce((s,o)=>s+o.earned,0),second.earned+100);assert.equal(V.plan(h,P).ready,false);
 P.sleep(h);assert.equal(V.vacancy(h),6);assert.equal(V.today(h).length,0);assert.equal(R.create(h,P,{tour:p.ticket}),null);
 assert.equal(L.open(h).money.tourist,0);assert.equal(roundTrip(h).visitors.count,6)
});
test('旅游客单可以只接任意一桌，二星合口加价减半，口味偏了或一星不加',()=>{
 const g=J.full();for(const [slot,match,heat,bonus] of [[0,true,.4,6],[1,false,.65,0],[5,true,.24,0]]){
  const d=V.plan(g,P,0,[slot]),run=R.create(g,P,{tour:d.ticket});assert.equal(run.state.orders.length,1);
  assert.equal(serve(g,run,0,match,heat).bonus,bonus);assert.ok(run.state.ended)
 }
 assert.equal(g.visitors.bonus,6);assert.equal(g.visitors.perfect,0);
 assert.equal(g.visitors.waves,0);assert.equal(V.vacancy(g),3)
});
test('满月先开第二班再回第一班，票根分开，双班都结完再过夜',()=>{
 const g=J.full();P.sleep(g);P.sleep(g);assert.equal(Y.festival(g),true);
 const before=C.pantry(g).held;assert.equal(V.capacity(g),12);
 for(const wave of [1,0]){
  const d=V.plan(g,P,wave);assert.ok(d.ready);
  const run=clear(g,d);assert.equal(run.best,6);
  assert.equal(V.today(g,wave).length,6);
  assert.equal(run.tips,92);assert.deepEqual(C.pantry(g).held,before)
 }
 assert.equal(V.vacancy(g),0);assert.equal(new Set(V.today(g).map(o=>o.slot)).size,12);
 assert.equal(g.visitors.waves,2);assert.equal(g.visitors.bonus,284);
 P.sleep(g);assert.equal(V.capacity(g),6);assert.equal(roundTrip(g).visitors.bonus,284)
});
test('预留给熟客与备货单的鱼不借用，未备齐不能开火，有替代菜时按现货重排',()=>{
 const g=J.full(),orig=V.plan(g,P);
 assert.equal(R.reserve(g,P,[{dish:2,fish:2},{dish:2,fish:2}]),true);
 const d=V.plan(g,P),held=C.pantry(g).held;
 assert.ok(!d.ready);assert.equal(d.needed[2],1);assert.equal(R.create(g,P,{tour:orig.ticket}),null);
 const next=V.recommend(g,P);assert.ok(next.ready);
 assert.equal(next.cards[3].dish,0);assert.equal(next.cards[3].fee,6);assert.equal(next.cards[3].fav,d.cards[3].fav);
 const v=clear(g,next);assert.equal(v.receipts.length,6);assert.equal(g.visitors.bonus,118);
 assert.deepEqual(C.pantry(g).held,held);assert.equal(g.rush.queue.length,2);
 const empty=structuredClone(g);P.sleep(empty);empty.stock=C.pantry(empty).held;
 assert.ok(!V.recommend(empty,P).ready)
});
test('首班营业后才挂灯，已盖章的座位不复活，未付票在原班保留',()=>{
 const g=J.full();P.sleep(g);P.sleep(g);const t=V.plan(g,P,0,[2,4]);
 const batch=R.create(g,P,{tour:t.ticket});serve(g,batch,0);batch.close();
 assert.equal(V.vacancy(g),5);assert.equal(Y.festival(g),true);assert.equal(V.vacancy(g),11);
 assert.deepEqual(V.plan(g,P).pending,[0,1,3,4,5]);assert.equal(V.plan(g,P,1).orders.length,6);
 assert.equal(Y.festival(g),false);assert.deepEqual(roundTrip(g).visitors,g.visitors)
});
test('未开放、错班、混单、失效票号与非食谱原料均无法进入班船双灶',()=>{
 const g=J.full(),d=V.plan(g,P),good=d.ticket;
 assert.equal(V.plan(g,P,1),null);assert.equal(V.plan(g,P,-1),null);
 for(const t of [{},false,[],{...good,day:9},{...good,ids:[]},{...good,ids:[6]},{...good,ids:[1,1]},
   {...good,wave:1},{...good,ids:['1']},{...good,swap:[6]},{...good,swap:[1,1]}]){
  assert.equal(R.create(g,P,{tour:t}),null)
 }
 for(const extra of [{seats:[0,1]},{pool:g.stock.slice()},{scheduled:true},{dishes:[0,2]}]){
  assert.equal(R.create(g,P,{tour:good,...extra}),null)
 }
 const q=V.tickets(g,P,good)[1];assert.ok(V.active(g,q));assert.ok(!V.active(g,{...q,fish:0}));
 const run=R.create(g,P,{tour:good});run.use(0);P.sleep(g);run.update(4);assert.equal(run.use(0),null);assert.equal(g.visitors.count,0)
});
test('票号、加价与收款不匹配时拒绝坏档，无游客记录的原版档案可升级',()=>{
 const g=J.full();clear(g,V.plan(g,P));
 for(const mutate of [v=>v.today.push({...v.today[0]}),v=>{v.today[1].slot=v.today[0].slot},v=>{v.today[0].day--},
  v=>{v.today[0].bonus++},v=>{v.today[0].earned=1},v=>{v.today[0].matched=false},v=>{v.today[0].fish=5},
  v=>{v.today[0].quality=4},v=>{v.today[0].slot=9},v=>{v.perfect=1},v=>{v.count=0},v=>{v.bonus=0},
  v=>{v.waves=0},v=>{v.waves=2}]){
  const q=structuredClone(g);mutate(q.visitors);assert.throws(()=>roundTrip(q),TypeError,mutate.toString())
 }
 const h=H.full(true);delete h.visitors;for(const m of h.ledger)delete m.money.tourist;
 assert.deepEqual(roundTrip(h).visitors,V.fresh())
});
test('从首日到第三十天逐日检查两班的座位和角色，换菜保留个人口味',()=>{
 const g=J.full();for(let i=0;i<30;i++){
  if(g.day%7===0)Y.festival(g);
  const cap=V.capacity(g),names=new Set(),islands=new Set();
  for(let w=0;w<cap/6;w++){
   islands.add(V.dock(g,w));const d=V.plan(g,P,w),s=V.plan(g,P,w,null,d.pending);
   assert.equal(d.offer,142);assert.equal(d.cards.filter(c=>c.fav==='light').length,3);
   assert.ok(d.cards.every((c,i)=>c.fav===s.cards[i].fav));assert.ok(s.cards.every(c=>c.dish===0));
   for(const card of d.cards)names.add(card.client)
  }
  assert.equal(names.size,cap);assert.equal(islands.size,cap/6);P.sleep(g)
 }
});
