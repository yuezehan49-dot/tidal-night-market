'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createTideBattle}=require('../boss.js');

test('中、左、右三闸不追踪玩家，开闸前有完整一秒半红灯',()=>{
 for(const elite of [false,true]){
  const b=createTideBattle({elite}),s=b.state;
  b.update(.43);
  assert.equal(s.jets.length,1);
  assert.equal(s.jets[0].x,320);
  assert.equal(s.jets[0].cancel,elite);
  assert.equal(s.saves,Number(elite));
  b.update(1.489);assert.equal(s.hp,6);
  b.update(.002);assert.equal(s.hp,elite?6:5);
  b.update(.24,{dx:1});assert.deepEqual(s.jets.map(j=>j.x),[320,134]);
  b.update(1.63,{dx:-1});assert.deepEqual(s.jets.map(j=>j.x),[134,506]);
  assert.equal(s.jets[1].cancel,false)
 }
});
test('火力无法穿网，撑开的网口可用点击或方向键游出',()=>{
 for(const input of [{dx:1,dy:-1},{target:{x:485,y:215}}]){
  const b=createTideBattle({stage:1}),s=b.state;
  for(let i=0;i<10;i++){assert.equal(b.fire(),false);b.update(.03,{dy:-1})}
  assert.equal(s.remaining,15);assert.equal(s.trapped,true);assert.ok(s.y>=239);
  assert.equal(s.jets.length,0);b.update(1.17,input);
  assert.equal(s.trapped,false);assert.equal(b.fire(),true);
  assert.equal(s.remaining,14);assert.equal(new Set(s.targets.map(t=>Math.floor(t.y/20))).size,3);
  b.update(1);assert.equal(s.mines.length,1);assert.ok(s.mines[0].kind>=0)
 }
});
test('泵先息再开核心，每次散热最多破一层，未破损伤留到下轮',()=>{
 const b=createTideBattle({stage:2}),s=b.state;
 b.update(1.49);assert.equal(s.hp,6);assert.equal(b.fire(),false);
 b.update(.06);assert.equal(s.hp,4);assert.equal(s.overload,true);
 b.update(.63,{dy:-1});assert.equal(b.fire(),false);
 b.update(.33,{dy:-1});assert.equal(s.open,true);assert.equal(b.fire(),true);
 b.update(.32);assert.equal(b.fire(),true);assert.equal(s.remaining,16);
 b.update(2.6);assert.equal(s.open,false);assert.equal(s.wave,2);
 b.update(1.95,{target:{x:413,y:182}});assert.equal(s.open,true);
 for(let i=0;i<8;i++){b.fire();b.update(.31)}
 assert.equal(s.remaining,12);assert.equal(s.open,false);
 assert.equal(s.floorHp,12);assert.equal(s.openings,2);
 assert.equal(s.hits,6);assert.equal(s.hitsTaken,1);
});
test('不同帧率、支援、装备和舒缓选项下可逐段取胜，三轮躲避可全甲通过',()=>{
 const counts=[];
 for(const hz of [15,24,30,50,60,90,120])for(const tank of [false,true])for(const elite of [false,true])
 for(const relaxed of [false,true])for(const stage of [0,1,2]){
  let win=0;
  const b=createTideBattle({stage,tank,elite,relaxed,onClear:()=>win++}),s=b.state;
  for(let i=0;i<23*hz&&s.status!=='done';i++){
   const n=s.targets.find(t=>t.hp);
   const x=stage===0?(s.targets[0].hp?230:410):
    stage===1?(s.trapped?464:n?.x||320):(s.wave%2===1?413:320);
   const dest=stage===1&&s.trapped?268:196;
   b.fire();b.update(1/hz,{target:{x,y:dest}})
  }
  const label=JSON.stringify({stage,tank,elite,relaxed,hz});
  assert.equal(s.remaining,0,label);assert.equal(win,1,label);
  if(stage===2){assert.equal(s.openings,3,label);assert.equal(s.hp,s.maxHp,label)}
  counts.push(win)
 }
 assert.equal(counts.length,168)
});
test('静止硬扛耗尽护甲可重试同一关，回调不重复，刺豚保留',()=>{
 for(const stage of [0,1,2]){
  const failures=[],b=createTideBattle({stage,onFail:s=>failures.push(s)});
  b.update(60);b.update(60);assert.deepEqual(failures,[stage]);
  const c=createTideBattle({stage:failures[0],elite:true});
  c.update(.6);assert.equal(c.state.hp,c.state.maxHp);assert.equal(c.state.remaining,[14,15,18][stage]);
  if(!stage)assert.equal(c.state.saves,1)
 }
});
