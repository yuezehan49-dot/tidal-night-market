'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');

global.window=global.window||{};
require('../sprites.js');
const Art=window.Art;

function capture(drawFn){
 const rects=[];
 const colors=new Set();
 let sx=0,sy=0;
 const ctx={
  fillStyle:'#000000',
  save(){sx=0;sy=0},
  restore(){},
  scale(){},
  translate(x,y){sx+=x;sy+=y},
  fillRect(x,y,w,h){
   rects.push([sx+x,sy+y,w,h,this.fillStyle]);
   colors.add(this.fillStyle);
  }
 };
 drawFn(ctx);
 return {rects,colors};
}

test('主角岸上走路与颠勺具备 12 帧平滑循环，且不会落到地面以下',()=>{
 for(const act of ['idle','walk','cook','eat']){
  const frames=new Set();
  let low=-Infinity;
  for(let i=0;i<12;i++){
   const t=i/12;
   const {rects,colors}=capture(ctx=>Art.person(ctx,'hero',0,0,1,t,act,1));
   assert.ok(rects.length>40,`${act} frame ${i} should draw rich pixel details`);
   assert.ok(colors.has('#121d37'),'outline color preserved');
   for(const [,y,,h] of rects)low=Math.max(low,y+h-1);
   frames.add(rects.map(r=>r.join(',')).join('|'));
  }
  if(act==='walk'||act==='cook'){
   assert.ok(frames.size>=6,`${act} should have smooth multi-frame variation`);
  }
  assert.ok(low<=0,`${act} should not drop below ground line (low=${low})`);
 }
});

test('主角潜水精修支持游动/甩杆/受击三种高频姿态且画面清晰区分',()=>{
 const sigs={};
 for(const act of ['swim','cast','hurt']){
  const frames=new Set();
  for(let i=0;i<12;i++){
   const {rects,colors}=capture(ctx=>Art.diver(ctx,0,0,1,i/12,1,act));
   assert.ok(rects.length>40,`${act} should render full diver silhouette`);
   assert.ok(colors.has('#121d37'),`${act} keeps crisp pixel outline`);
   frames.add(rects.map(r=>r.join(',')).join('|'));
  }
  assert.ok(frames.size>=4,`${act} should animate smoothly across 12-frame cycle`);
  sigs[act]=capture(ctx=>Art.diver(ctx,0,0,1,0.25,1,act)).rects.map(r=>r.join(',')).join('|');
 }
 assert.notEqual(sigs.swim,sigs.cast,'cast pose differs from swim');
 assert.notEqual(sigs.swim,sigs.hurt,'hurt pose differs from swim');
 assert.notEqual(sigs.cast,sigs.hurt,'hurt pose differs from cast');
});
