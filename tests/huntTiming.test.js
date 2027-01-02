'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const H=require('../fishHunt'),R=require('../tideRun'),P=require('../model'),S=require('./entry');
global.window={};require('../dive');
const sea=(g,seed,zone,xp,settings={})=>window.createDive({zone,seed,xp,expedition:g,capacity:16,
 chest:true,hasLamp:true,elite:true,rescued:true,...settings});
function focus(weapon,group,extra={}){
 const g=S.at('#play=H10',P).record,d=sea(g,7,'D',g.xp,{ultimate:true,...extra}),s=d.state;
 d.skipEntry();const pool=d.survey().fish;
 for(const w of d.survey().waste)w.done=true;
 const list=group.map(([id,offset,move,rare],i)=>{
  const f=pool[i],x=s.x+offset,y=s.worldY;
  Object.assign(f,{x,y,id,homeX:x,homeY:y,swimY:y,rare,first:false,lampIndex:null,migrant:null});
  H.init(s.run,[f],false);f.ai.move=move;f.window=['turn','gather','rest'].includes(move);f.surge=move==='dash';
  return f
 });
 for(const other of pool.slice(group.length))other.caught=true;
 a.ok(d.equipWeapon(weapon));a.ok(d.mark(list[0].id,list[0]));
 return {s,d,list}
}
test('三片海域各 120 张海图，三个装备等级都有至少一尾能追的异色鱼，教学期不强插',()=>{
 const g=P.newGame();a.ok(!sea(g,2,'D',0).survey().fish.some(f=>f.rare));
 g.sold=2;
 for(const zone of ['D','B','C'])for(const xp of [0,10,30])for(let seed=0;seed<120;seed++){
  const d=sea(g,seed,zone,xp),rare=d.survey().fish.filter(f=>f.rare),open=rare.find(f=>f.id<=d.state.rank);
  a.ok(open,[zone,xp,seed].join());a.ok(rare.length<=3);
  a.equal(new Set(rare.map(f=>R.at(f.y))).size,rare.length);
  a.ok(d.mark(open.id,open));a.equal(d.state.mark.ref,open)
 }
});
test('读秒按真实动作相位计时，合群与折返在 15 到 120 帧的开合时刻都与判定一致',()=>{
 for(const fps of [15,30,60,120])for(const relaxed of [false,true])for(const id of [0,1]){
  const r=R.layout({seed:56,relaxed}),f={id,x:300,y:233,dir:1,speed:28},p={x:230,y:226};
  H.init(r,[f],false);let previous=null,flips=0;
  for(let n=0;n<fps*12;n++){
   H.swim(f,p,r,n/fps,1/fps);
   const q=H.timing(f,r);
   a.equal(q.ready,H.isOpen(f));a.ok(q.fill>=0&&q.fill<=1);
   if(previous&&previous.ready!==q.ready){flips++;a.ok(previous.left<=1/fps+1e-8)}
   previous=q
  }
  a.ok(flips>=4)
 }
});
test('伏击预判玩家移动，蓄势后不改方向；逃跑鱼遇礁转向留出时间用声波反制',()=>{
 const r=R.layout({seed:9});
 const f={id:2,x:320,y:300,speed:25,dir:-1};
 H.init(r,[f],false);f.ai.wait=0;
 H.swim(f,{x:302,y:306,vx:130,vy:125},r,.02,.02);a.equal(f.ai.move,'warn');a.equal(f.ai.hx,1);a.ok(f.ai.hy>0);
 const t=H.timing(f,r);a.equal(t.name,'将扑来');a.equal(H.counter(f),true);
 for(let i=0;i<31;i++)H.swim(f,{x:280,y:260},r,(i+2)*.02,.02);
 a.equal(f.ai.move,'dash');a.equal(f.dir,1);a.equal(H.counter(f),true);
 const gold={id:3,x:57,y:220,speed:30,dir:1};
 H.init(r,[gold],false);gold.ai.wait=0;
 H.swim(gold,{x:111,y:245},r,.01,.01);
 // 9 号海图左上方是礁壁，沿下方缺口离开。
 a.ok(R.limits(r,155,23)[0]>gold.x);a.ok(R.limits(r,285,23)[0]<gold.x);
 a.equal(H.timing(gold,r).name,'将下潜');a.ok(Math.abs(gold.ai.hx)<.5);a.ok(gold.ai.hy>0);
 for(let i=0;i<46;i++)H.swim(gold,{x:111,y:245},r,(i+2)*.02,.02);
 a.equal(gold.ai.move,'rest');a.ok(gold.y>250);a.ok(H.timing(gold,r).ready)
});
test('合群时锁定鱼的网圈增加 24，网圈试算、鱼篓容量、命中和巧捕入账一致',()=>{
 for(const move of ['swim','gather']){
  const {d,s}=focus(1,[[0,12,move],[0,81,move],[0,89,move]],{capacity:2});
  const n=move==='gather'?2:1;
  a.equal(d.inspectAim().radius,n===2?92:68);a.equal(d.inspectAim().take,n);
  a.equal(s.inSight,n);a.ok(d.cast());a.equal(P.total(s.bag),n);a.equal(s.strike.perfect,n===2?2:0);
  a.equal(!!s.strike.surround,n===2);a.equal(R.value(s.run.earned),n===2?4:0)
 }
});
test('鱼叉精准命中后两秒再瞄准会放宽绿区，已开始的瞄准不跳变，取消或换武器不重复结算',()=>{
 const {d,s,list}=focus(2,[[1,30,'swim',true],[1,70,'swim',true]]);
 const base=H.green(s);a.ok(d.startCharge());d.advanceCharge(.52);a.ok(d.cast());a.ok(s.strike.link);
 d.update(1.93);a.ok(d.mark(1,list[1]));a.ok(d.startCharge());a.ok(H.green(s).lo<base.lo);
 d.update(.32);d.advanceCharge(.32);a.equal(s.linkTime,0);
 a.ok(H.charged(s));a.ok(s.charge<base.lo);a.equal(d.inspectAim().take,1);
 a.ok(d.cast());a.equal(s.run.earned.rare[1],2);a.equal(s.run.earned.perfect,2);
 a.ok(d.equipWeapon(1));a.equal(s.linkTime,0);a.deepEqual(H.green(s),base);
 const next=focus(2,[[1,39,'turn'],[1,67,'swim']]);
 a.ok(next.d.cast());next.d.update(2.1);a.equal(next.s.linkTime,0);a.deepEqual(H.green(next.s),base)
});
test('声波反制窗口扩大震停圈，锁定目标一键换网，未反制沿用原震停时间，普通轮换仍可用潮汐之心',()=>{
 for(const move of ['swim','warn','dash']){
  const {s,d,list}=focus(3,[[2,30,move,true],[0,138,'swim'],[1,175,'swim']]);
  const timed=move!=='swim';a.equal(s.inSight,0);a.ok(d.cast());
  a.equal(!!s.strike.counter,timed);a.equal(s.strike.stun,timed?2:1);
  a.equal(list[0].stun,timed?2.4:1.68);a.equal(list[2].stun,0);
  a.equal(H.timing(list[0],s.run).left,list[0].stun);
  a.ok(H.toNet(s));a.equal(d.switchWeapon(),1);a.equal(s.mark.ref,list[0]);d.update(.54);
  a.ok(H.surround(s));a.ok(d.cast());a.equal(s.bag[2],1);a.equal(s.run.earned.rare[2],1);
  a.ok(d.equipWeapon(3));a.equal(d.switchWeapon(),4)
 }
});
test('海藻回廊当趟加成降低鱼速，不篡改动作节拍或既有蓝图',()=>{
 for(const id of [0,1,2,3]){
  const r=R.layout({seed:83}),f={id,x:267,y:243,speed:23,dir:1};H.init(r,[f],false);
  const other=structuredClone(f),p={x:361,y:244};
  H.swim(f,p,r,.9,1/30);r.active[1]=true;H.swim(other,p,r,.9,1/30);
  a.ok(Math.abs((f.x-267)*.8-(other.x-267))<1e-8);a.equal(other.ai.move,f.ai.move);a.deepEqual(H.timing(f,r),H.timing(other,r));a.deepEqual(r.perks,[false,false,false])
 }
});
