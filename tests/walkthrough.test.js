'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const T=require('../walkthrough.js');
test('老屋木梯逐级连接两层，方向键上下楼和点地面使用同一条路',()=>{
 for(const hz of [15,30,60,120]){
  const w=T.make('room',[123,172]),actor=w.actor,seen=new Set();
  let last={...actor};
  for(const direction of [1,-1]){
   for(let i=0;i<hz*3;i++){
    w.tick(1/hz,0,direction);seen.add(w.placeName());
    assert.ok(Math.hypot(actor.x-last.x,actor.y-last.y)<=212/hz+.01);
    last={...actor}
   }
   assert.equal(w.placeName(),direction===1?'一楼':'二楼')
  }
  assert.ok(seen.has('正在上楼')&&seen.has('正在下楼'));
  w.stepTo(189,310);
  for(let j=0;j<3*hz;j++)w.tick(1/hz);
  assert.equal(w.placeName(),'一楼');assert.ok(Math.abs(actor.x-189)<3);
  w.tick(.6,-1);assert.ok(actor.x<189);w.tick(.6,1);assert.ok(actor.x>189)
 }
});
test('点物件只在走到后触发，一个动作不能重复结算。反向时取消自动走，减少动效时直接互动',()=>{
 let calls=0;const after=()=>calls++;
 const w=T.make('room',T.objects[0].stand);
 w.stepTo(...T.objects[1].stand,after);w.tick(.17);
 assert.equal(calls,0);w.tick(.1,-1);w.tick(6);assert.equal(calls,0);
 w.stepTo(...T.objects[1].stand,after);w.tick(2.8);w.tick(1);assert.equal(calls,1);
 w.stepTo(...T.objects[2].stand,after);
 w.stepTo(...T.objects[2].stand,after);w.tick(2);assert.equal(calls,2);
 const s=T.make('room',T.objects[0].stand,{steady:true});
 s.stepTo(...T.objects[1].stand,after);assert.equal(calls,3);assert.equal(s.placeName(),'一楼')
});
test('长桌先按 E 遵循原次序，手动行走后按距离选取尚未交谈的人',()=>{
 const guests=[{x:487},{x:163},{x:406},{x:541}];
 const w=T.make('guests',[338,231]);
 assert.equal(w.focus(guests),guests[0]);
 w.tick(1,-1);assert.equal(w.focus(guests),guests[1]);
 w.stepTo(541,201);w.tick(3);
 assert.equal(w.focus(guests),guests[3]);assert.equal(w.focus(guests.slice(0,3)),guests[0]);
 const counter=T.make('counter',[236,201]);
 for(const [index,key] of ['apron','reach','meal'].entries()){
  let visited=0;counter.stepTo(T.seats[key],201,()=>visited++);counter.tick(2);
  assert.equal(visited,1);assert.equal(counter.placeName(),['老摊主身旁','碗架前','面锅边'][index])
 }
});
test('解围裙、取碗和端面动作在所有帧率下收束，架上碗落到手边再带回灶台',()=>{
 for(const k of ['apron','reach','meal']){
  const length=T.lengths[k],start=T.gesture(k,-1),end=T.gesture(k,length);
  assert.equal(start.p,0);assert.equal(start.end,false);assert.equal(end.end,true);
  assert.deepEqual(end,T.gesture(k,100));
  for(const hz of [15,30,60,120]){
   let prev=start;
   for(let i=1;i<Math.ceil(length*hz)+1;i++){
    const a=T.gesture(k,i/hz);
    assert.ok(a.p>=prev.p);assert.ok(Math.hypot(a.x-prev.x,a.y-prev.y)*hz<400);
    if(k==='reach'&&a.y<110)assert.ok(a.x>493);
    if(k==='meal')assert.ok(a.x-235-a.step<70);
    prev=a
   }
   assert.equal(prev.end,true)
  }
 }
 const bowl=T.gesture('reach',2),noodles=T.gesture('meal',0);
 assert.equal(bowl.x,T.seats.reach-16);assert.equal(bowl.y,159);
 assert.equal(noodles.x,231);assert.equal(noodles.y,198);
 assert.equal(T.gesture('meal',2).x,377)
});
test('三种捎法的道具各归其位，倒翻到上一句时不会提前推回铜板或摊出姜片',()=>{
 for(const brief of [false,true]){
  const pose=(branch,line,t=3,fixed=false)=>T.familyPose('3.2-'+branch,line,t,brief,fixed);
  assert.equal(pose('直说',1).refund,0);assert.equal(pose('直说',2).refund,1);
  assert.equal(pose('圆场',0).slices,0);assert.equal(pose('圆场',1).slices,1);
  const before=pose('挪碗',0,0),mid=pose('挪碗',0,.23),after=pose('挪碗',0);
  assert.equal(before.stools,true);assert.ok(mid.bowls[0].x>before.bowls[0].x);
  assert.equal(mid.bowls[1].x,before.bowls[1].x);
  assert.equal(after.gap,63);assert.equal(after.reach,1);assert.equal(after.sticks,1);assert.equal(after.stools,false);
  assert.equal(pose('挪碗',1).reach,0);
  for(const [k,i] of [['挪碗',0],['圆场',1],['直说',2]]){
   const s=pose(k,i,0,true);assert.deepEqual(s,pose(k,i));assert.ok([s.reach,s.slices,s.refund].reduce((a,b)=>a+b)===1)
  }
 }
});
