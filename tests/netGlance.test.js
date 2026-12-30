'use strict';
const test=require('node:test'),a=require('node:assert/strict'),N=require('../navigation'),P=require('../model');
global.window={};require('../dive');
// 只摆放鱼的位置，仍由正式的潜水实例选鱼、升级、收网与记满篓。
function school(layout,opts={}){
 const d=window.createDive({elite:true,rescued:true,chest:true,hasLamp:true,...opts}),s=d.state;
 const pool=d.survey().fish;
 const fish=layout.map(([id,x,y=0],i)=>Object.assign(pool[i],{id,x:s.x+x,y:s.worldY+y}));
 for(const f of pool.slice(layout.length))f.caught=true;
 a.ok(d.mark(fish[0].id,fish[0]));d.unmark();
 return {d,s,fish}
}
const picked=d=>d.inspectAim().rows.map(o=>o.take);
function compare(d){
 const s=d.state,before=s.bag.slice(),xp=s.xp,q=d.inspectAim(),ids=picked(d);
 a.equal(q.block,'');a.ok(q.take);a.equal(q.take,P.total(ids));
 a.equal(s.inSight,q.take);a.ok(d.cast());a.equal(s.xp-xp,q.points);
 a.deepEqual(s.bag.map((m,i)=>m-before[i]),ids);
 a.equal(s.inSight,0);a.ok(s.cooldown);a.equal(d.inspectAim().take,0);
 a.equal(d.cast(),false);a.deepEqual(s.bag.map((m,i)=>m-before[i]),ids);
 return q
}
test('只剩一格先选近鱼，再选晚霞鲷，原来的银鳞鱼仍在海里',()=>{
 const {d,s,fish}=school([[0,19],[1,51],[0,26],[1,101]],{capacity:1,xp:7});
 const q=d.inspectAim();
 a.equal(q.pooled,3);a.equal(q.free,1);a.equal(q.points,2);
 a.deepEqual(picked(d),[1,0,0,0]);a.equal(d.fishingPoint(1),fish[1]);
 a.ok(d.mark(1,d.fishingPoint(1)));a.equal(s.near,1);a.equal(d.inspectAim().points,3);
 a.deepEqual(picked(d),[0,1,0,0]);a.equal(d.fishingPoint(1),fish[1]);
 compare(d);a.equal(s.xp,10);a.equal(s.weapon,2);a.equal(s.mark,null);
 a.equal(d.inspectAim().block,'full');a.equal(d.fishingPoint(0),null);
 a.ok(fish[1].caught);a.equal(d.survey().fish.length,3);a.equal(fish[0].caught,undefined)
});
test('水下暂停查看网圈没有副作用，取消追踪后仍按距离收鱼',()=>{
 const {d,s,fish}=school([[0,7],[1,40],[0,12]],{capacity:2});
 a.ok(d.mark(1));const before=structuredClone(s),view=d.inspectAim();
 a.deepEqual(picked(d),[1,1,0,0]);
 view.rows[0].take=200;view.rows[1].visible=0;
 a.deepEqual(picked(d),[1,1,0,0]);a.deepEqual(s,before);a.equal(d.elapsed,0);
 a.equal(d.fishingPoint(1),fish[1]);d.unmark();
 a.deepEqual(picked(d),[2,0,0,0]);compare(d);a.equal(fish[1].caught,undefined)
});
test('锁定圈外目标时不能误捞近鱼，追踪到位后仍须手动出招',()=>{
 const {d,s,fish}=school([[0,22],[1,150],[0,53]],{capacity:1});
 a.ok(d.mark(1,fish[1]));a.equal(d.inspectAim().block,'chasing');a.equal(s.inSight,0);
 a.equal(d.cast(),false);a.equal(P.total(s.bag),0);
 for(let n=0;n<250&&!s.markReady;n++)d.update(1/60,N.steering(s,N.tracking(s,P))||{});
 a.ok(s.markReady);a.equal(P.total(s.bag),0);a.deepEqual(picked(d),[0,1,0,0]);compare(d)
});
test('各档渔具、射程边缘、鱼种等级和舒缓模式都使用实际圈径',()=>{
 for(const xp of [0,10,30])for(const level of [0,1])for(const relaxed of [false,true]){
  const r=xp===30?184+14*level:xp===10?151+14*level:68+18*level+18*Number(relaxed);
  const {d,s}=school([[0,r],[1,r+.01],[2,21],[3,10],[0,1,202]],{xp,level,relaxed});
  const q=d.inspectAim();a.equal(q.radius,r);a.equal(q.rows[0].visible,1);a.equal(q.rows[1].pooled,0);
  a.equal(q.rows[2].open,xp>=10);a.equal(q.rows[3].open,xp>=30);a.equal(q.rows[0].pooled,1);
  a.equal(q.take,1);a.equal(s.near,xp===0?0:xp===10?2:3);
  if(xp<30)a.equal(d.fishingPoint(3),null);
  compare(d)
 }
});
test('鱼叉和声波炮只取锁定的一尾，切回渔网时重新数圈中鱼',()=>{
 for(const xp of [10,30]){
  const {d,s}=school([[0,5],[0,17],[1,42],[2,83]],{xp});
  a.equal(s.inSight,1);a.ok(d.mark(1));a.deepEqual(picked(d),[0,1,0,0]);
  d.switchWeapon();a.equal(s.weapon,1);a.deepEqual(picked(d),[2,1,0,0]);compare(d)
 }
});
test('潮汐之心蓄力扩大圈径但不越过剩余容量，恢复期间不亮下一批',()=>{
 const {d,s}=school([[0,115],[1,280],[1,300],[2,312],[3,327]],{capacity:4,xp:30,ultimate:true});
 a.equal(d.inspectAim().take,1);a.ok(d.startCharge());
 a.equal(d.advanceCharge(.47),false);d.update(1/60);a.equal(d.inspectAim().take,4);
 a.equal(d.advanceCharge(.37),true);d.update(1/60);
 a.equal(d.inspectAim().pooled,5);compare(d);a.equal(s.chargedPulses,1)
});
test('宝箱、鱼灯、手抛网、救援与回收优先，均不预告误捕渔获',()=>{
 for(const scene of ['chest','lamp','hand','rescue','waste']){
  const {d,s,fish}=school([[0,10]],{xp:30,allowCastNet:true,chest:scene!=='chest',hasLamp:scene!=='lamp',elite:scene!=='rescue'});
  if(scene==='chest'||scene==='lamp'){
   Object.assign(s,{x:scene==='lamp'?332:240,worldY:scene==='lamp'?816:480,camera:scene==='lamp'?660:322});
   Object.assign(fish[0],{x:s.x,y:s.worldY});d.mark(0);d.unmark()
  }
  if(scene==='hand')a.ok(d.beginNet());
  if(scene==='rescue'){Object.assign(s.beacons[0],{x:s.x+42,y:s.worldY});d.mark(0);d.unmark()}
  if(scene==='waste')a.ok(d.mark(-1));
  const q=d.inspectAim();a.equal(q.block,['chest','lamp'].includes(scene)?'treasure':scene);
  a.equal(q.take,0);a.equal(q.points,0);a.equal(s.inSight,0);a.equal(P.total(s.bag),0)
 }
});

