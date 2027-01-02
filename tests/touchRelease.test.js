'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const Pad=require('../controls'),P=require('../model'),E=require('./entry'),C=require('../coast');
global.window={};require('../dive');
const finger=(pointerId,type='pointerdown')=>({type,pointerId,button:0,pointerType:'touch'});
test('出招指由最初的触点独占，第二指可移动但不能抢走蓄力或提前出叉',()=>{
 const grip=Pad.grip(),captures=[],key={setPointerCapture:i=>captures.push(i)};
 a.ok(grip.begin({...finger(7),isPrimary:false},key));
 a.equal(grip.begin(finger(8),key),false);
 a.equal(grip.end(finger(8,'pointerup')),'');a.ok(grip.active);
 a.equal(grip.end(finger(8,'lostpointercapture')),'');
 a.equal(grip.end(finger(7,'pointerup')),'release');
 a.equal(grip.end(finger(7,'lostpointercapture')),'');a.equal(grip.active,false);
 a.deepEqual(captures,[7])
});
test('鱼叉实战在绿区取消或失去触点时不进鱼篓，恢复瞄准后才可命中一次',()=>{
 const g=E.at('#play=H10',P).record,grip=Pad.grip();
 const dive=window.createDive({zone:'D',expedition:g,coast:C.survey(g,'D'),xp:g.xp,capacity:16,chest:true,hasLamp:true,
  elite:true,rescued:true,waste:g.waste,seed:12}),s=dive.state;
 for(const w of dive.survey().waste)w.done=true;
 const target=dive.survey().fish.find(f=>f.ai);
 Object.assign(target,{x:s.x+28,y:s.worldY,rare:true});
 a.ok(dive.equipWeapon(2,false));a.ok(dive.mark(target.id,target));
 for(const event of ['pointercancel','lostpointercapture','pointerup']){
  a.ok(grip.begin(finger(3),{}));a.ok(dive.startCharge());dive.advanceCharge(.54);
  a.equal(dive.inspectAim().take,1);
  a.equal(grip.begin(finger(9),{}),false);a.equal(grip.end(finger(9,'pointerup')),'');
  const end=grip.end(finger(3,event));
  if(end==='release')dive.cast();else {a.equal(end,'cancel');dive.cancelCharge()}
  a.equal(grip.end(finger(3,'pointerup')),'');a.equal(s.charging,false);
  a.equal(P.total(s.bag),event==='pointerup'?1:0)
 }
 a.equal(s.run.earned.perfect,1)
});
test('右键、触点失效与转屏不会卡住按键和摇杆，重用触点编号也可再次操作',()=>{
 const grip=Pad.grip(),stale={setPointerCapture(){throw Error('已取消')}};
 a.equal(grip.begin({...finger(1),button:2},{}),false);
 a.equal(grip.begin(finger(2),stale),false);a.equal(grip.active,false);
 a.ok(grip.begin(finger(2),{}));grip.reset();a.equal(grip.end(finger(2,'pointerup')),'');
 a.ok(grip.begin(finger(2),{}));a.equal(grip.end(finger(2,'pointerup')),'release');
 const pad=Pad.make({...stale,firstElementChild:{style:{}},addEventListener(){}},()=>a.fail('失效触点不应接管移动'));
 pad.start(finger(4));a.equal(pad.id,null);a.equal(pad.dx,0);a.equal(pad.dy,0)
});
