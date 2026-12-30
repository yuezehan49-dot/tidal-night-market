'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const L=require('../lens'),T=require('../controls');
const at=(x,y=.5)=>({x,y});
const image=()=>({x:320,y:180,z:0,cam:0,life:[[1,384,221,-1,0,0]]});
function fingers(){
 const h=L.gestures();let p=image();
 const travel=(i,pt)=>p=h.move(p,i,pt)||p,up=(i,drop=false)=>p=h.up(p,i,drop)||p;
 const start=(i,q=at(.5),kind='touch')=>h.down(p,i,q,kind);
 const span=(n,c=.5,d=.5)=>{travel(1,at(c-n/2,d));travel(2,at(c+n/2,d));return L.frame(p).mag};
 return {h,start,travel,up,span,get shot(){return p}}
}
test('两指依次经过五档，向外和向内各走一趟，未改动底片与鱼群',()=>{
 const f=fingers(),old=f.shot;
 f.start(1,at(.43));f.start(2,at(.57));
 for(const mag of [1,1.5,2,3,4,4,3,2,1.5,1]){
  assert.equal(f.span(.14*mag),mag);assert.equal(f.shot.x,320);assert.equal(f.shot.y,180)
 }
 assert.equal(f.up(2),f.up(1));assert.deepEqual(old,image());assert.deepEqual(f.shot,old)
});
test('放大时夹住的鱼停在两指中间，平移与竖屏横放都按实际坐标，边沿不越界',()=>{
 for(const [width,height] of [[667,375],[390,844],[1200,800],[844,390]]){
  for(const turned of [true,false]){const f=fingers(),rect={left:17,top:9,width,height};
   const physical=(x,y)=>T.local(rect,17+width*(turned?1-y:x),9+height*(turned?x:y),turned);
   f.start(1,physical(.54,.6));f.start(2,physical(.66,.6));
   f.travel(1,physical(.23,.4));f.travel(2,physical(.71,.4));
   const p=f.shot,r=L.frame(p);assert.equal(r.mag,4);
   assert.ok(Math.abs(r.x+.47*r.w-384)<=.5);assert.ok(Math.abs(r.y+.4*r.h-216)<=.5);
   for(const x of [-3,3])for(const y of [-2,2]){
    f.travel(1,physical(x,y));f.travel(2,physical(x+.56,y));
    const q=L.frame(f.shot);assert.ok(q.x>=0&&q.y>=0&&q.x+q.w<=640&&q.y+q.h<=360)
   }
  }
 }
});
test('反向松开、取消或第三指落下都不误触轻点，余下一指可以继续拖动',()=>{
 for(const id of [1,2])for(const cancel of [true,false]){
  const f=fingers();f.start(1,at(.4));f.start(2,at(.6));f.span(.4);
  assert.equal(f.start(3,at(0,0)),false);const p=f.shot;
  assert.equal(f.up(3),p);assert.equal(f.up(id,cancel),p);assert.equal(f.up(id,true),p);
  f.travel(3-id,at(id===1?.74:.34));assert.equal(f.shot.z,2);assert.ok(f.shot.x<p.x);
  const before=f.shot;assert.equal(f.up(3-id),before);assert.ok(f.start(id,at(.5,.5)));
  assert.equal(f.up(id,true),before)
 }
});
test('轻点、单指拖动、鼠标及笔保留原手感，缩回一倍后余指不会把画面再次放大',()=>{
 for(const type of ['touch','pen','mouse']){
  const f=fingers(),p=f.shot;assert.equal(f.start(1,at(.6,.614),type),true);
  assert.equal(f.start(1,at(.4,.36),type),false);
  if(type!=='touch')assert.equal(f.start(2,at(.72,.1)),false);
  f.travel(1,at(.603,.615));assert.deepEqual(f.up(1),L.tap(p,.6,.614));
  assert.equal(L.find(f.shot).stars,3);
  f.start(1,at(.5),type);f.travel(1,at(.38));assert.equal(f.shot.x,410);f.h.clear();
  const prior=f.shot;assert.equal(f.up(1),prior)
 }
 const f=fingers();f.start(1,at(.4));f.start(2,at(.6));f.span(.49);f.span(.2);f.up(2);f.travel(1,at(.33));f.up(1);
 assert.deepEqual(f.shot,image());
 const a=fingers();a.start(1);a.travel(1,at(.42));assert.equal(a.up(1).z,1)
});
test('重合的两个触点先分开才缩放，细微晃动不会来回换档，非法坐标忽略',()=>{
 const f=fingers();assert.ok(!f.start(1,at(NaN)));f.start(1);f.start(2);f.travel(2,at(.505));
 assert.equal(f.shot.z,0);f.travel(2,at(.7));assert.equal(f.shot.z,0);
 f.travel(2,at(.749));assert.equal(f.shot.z,0);f.travel(2,at(.76));assert.equal(f.shot.z,1);
 for(const x of [.748,.75,.74,.747,.742]){f.travel(2,at(x));assert.equal(f.shot.z,1)}
 const before=f.shot;assert.equal(f.travel(2,at(Infinity)),before);
 f.travel(2,at(.71));assert.equal(f.shot.z,0)
});