test('沿梯入水、跳过木梯和蓄力取消在同一帧更新数字和下一招目标',()=>{
 for(const skip of [true,false]){
  const d=window.createDive({firstNet:true,arrive:true});
  a.equal(d.inspectAim().block,'ladder');a.equal(d.state.inSight,0);
  if(skip)d.skipEntry();else d.update(d.state.entering);
  a.equal(d.inspectAim().take,1);a.equal(d.state.inSight,1);compare(d)
 }
 const {d,s}=school([[0,30],[1,295],[2,337]],{xp:30,ultimate:true});
 a.equal(s.inSight,1);a.ok(d.startCharge());
 d.advanceCharge(.35);a.equal(s.inSight,2);a.equal(s.inSight,d.inspectAim().take);
 d.advanceCharge(.49);a.equal(s.inSight,3);
 d.cancelCharge();a.equal(s.inSight,1);
 compare(d);a.equal(s.recovery,1);d.update(.65);a.equal(s.recovery,0)
});
test('三片水域、四种渔具和三种帧率下，追鱼所见与入篓逐尾一致',()=>{
 const random=Math.random;let count=0;
 try{
  for(const zone of ['D','B','C'])for(const fps of [15,30,60])for(const weapon of [1,2,3,4])for(let j=0;j<5;j++){
   let seed=zone.charCodeAt(0)+fps*63+weapon*31+j;
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const d=window.createDive({zone,xp:[0,0,10,30,40][weapon],level:j%2,capacity:1+j,relaxed:j===4,ultimate:weapon===4});
   const s=d.state,ref=d.fishingPoint(1);a.ok(ref);a.ok(d.mark(1,ref));
   for(let k=0;k<fps*9&&!s.markReady;k++){
    const q=d.inspectAim();a.equal(q.take,0);a.equal(q.take,s.inSight);
    d.update(1/fps,N.steering(s,N.tracking(s,P))||{})
   }
   a.equal(s.markReady,true);a.equal(ref.caught,undefined);
   compare(d);a.ok(ref.caught);count++
  }
 }finally{Math.random=random}
 a.equal(count,180)
});
