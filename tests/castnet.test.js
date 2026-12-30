'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const N=require('../castnet.js'),P=require('../model.js'),L=require('../landing.js');
global.window={};require('../dive.js');require('./checkpoints.js');
const base=()=>({x:286,worldY:144,rank:3,bag:[0,0,0,0],capacity:8,camera:0});
const fish=(id,x=345,y=140)=>({id,x,y});
const water=(opts={})=>window.createDive({allowCastNet:true,elite:true,rescued:true,chest:true,hasLamp:true,...opts});

test('网圈瞄准受绳长、水层、视口和边界约束，触控和方向键共用坐标',()=>{
 for(const s of [base(),{...base(),camera:760,x:35,worldY:1050},{...base(),camera:300,x:597,worldY:478}]){
  for(const upgraded of [false,true]){
   const h=N.create(s,{upgraded});
   for(let x=-500;x<=1000;x+=50)for(let y=-100;y<=1200;y+=50){
    assert(N.place(h,x,y));
    assert(Math.hypot(h.x-h.ox,h.y-h.oy)<=h.reach+.00001);
    assert(h.x>=20&&h.x<=620);assert(h.y>=Math.max(56,h.cam+21)&&h.y<=Math.min(1084,h.cam+338))
   }
   const old=[h.x,h.y];assert(!N.place(h,NaN,120));assert.deepEqual([h.x,h.y],old);
   N.step(h,.035,{target:{x:s.x,y:s.worldY-s.camera}},[]);assert.equal(h.x,s.x);assert.equal(h.y,s.worldY);
   N.step(h,.06,{dx:1,dy:-1},[]);assert(h.x>s.x&&h.y<s.worldY);assert.equal(h.phase,'aim')
  }
 }
 assert.equal(N.create({...base(),bag:[3,2,2,1]}),null)
});

test('筛鱼按订单上限留鱼，手动指定单种，等级未到或已入篓的鱼不重复选',()=>{
 const s={...base(),rank:2,capacity:3};
 const q=[1,0,1,1],h=N.create(s,{need:q,orders:true});
 const live=[fish(0,360),fish(0),fish(1,344),fish(2,393),fish(3,340),{...fish(0,348),caught:true},fish(2,547)];
 const old=structuredClone(live);
 assert.equal(h.filter,-2);assert.deepEqual(N.targets(h,live),[live[1],live[3]]);
 for(const id of [0,1,2,-1,-2]){
  assert(N.cycle(h));assert.equal(h.filter,id);
  const picked=N.targets(h,live);assert(picked.length<=3);
  if(id>=0)assert(picked.every(f=>f.id===id));else if(id===-1)assert.equal(picked.length,3)
 }
 assert.deepEqual(q,[1,0,1,1]);assert.deepEqual(live,old);
 const a=N.create(base(),{orders:true});assert.equal(a.filter,-1);assert(!a.modes.includes(-2))
});

test('合网刹那决定留下哪条鱼。甩网、展开、提起期间不能挪位置、换滤网、反复算账',()=>{
 const h=N.create(base()),a=fish(0),b=fish(1,611),alive=[a,b];
 assert.equal(N.close(h,alive),null);assert(N.toss(h));assert(!N.cycle(h));assert(!N.place(h,15,20));
 N.step(h,h.flight+h.opening,{},alive);
 assert(h.glow);assert.deepEqual(h.eligible,[a]);a.x=621;b.x=348;
 assert.deepEqual(N.close(h,alive),[b]);assert.equal(N.close(h,alive),null);
 N.step(h,1,{},alive);assert.equal(h.phase,'stowed');assert(!N.toss(h));assert(!b.caught)
});

test('两种节奏、不同帧率下都能提前接收网，或等到网圈收到底，只生成一份渔获',()=>{
 for(const relaxed of [true,false])for(const dt of [1/144,1/60,1/30,.075])for(const policy of ['early','late','wide']){
  const h=N.create(base(),{relaxed}),alive=[fish(1),fish(2,405)];
  assert(N.toss(h));let result=[];
  if(policy==='early'){assert.equal(N.close(h,alive),null);assert(h.queued)}
  for(let i=0;i<8/dt;i++){
   const take=N.step(h,dt,{},alive);
   if(take)result.push(take);
   if(policy==='wide'&&h.glow)result.push(N.close(h,alive))
  }
  assert.equal(h.phase,'stowed');assert.equal(result.length,1);assert.equal(result[0].length,policy==='wide'?2:1)
 }
});

