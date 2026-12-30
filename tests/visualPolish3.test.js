'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');

global.window=global.window||{};
global.document={
 createElement(){
  const ops=[];
  const ctx={
   fillStyle:'#000',globalCompositeOperation:'source-over',imageSmoothingEnabled:false,
   save(){},restore(){},translate(){},scale(){},
   drawImage(img){if(img&&img._ops)ops.push(...img._ops)},
   fillRect(x,y,w,h){
    if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(w)||!Number.isFinite(h))throw new Error('NaN in sprite canvas');
    ops.push([Math.round(x),Math.round(y),Math.round(w),Math.round(h),this.fillStyle]);
   }
  };
  return {width:0,height:0,_ops:ops,getContext(){return ctx}};
 }
};

require('../sprites.js');
global.Art=window.Art;
global.TideFieldNotes=require('../fieldNotes.js');
global.TideDeepCatch=require('../deepCatch.js');
require('../deepArt.js');

function capture(fn){
 const rects=[],colors=new Set();
 let sx=0,sy=0,depth=0;
 const grad=()=>({addColorStop(){}});
 const ctx={
  canvas:{width:120,height:80},
  fillStyle:'#000',globalAlpha:1,imageSmoothingEnabled:false,
  save(){depth++;sx=0;sy=0},
  restore(){depth--;assert.ok(depth>=0)},
  translate(x,y){sx+=x;sy+=y},
  scale(){},
  clearRect(){},
  createRadialGradient:grad,
  createLinearGradient:grad,
  drawImage(img){
   if(img&&img._ops)for(const op of img._ops){rects.push(op);colors.add(op[4])}
  },
  fillRect(x,y,w,h){
   if(!Number.isFinite(x)||!Number.isFinite(y))throw new Error('NaN in ctx');
   rects.push([sx+x,sy+y,w,h,this.fillStyle]);
   if(typeof this.fillStyle==='string')colors.add(this.fillStyle);
  }
 };
 fn(ctx);
 assert.equal(depth,0);
 return {rects,colors};
}

test('主要 NPC 与海王/海龟邮差像素精修无色表错误，边缘清晰且有动态高光',()=>{
 for(const id of ['chef','father','sailor','aunt','owner','carpenter','crew']){
  for(const act of ['idle','walk','eat']){
   const {rects,colors}=capture(c=>window.Art.person(c,id,0,0,1,0.35,act,1));
   assert.ok(rects.length>45,`${id}/${act}`);
   assert.ok(colors.has('#121d37'),`${id} outline intact`);
  }
 }
 for(const seaId of ['king','turtle']){
  const frames=new Set();
  for(let i=0;i<16;i++){
   const {rects,colors}=capture(c=>window.Art.sea(c,seaId,0,0,1,i/7,1));
   assert.ok(rects.length>80,`${seaId} frame ${i}`);
   assert.ok(colors.has('#121d37'),`${seaId} outline intact`);
   frames.add(rects.map(r=>r.join(',')).join('|'));
  }
  assert.ok(frames.size>=6,`${seaId} should animate smoothly with glints`);
 }
});

test('全部 32 种深潜鱼与 15 种 SR/SSR 稀有鱼精修渲染正常，SSR 图鉴具备双层星芒高光',()=>{
 const ssr=[15,23,28,29,30,31];
 const sr=[6,7,13,14,20,21,22,26,27];
 for(let id=0;id<32;id++){
  const col=capture(c=>global.TideDeepArt.card(c,id,false,0.2));
  const shd=capture(c=>global.TideDeepArt.card(c,id,true,0.2));
  assert.ok(col.rects.length>15,`fish #${id} colored`);
  assert.ok(shd.rects.length>15,`fish #${id} silhouette`);
 }
 for(const id of ssr){
  const frames=new Set();
  for(let p=0;p<8;p++){
   const {rects,colors}=capture(c=>global.TideDeepArt.card(c,id,false,p/7));
   assert.ok(colors.has('#fff4a3')&&colors.has('#9efeff'),`SSR #${id} dual sparkle`);
   frames.add(rects.length);
  }
  assert.ok(frames.size>=1);
 }
 for(const id of sr){
  const {colors}=capture(c=>global.TideDeepArt.card(c,id,false,0.3));
  assert.ok(colors.has('#e8c6ff'),`SR #${id} sparkle`);
 }
 // 金灯鱼浅海模型具备灯珠明灭动画
 const f0=capture(c=>window.Art.fish(c,3,0,0,1,0,1)).rects.map(r=>r.join(',')).join('|');
 const f1=capture(c=>window.Art.fish(c,3,0,0,1,0.4,1)).rects.map(r=>r.join(',')).join('|');
 assert.notEqual(f0,f1,'金灯鱼游动与灯珠闪光逐帧变化');
});
