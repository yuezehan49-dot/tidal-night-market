'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
global.window={};
global.Image=class PNG {
 set src(v){
  this.path=v;
  const buf=fs.readFileSync(path.join(__dirname,'..',v));
  assert.equal(buf.toString('ascii',1,4),'PNG');
  this.naturalWidth=buf.readUInt32BE(16);
  this.naturalHeight=buf.readUInt32BE(20);
  this.color=buf[25];
 }
};
require('../pictures.js');
const H=window.TidePaint;
function mock(){
 const calls=[];
 const fn=key=>(...args)=>calls.push([key,...args]);
 const ctx={save:fn('save'),restore:fn('restore'),clearRect:fn('clear'),drawImage:fn('image')};
 const canvas={getContext:()=>ctx};
 return {calls,ctx,canvas,view:{r:fn('rect'),light:fn('light'),steam:fn('steam')}};
}
test('五章和终战封面独立、次序正确、没有沿用夜市占位图',()=>{
 assert.deepEqual(H.chapters,['first','second','third','fourth','boss','fifth']);
 const keys=H.chapters.concat('kitchen','market','wreck','storm','banquet','counter');
 const files=keys.map(k=>H.image(k));
 assert.equal(new Set(files.map(o=>o.path)).size,12);
 for(const src of files)assert.equal(src.naturalWidth*9,src.naturalHeight*16);
 assert.match(H.image('fifth').path,/一条鱼两碗面/);
});
test('九个头像只取原立绘内的正方形区域，分开的新头像没有串角',()=>{
 const boxes={};
 for(const id of ['king','turtle','aunt','cat','hero','chef','owner','sailor','father']){
  const {calls,canvas}=mock();
  assert.equal(H.face(canvas,id),true);
  const [,src,x,y,w,h,l,t,dw,dh]=calls.find(([key])=>key==='image');
  assert.equal(src.color,6);
  assert.ok(x>=0&&y>=0&&x+w<=src.naturalWidth&&y+h<=src.naturalHeight,id);
  assert.equal(w,h);
  assert.deepEqual([l,t,dw,dh,canvas.width,canvas.height],[0,0,160,160,160,160]);
  boxes[id]={src,x,end:x+w};
 }
 for(const [a,b] of [['king','turtle'],['aunt','cat']]){
  assert.equal(boxes[a].src,boxes[b].src);
  assert.ok(boxes[a].end<=boxes[b].x);
 }
 assert.equal(H.face(mock().canvas,'不存在'),false);
});
test('海战、长桌宴、两碗面场景有动效，减弱动态时画面固定',()=>{
 const draw=(key,t,still)=>{
  const {calls,ctx,view}=mock();
  assert.ok(H.scene(ctx,view,key,t,still));
  assert.deepEqual(calls[0],['image',H.image(key),0,0,640,360]);
  assert.equal(calls.at(-1)[0],'restore');
  assert.ok(calls.some(([k])=>k==='light'));
  assert.equal(calls.some(([k])=>k==='steam'),key!=='storm');
  return calls;
 };
 for(const id of ['storm','banquet','counter']){
  assert.deepEqual(draw(id,.5,true),draw(id,2,true));
  assert.notDeepEqual(draw(id,.5,false),draw(id,2,false));
 }
});
test('老罗在码头、走路和吃饭时使用同一套雨衣，提灯不会落到栈桥下面',()=>{
 require('../sprites.js');
 let low=-Infinity,sy,colors;
 const ctx={save(){sy=0},scale(){},translate(x,y){sy+=y},restore(){},fillRect(x,y,w,h){low=Math.max(low,sy+y+h-1);colors.add(this.fillStyle)}};
 for(const act of ['idle','walk','eat']){
  colors=new Set();
  for(let i=0;i<128;i++)window.Art.person(ctx,'aunt',0,0,1,i/17,act,1);
  assert.ok(colors.has('#ffce42')&&colors.has('#ec9b49'),act);
 }
 assert.equal(low,0);
});