test('满篓收口只升级一次，鱼不消耗两次，拉回网后才自动返港',()=>{
 const events=[],sound=[];
 const d=water({xp:8,capacity:1,onExit:why=>events.push(why),onReady:()=>sound.push('bell')});
 const s=d.state;assert(d.beginNet([1,0,0,0],true));assert(!d.mark(0));assert(!d.startCharge());
 assert.equal(d.switchWeapon(),1);assert.equal(s.hand.filter,0);
 const xy=[s.x,s.worldY];assert(d.pointNet(338,133));assert(d.cast());d.update(1.2,{dx:-1,dy:1});
 assert.deepEqual(sound,['bell']);assert.deepEqual([s.x,s.worldY],xy);assert.equal(s.xp,8);
 assert(d.cast());assert(!d.cast());assert.deepEqual(s.bag,[1,0,0,0]);
 assert.equal(s.netFish,1);assert.equal(s.netHauls,1);assert.equal(s.rank,2);assert.equal(s.weapon,2);assert.equal(s.xp,10);
 d.update(.2);assert.deepEqual(events,[]);d.update(.6);assert.deepEqual(events,['full']);
 d.update(1);assert(!d.cast());assert(!d.beginNet());assert.equal(s.xp,10)
});

test('首趟不开放，收起和空网不给经验，瞄准时氧气照常流逝',()=>{
 assert(!window.createDive().beginNet());
 const reason=[],d=water({xp:30,onExit:v=>reason.push(v)}),s=d.state;
 assert(d.beginNet());assert(d.cast());d.update(.6);assert(d.abortNet());assert.equal(s.netHauls,0);assert(!d.abortNet());
 assert(d.beginNet());for(let i=0;i<4;i++)assert(d.filterNet());
 assert.equal(s.hand.filter,3);assert(d.cast());d.update(1.05);assert(d.cast());d.update(.6);
 assert.equal(s.netHauls,1);assert.equal(s.netFish,0);assert.equal(s.xp,30);
 assert(d.beginNet());d.update(98);assert.deepEqual(reason,['oxygen']);assert.equal(s.oxygen,0);assert(!d.cast())
});

test('抛网没有救援伤害，不能借抛网跳过已经发生的刺豚警示和巨鱼冲撞',()=>{
 const d=water({elite:false,rescued:false,xp:35}),s=d.state;
 Object.assign(s,{x:514,worldY:762,camera:570});
 assert(d.beginNet());d.update(1);assert.equal(s.beacons[0].phase,'drift');
 d.abortNet();d.update(.65);assert.equal(s.beacons[0].phase,'warn');assert(!d.beginNet());
 d.update(2.2);assert(s.beacons[0].bumps);assert.equal(s.beacons[0].hp,3);
 const other=water({rescued:false,xp:44});
 Object.assign(other.state,{x:306,worldY:923,camera:747});
 assert(!other.beginNet());other.update(.65);assert(!other.beginNet());assert.equal(other.state.beacons[0].hp,3)
});

test('临时返航只带已入篓的鱼，不带预览、未合的网或额外经验',()=>{
 const g=TideReview.make(16,P),d=water({xp:g.xp,capacity:P.capacity(g)}),s=d.state;
 s.cargo=[];assert(d.beginNet([1,0,0,0],true));assert(d.cast());d.update(1.05);
 const before=L.prepare(g,s,false,{}).next;assert.deepEqual(before.stock,g.stock);assert.equal(before.xp,g.xp);
 assert(d.cast());const a=L.prepare(g,s,false,{}).next;d.update(.62);const b=L.prepare(g,s,false,{}).next;
 assert.deepEqual(a,b);assert.equal(a.stock[0],g.stock[0]+1);assert.equal(a.xp,g.xp+2);
 assert(!Object.hasOwn(a,'hand'));assert.deepEqual(P.readProgress(a),a)
});
