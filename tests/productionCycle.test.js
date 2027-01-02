'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),Y=require('../revival'),W=require('../workbench'),S=require('../signature'),H=require('./revivalFixture');
global.window={};require('../dive');
test('备两份菜只补一块姜田，跨天不重复播种，收获后可按单上菜',()=>{
 const g=H.get('#play=H10'),r=g.revival,before=g.coins;
 assert.ok(S.add(g,0));const stale=Y.fieldPlan(g);assert.ok(S.add(g,0));
 assert.ok(!Y.tend(g,stale));const q=Y.fieldPlan(g);
 assert.deepEqual(q.actions,[{type:'sow',i:0,id:1}]);
 assert.ok(Y.tend(g,q));assert.ok(!Y.tend(g,q));assert.equal(g.coins,before);
 P.sleep(g);assert.deepEqual(Y.fieldPlan(g).actions,[]);assert.ok(!Y.tend(g,q));
 P.sleep(g);const ready=Y.fieldPlan(g);assert.ok(Y.tend(g,ready));assert.ok(!Y.tend(g,ready));
 assert.equal(r.stock[1],4);assert.equal(S.plan(g).gap[1],0);
 const ticket=Y.order(g,0,Y.usable(g,0)[0]);assert.ok(Y.finish(g,P,ticket,3,'light'));
 assert.equal(r.stock[1],3);assert.deepEqual(r.prep,[0]);assert.deepEqual(H.roundTrip(g),g)
});
test('手动种植未浇水可补水，成熟先收，不覆盖其余两块生长期的作物',()=>{
 const h=H.get();assert.equal(Y.fieldPlan(h),null);assert.ok(Y.join(h));P.sleep(h);assert.ok(!Y.rain(h));assert.ok(Y.sow(h,0,0));
 assert.equal(Y.fieldPlan(h).actions[0].type,'water');assert.ok(Y.tend(h,Y.fieldPlan(h)));
 assert.equal(Y.inspect(h,0).water,h.day);
 const g=H.start(),r=g.revival,other=structuredClone(r.plots.slice(1));P.sleep(g);
 assert.ok(Y.tend(g,Y.fieldPlan(g)));assert.deepEqual(r.plots.slice(1),other);
 assert.deepEqual(r.stock,[3,0,0]);assert.deepEqual(H.roundTrip(g),g)
});
test('工作台鱼叉需解锁武器，仅扣一次钱和零件，存档沿用原装备成长线',()=>{
 const g=H.get('#play=H04'),cash=g.coins,parts=Y.availableParts(g),xp=g.xp;
 g.xp=9;assert.ok(!W.purchase(g,'part3'));g.xp=xp;
 assert.ok(W.purchase(g,'part3'));assert.ok(!W.purchase(g,'part3'));
 assert.equal(Y.availableParts(g),parts-3);assert.equal(g.coins,cash-48);
 assert.ok(Y.has(H.roundTrip(g),3));assert.deepEqual(H.roundTrip(g),g)
});
test('加长鱼叉只改变鱼叉范围，保留气瓶加成、其他武器和出招时序',()=>{
 for(const [xp,ultimate,level,radius] of [[0,false,0,68],[10,false,0,151],[10,false,1,165],[30,false,0,184],[30,true,0,264]]){
  const dive=harpoon=>window.createDive({xp,ultimate,level,harpoon});
  const a=dive(false),b=dive(true);
  assert.equal(a.inspectAim().radius,radius);assert.equal(b.inspectAim().radius,radius+(xp===10?18:0));
  assert.equal(b.state.airTime,a.state.airTime);a.skipEntry();b.skipEntry();a.cast();b.cast();
  assert.equal(a.state.cooldown,b.state.cooldown)
 }
});
