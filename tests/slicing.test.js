'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../slicing'),Pad=require('../controls');
test('案板三条切线，触屏、鼠标和竖屏横放都按厨房画布坐标逐一向下落刀',()=>{
 for(const [w,h] of [[667,375],[844,390],[1920,1080],[568,320]]){
  const width=Math.min(w,h*16/9)*.645,height=width*128/352;
  for(const rotate of [false,true])for(const touch of [false,true]){
   const rect={left:30.5,top:7.25,width:rotate?height:width,height:rotate?width:height};
   function point(x,y){
    const px=rect.left+rect.width*(rotate?1-y/128:x/352),py=rect.top+rect.height*(rotate?x/352:y/128);
    const a=Pad.local(rect,px,py,rotate);return [a.x*352,a.y*128]
   }
   const s=S.create();
   for(let n=0;n<3;n++){
    const id=13+n,x=[47,66,85][n];
    assert.equal(S.line(n),x);assert.equal(s.begin(id,...point(x-3,48),n,touch),true);
    s.move(id,...point(x,76));assert.ok(s.path.progress>.5&&s.path.progress<.6);
    s.move(id,...point(x+3,107));assert.ok(s.path.hit);
    assert.equal(s.end(id,...point(x+4,144)),'slice');assert.equal(s.path,null);
    assert.equal(s.end(id,...point(x,111)),null)
   }
  }
 }
});
test('错位、反划、横划与只划一半都不计数，轻点和快速下划均可单独完成一刀',()=>{
 const s=S.create();
 for(const [a,b,c,d] of [[66,51,66,113],[47,110,47,65],[47,59,99,59],[45,60,47,82],[47,20,47,101],[47,61,112,115]]){
  s.begin(4,a,b,0);assert.equal(s.end(4,c,d),'retry')
 }
 s.begin(1,47,60,0);s.move(1,47,86);s.move(1,47,65);assert.equal(s.end(1,47,111),'retry');
 s.begin(3,77,70,1);assert.equal(s.end(3,79,72),'tap');
 s.begin(4,85,92,2);assert.equal(s.end(4,88,110),'slice');
 s.begin(4,47,60,0);assert.equal(s.end(4,47,105),'slice')
});
test('按住期间第二指不抢刀，暂停、失焦、丢失指针或无效输入不会补刀',()=>{
 const s=S.create();
 for(const n of [-1,3,1.2,undefined,NaN])assert.equal(s.begin(1,47,67,n),false);
 for(const n of [-1,400,NaN,Infinity])assert.equal(s.begin(1,n,50,0),false);
 assert.equal(s.begin(13,47,60,0),true);
 assert.equal(s.begin(14,66,62,1),false);assert.equal(s.move(14,66,99),false);
 assert.equal(s.cancel(14),false);assert.equal(s.end(14,66,113),null);
 assert.equal(s.path.id,13);
 assert.equal(s.move(13,47,119),true);assert.equal(s.cancel(),true);
 assert.equal(s.end(13,47,122),null);
 s.begin(1,47,68,0);assert.equal(s.end(1,NaN,110),null);assert.equal(s.path,null)
});
