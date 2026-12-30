'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../reader'),A=require('../acts');
global.window={};require('../story');require('../drama');
const group=Array.from({length:10},(_,n)=>[n%2?'阿海':'老周','第'+(n+1)+'句，等你点头。','3.1',n]);
test('连播默认关闭，仅能到本段最后一句，段尾、互动和单句不自动确认',()=>{
 for(const speed of R.rates)for(const fps of [8,24,60,144]){
  const r=R.create(group,0,speed);
  assert.equal(r.tick(15),false);assert.equal(r.playing,false);
  assert.ok(r.toggle());
  const seen=[];
  for(let i=0;i<100*fps;i++)if(r.tick(1/fps)){
   seen.push(r.current);
   assert.equal(r.tick(1/fps),false);
   r.enter(r.current+1)
  }
  assert.deepEqual(seen,[0,1,2,3,4,5,6,7,8]);
  assert.equal(r.current,9);assert.equal(r.playing,false);assert.equal(r.toggle(),false);
  r.enter(3,true);assert.equal(r.toggle(),false);
  assert.equal(r.enter(10),false);assert.equal(r.current,3);assert.equal(r.playing,false)
 }
 const one=R.create([group[0]]);assert.equal(one.toggle(),false);assert.equal(R.create([]),null)
});
test('已读页不剧透。跳回以前看过的句子仍能查到后面已读的页，恢复从实际页码起步',()=>{
 const copy=structuredClone(group),r=R.create(group,1);
 assert.deepEqual(r.pages(2).entries.map(v=>v.i),[0,1]);
 for(let i=2;i<=7;i++)r.enter(i);
 r.enter(2);assert.equal(r.current,2);assert.equal(r.farthest,7);
 assert.equal(r.pages(10).total,3);assert.deepEqual(r.pages(3).entries.map(v=>v.i),[6,7]);
 assert.deepEqual(r.pages(-1).entries.map(v=>v.i),[0,1,2]);
 assert.deepEqual(r.pages(1).entries.map(v=>v.text),copy.slice(3,6).map(v=>v[1]));
 assert.deepEqual(group,copy)
});
test('切后台、暂停和切速均不跳过当前对白，失焦后需亲自恢复，长帧不能一次吞掉一整句',()=>{
 const r=R.create(group);assert.equal(r.speed,1);r.toggle();
 for(const dt of [-1,0,NaN,Infinity])assert.equal(r.tick(dt),false);
 assert.equal(r.tick(120),false);const elapsed=r.progress;
 assert.ok(elapsed>0&&elapsed<.1);
 for(const s of [1.5,2,.75,1]){assert.equal(r.faster(),s);assert.equal(r.progress,elapsed)}
 r.tick(3,false);assert.equal(r.playing,false);
 for(let j=0;j<90;j++)r.tick(.1);
 assert.equal(r.progress,elapsed);
 assert.equal(r.toggle(),true);r.tick(.1);assert.ok(r.progress>elapsed);
 r.pause();assert.equal(r.tick(.1),false);
 assert.ok(R.pace('好。')<R.pace(group[0][1]));
 assert.ok(R.pace('海面安静。',2)<R.pace('海面安静。',.75));
 assert.ok(R.pace('！'.repeat(60),2)>=1.32)
});

test('短剧和精简稿的每个段落都保留角色、标点、顺序与收尾，已读记录不提前公开选择',()=>{
 for(const script of [window.TideStory,A.expanded(window.TideStory,window.TideDrama)]){
  for(const k of Object.keys(script)){
   const pages=A.pages(A.lineGroup(script,k));
   if(!pages.length)continue;
   const r=R.create(pages,0,2);
   r.toggle();
   for(const [i,line] of pages.entries()){
    const [who,text]=line;
    r.enter(i,k==='5.3'&&i===0||k==='5.2'&&i===pages.length-1);
    const ready=r.pages(Math.floor(i/3));
    assert.deepEqual(ready.entries.at(-1),{i,who,text});
    if(i===pages.length-1||k==='5.3'&&!i)assert.equal(r.toggle(),false);
    const t=R.pace(text);
    assert.ok(t>=1.32&&t<=18)
   }
   assert.equal(r.farthest,pages.length-1)
  }
 }
});
