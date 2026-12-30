'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const S=require('../stovetop'),{local}=require('../controls');
test('六道菜的往返火候、两种速度与原来每帧的评级一致，回程的早晚相反',()=>{
 for(let dish=0;dish<6;dish++)for(const slow of [false,true]){
  const t=(1.65-dish*.065)*(slow?1.5:1);
  for(let n=0;n<4200;n++){
   const elapsed=n/180,s=S.heat(elapsed,dish,slow);
   const x=1-Math.abs(1-elapsed/t%2),offset=Math.abs(x-.5);
   a.equal(s.aim,x);a.equal(s.quality,offset<=.12?3:offset<=.28?2:1);
   a.equal(s.side==='hit',s.quality===3)
  }
  for(const [frac,side] of [[.12,'early'],[.32,'early'],[.5,'hit'],[.68,'late'],[.98,'late']]){
   const q=S.heat(t*frac,dish,slow),r=S.heat(t*(2-frac),dish,slow);
   a.equal(q.dir,1);a.equal(r.dir,-1);a.equal(q.quality,r.quality);
   a.equal(q.side,side);a.equal(r.side,({early:'late',late:'early',hit:'hit'})[side])
  }
 }
});
test('上划只在锅边有效，轻点保留，横划、反向与中途撤回不补一次翻面',()=>{
 const h=S.create();
 const start=()=>a.ok(h.begin(1,185,85,2));
 start();a.equal(h.end(1,185,84),'heat');a.equal(h.end(1,185,84),null);
 start();a.ok(h.move(1,185,75));a.equal(h.path.lift,.5);a.ok(!h.path.ready);
 a.ok(h.move(1,180,58));a.ok(h.path.ready);a.equal(h.end(1,184,60),'heat');
 for(const [x,y] of [[190,70],[189,103],[228,53],[178,-2]]){
  start();a.equal(h.end(1,x,y),'retry')
 }
 start();h.move(1,182,36);a.equal(h.end(1,185,85),'retry');
 h.begin(2,71,86,2);a.equal(h.end(2,71,56),'retry');
 h.begin(2,224,82,2);a.equal(h.end(2,206,56),'heat')
});
test('调味只认罐子或从罐子拖到锅口。空白、另一个罐子和手指撤回都不能出菜',()=>{
 const h=S.create();
 for(const [x,y] of [[276,20],[303,40],[290,120],[250,90],[180,80],[323,92]])a.equal(h.begin(7,x,y,4),false);
 for(const [x,taste] of [[277,'light'],[302,'spicy']]){
  for(const dir of [false,true]){
   const map=(x,y)=>{
    const p=dir?local({left:2,top:3,width:128,height:352},130-y,3+x,true):local({left:4,top:5,width:704,height:256},4+x*2,5+y*2);
    return [p.x*352,p.y*128]
   };
   const start=()=>a.ok(h.begin(9,...map(x,84),4));
   start();a.equal(h.end(9,...map(x,85)),taste);
   start();a.ok(h.move(9,...map(245,70)));a.ok(!h.path.ready);
   a.ok(h.move(9,...map(197,80)));a.ok(h.path.ready);
   a.equal(h.end(9,...map(183,71)),taste);
   for(const [u,v] of [[185,38],[228,77],[302,85],[277,90],[179,126]]){
    start();h.move(9,...map(174,78));a.equal(h.end(9,...map(u,v)),'retry')
   }
  }
 }
});
test('单手拥有锅柄或调料，松开第二指、丢失捕获、转屏和暂停后不会接着出菜',()=>{
 const h=S.create();
 for(const step of [0,1,3,5,8])a.equal(h.begin(3,177,84,step),false);
 for(const step of [2,4]){
  const x=step===2?178:301;
  a.equal(h.begin(1,x,NaN,step),false);
  a.ok(h.begin(1,x,84,step));
  a.equal(h.begin(2,x,85,step),false);
  a.equal(h.move(2,182,55),false);a.equal(h.cancel(2),false);
  a.equal(h.end(2,182,55),null);a.equal(h.path.id,1);
  h.move(1,182,55);a.ok(h.path.ready);a.ok(h.cancel());
  a.equal(h.path,null);a.equal(h.end(1,182,55),null);
  a.ok(h.begin(1,x,84,step));a.equal(h.end(1,NaN,86),'retry');a.equal(h.path,null)
 }
});

test('三锅练习按实际落点和方向算星，来回经过同一位置时分清早晚，错误或未完的记录不出成绩',()=>{
 const base=[{dir:1,aim:.25},{dir:-1,aim:.25},{dir:-1,aim:.5}],raw=structuredClone(base);
 for(const x of [null,{},[],base.slice(1),base.concat(base),[base[0],base[1],{dir:-1,aim:NaN}],Array(3).fill({dir:0,aim:.7}),Array(3).fill({dir:1,aim:2})])a.equal(S.report(x),null);
 const q=S.report(base);a.deepEqual(q.rows.map(x=>x.side),['early','late','hit']);
 a.deepEqual([q.early,q.late,q.perfect],[1,1,1]);a.deepEqual(q.rows.map(x=>x.quality),[2,2,3]);
 a.match(q.tip,/箭头/);a.deepEqual(base,raw);
 for(const [i,expect]of [[0,/偏早/],[1,/偏晚/],[2,/都在绿框/]]){
  const samples=Array(3).fill({...raw[i],quality:1,side:'late'});
  const next=S.report(samples);
  a.match(next.tip,expect);
  a.equal(next.perfect,i===2?3:0);
  a.equal(next.rows[2].quality,i===2?3:2)
 }
});
