'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model');
global.window={};require('../dive');require('./checkpoints');
function ocean(options={}){return window.createDive({zone:'D',xp:83,rescued:true,elite:true,hasLamp:true,ultimate:true,capacity:8,...options})}
test('潮汐之心轻点、半蓄、满蓄用同一出招，扩大实际净海范围，耗氧照旧',()=>{
 for(const t of [0,.1,.42,.84,1.1]){
  const d=ocean(),s=d.state;
  assert.equal(d.startCharge(),true);assert.equal(d.startCharge(),false);
  assert.equal(d.advanceCharge(t),t>=.84);assert.equal(s.charge,Math.min(1,t/.84));
  d.update(t,{});const oxygen=s.oxygen;
  assert.ok(d.cast());assert.equal(s.trash,t>=.42?6:5);
  assert.equal(s.chargedPulses,+(t>=.84));assert.equal(s.pulses,1);
  assert.equal(d.cast(),false);assert.equal(d.startCharge(),false);
  assert.equal(s.charging,false);assert.equal(s.charge,0);assert.equal(s.oxygen,oxygen);assert.equal(P.total(s.bag),8);
  const g=TideReview.make(7,P);P.settle(g,s);
  assert.ok(g.trial);assert.equal(g.clean,s.trash)
 }
});
test('蓄力可取消，可换回其他渔具，标记、普通武器、收招中均不误蓄',()=>{
 const d=ocean(),s=d.state;
 d.startCharge();d.advanceCharge(.67);d.cancelCharge();
 assert.equal(d.advanceCharge(.9),false);assert.equal(s.charge,0);assert.equal(s.pulses,0);
 d.startCharge();d.advanceCharge(.6);d.switchWeapon();assert.equal(s.charging,false);
 for(let i=1;i<=3;i++){assert.equal(s.weapon,i);assert.equal(d.startCharge(),false);d.switchWeapon()}
 assert.ok(d.mark(1));assert.equal(d.startCharge(),false);d.unmark();assert.ok(d.startCharge());
 for(const bad of [-2,Infinity,NaN,0])assert.equal(d.advanceCharge(bad),false);
 assert.equal(s.charge,0);assert.equal(P.total(s.bag),0);assert.equal(s.trash,0);assert.equal(s.pulses,0)
});
test('蓄力帧间隔不同，满蓄效果一致，容量按鱼篓上限截断',()=>{
 for(const hz of [24,30,60,120]){
  const d=ocean({capacity:4});d.startCharge();
  for(let i=0;i<Math.ceil(.84*hz);i++)d.advanceCharge(1/hz);
  assert.equal(d.state.charge,1);d.cast();assert.equal(d.state.chargedPulses,1);
  assert.equal(P.total(d.state.bag),4);assert.equal(d.state.trash,6)
 }
});
