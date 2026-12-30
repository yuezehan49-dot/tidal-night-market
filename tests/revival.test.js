'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),B=require('../fishBook'),Y=require('../revival'),E=require('./entry'),D=require('../deepCatch');
const X=require('../ledger'),DR=require('../uiDrawer'),G=require('../guidebook'),H=require('./revivalFixture');
const {roundTrip:load}=H;
test('旧起点读入复兴记录，入口跟随首单。海里按 R 仍为普通返港',()=>{
 for(const {hash} of E.list(P,{legacy:true})){
  const g=H.get(hash);
  delete g.revival;delete g.rush.bonus;for(const c of g.regulars)delete c.bonus;
  for(const l of g.ledger||[]){delete l.deepUsed;delete l.special}
  const h=load(g);
  assert.deepEqual(h.revival,Y.fresh());assert.equal(h.rush.bonus,0);
  assert.ok(h.regulars.every(c=>c.bonus===0));
  assert.equal(DR.shortcut(DR.harborGroups(h),{code:'KeyR'}),Y.eligible(h)?'renewal':'');
  assert.equal(Y.join(h),Y.eligible(h));assert.deepEqual(load(h),h)
 }
 assert.equal(G.find('r',0,'first','harbor')[0].id,'renewal');
 assert.equal(G.find('r',0,'first','dive')[0].id,'back');
 assert.equal(G.find('后院')[0].id,'renewal')
});
test('早期不能越级，开垦、雨天、浇水与收获各发生一次，长熟后不会枯死',()=>{
 const start=H.get('#play=C01');assert.ok(!Y.join(start));assert.ok(!Y.sow(start,0,1));assert.ok(!Y.buy(start,1));
 const g=H.get('#play=C06');assert.ok(Y.join(g));assert.ok(!Y.join(g));assert.ok(!Y.promote(g,1));
 assert.ok(!Y.sow(g,1,0));assert.ok(!Y.craft(g,0));assert.ok(!Y.sow(g,0,-1));assert.ok(Y.sow(g,0,1));
 assert.equal(Y.inspect(g,0).water,0);assert.ok(!Y.sow(g,0,1));
 P.sleep(g);assert.ok(!Y.harvest(g,0));assert.ok(Y.water(g,0));assert.ok(!Y.water(g,0));
 assert.equal(Y.inspect(g,0).left,2);P.sleep(g);assert.equal(Y.inspect(g,0).left,1);
 for(let i=0;i<5;i++)P.sleep(g);
 assert.ok(Y.inspect(load(g),0).ready);assert.equal(Y.harvest(g,0),'老姜');
 assert.ok(!Y.harvest(g,0));assert.deepEqual(load(g).revival.stock,[0,3,0]);
 const h=H.get();Y.join(h);assert.ok(Y.rain(h));assert.ok(Y.sow(h,0,2));
 assert.equal(Y.inspect(h,0).water,h.day);assert.ok(!Y.water(h,0))
});
test('第一幕只在终战过后，种满三畦、装灌溉槽和按日收菜不动搪瓷盆',()=>{
 const g=H.get();assert.ok(Y.join(g));assert.ok(Y.ready(g));
 assert.ok(!Y.ready({...g,heart:false}));assert.ok(!Y.promote(g,2));assert.equal(Y.beds(g),1);
 assert.ok(Y.promote(g,1));assert.equal(Y.beds(g),2);assert.ok(!Y.promote(g,1));
 const old=g.coins,parts=Y.availableParts(g);assert.ok(Y.craft(g,0));assert.ok(!Y.craft(g,0));
 assert.equal(g.coins,old-36);assert.equal(Y.availableParts(g),parts-2);assert.equal(Y.beds(g),3);
 P.sleep(g);assert.ok(!Y.rain(g));const herbs=g.room.herbs;
 for(const i of [0,1,2]){assert.ok(Y.sow(g,i,i));assert.equal(Y.inspect(g,i).water,g.day)}
 P.sleep(g);assert.ok(Y.harvest(g,0));assert.ok(!Y.harvest(g,2));P.sleep(g);
 assert.ok(Y.harvest(g,1));assert.ok(Y.harvest(g,2));assert.equal(g.room.herbs,herbs);
 assert.deepEqual(load(g).revival.stock,[3,3,3]);assert.equal(Y.availableParts(g),parts-1)
});
test('采购香料不算收获。取消、陈旧食材与重复提交均不扣费，鲜货出餐才扣料',()=>{
 const g=H.start(),item=H.chase(g,0);assert.equal(Y.order(g,1,item),null);
 assert.ok(Y.buy(g,0));assert.deepEqual(g.revival.harvest,[0,0,0]);
 const h=structuredClone(g),q=Y.order(g,1,item);assert.ok(q);
 assert.equal(Y.quote(g,1,item).base,54);assert.deepEqual(g,h);
 assert.equal(Y.finish(g,P,q,4,'light'),null);assert.equal(Y.finish(g,P,q,3,'salt'),null);
 assert.deepEqual(g,h);assert.equal(Y.order(g,1,{...item}),null);
 assert.equal(Y.order(g,0,item),null);assert.ok(B.sell(g,[item]));assert.ok(!Y.finish(g,P,q,3,'light'));
 assert.equal(g.revival.stock[0],1);
 const next=H.chase(g,0),u=Y.order(g,1,next);const result=Y.finish(g,P,u,3,'light');
 assert.equal(result.earned,74);assert.equal(g.revival.stock[0],0);assert.equal(Y.finish(g,P,u,3,'light'),null);
 assert.deepEqual(g.stock,h.stock.map((n,i)=>n+[2,1,0,0][i]));
 assert.equal(g.fishBook.box.length,0);assert.equal(X.report(g)[0].deepUsed,1);
 assert.deepEqual(load(g),g)
});
test('两节同日，挂灯才开放评鉴，满分只领一份珍珠和三零件，换天后订单失效',()=>{
 const g=H.start();assert.equal(Y.season(g),'满月 · 海王诞');assert.ok(Y.access(g,3));assert.ok(Y.access(g,4));
 assert.ok(Y.festival(g));assert.ok(!Y.festival(g));const old=g.coins;
 const missed=H.serve(g,4,15,2);assert.equal(missed.reward,0);assert.ok(!g.revival.perfect);
 const first=H.serve(g,4,15);assert.equal(first.reward,128);assert.ok(first.perfect);assert.equal(first.earned,224);
 const again=H.serve(g,4,15);assert.equal(again.reward,0);assert.equal(g.revival.parts,3);assert.equal(g.revival.pearls,1);
 const moon=H.serve(g,3,14);assert.equal(moon.earned,314);assert.equal(g.revival.firstFair,14);
 assert.equal(g.coins,old-3*19-6+missed.earned+first.earned+128+again.earned+moon.earned);
 const row=X.report(g)[0];assert.equal(row.deepUsed,4);assert.equal(row.money.pearl,128);
 const raw=H.chase(g,23);assert.ok(Y.buy(g,0));const t=Y.order(g,3,raw);assert.ok(t);
 P.sleep(g);assert.ok(!Y.eventOn(g));assert.ok(!Y.festival(g));assert.ok(Y.access(g,3));
 assert.ok(!Y.finish(g,P,t,3,'light'));assert.equal(load(g).fishBook.box.length,1)
});
test('双灶小费翻倍不计入菜价或改写旧纪录，六桌同时保留高峰与连中',()=>{
 const g=H.fair(),old=g.coins,service=H.six(g);
 assert.equal(service.tips,116);assert.equal(g.coins-old,service.earned);
 const row=X.report(g)[0];assert.equal(row.money.rush,58);assert.equal(row.money.streetTip,58);
 assert.equal(g.rush.bonus,58);assert.equal(g.revival.peak,8);assert.equal(load(g).rush.chain,6);
 P.sleep(g);assert.equal(H.six(g).tips,58);assert.equal(X.report(g)[0].money.streetTip,0)
});
test('从 A09 追鱼、出菜到二阶装备全程可读档，三幕只差人物支线',()=>{
 const g=H.full(true);assert.equal(g.revival.level,3);assert.equal(Y.score(g).peak,9);
 assert.deepEqual(Y.aims(g).map(o=>o.ok),[true,true,false]);assert.equal(P.menuPrice(g,0),33);
 const run=D.begin(g,1);assert.equal(run.s.air,109);assert.equal(run.reach(),102);
 assert.deepEqual(g.revival.tools,[0,1,2]);assert.ok(!Y.premium(g));assert.ok(!Y.promote(g,3));assert.ok(!Y.promote(g,4));
 assert.equal(Y.availableParts(g),Math.floor(g.clean/2)+Math.floor(g.fishBook.casts/3)+2+3-12);
 assert.deepEqual(load(g),g)
});
test('拒绝伪造菜地、未来浇水、错误节期、假评级、无来历香料与重复装备',()=>{
 const g=H.fair();
 for(const change of [r=>{r.stock[0]++},r=>{r.plots[0].water=15},r=>{r.plots[2].id=-1},r=>{r.tools.push(0)},
   r=>{r.best[3]=4},r=>{r.last[4]--},r=>{r.peak=500},r=>{r.lanterns=11},r=>{r.parts=2},r=>{r.level=5},r=>{r.premium=true},r=>{r.pearls++}]){
  const h=structuredClone(g);change(h.revival);assert.throws(()=>load(h),TypeError,String(change))
 }
 const h=structuredClone(g);h.ledger[0].special[2]++;assert.throws(()=>load(h),TypeError)
});
