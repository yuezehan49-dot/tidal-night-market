'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createTideBattle}=require('../boss'),T=require('../tutor'),R=require('../reel'),P=require('../pace');
const times=[5100,4870,13800];
test('跟随标准示范按目标游动，使用普通战斗时钟逐帧还原三段，无需升级或刺豚也能无伤',()=>{
 for(const level of [0,1,2]){
  const sample=T.make(level),b=createTideBattle({stage:level}),s=b.state;
  assert.equal(sample.ms,times[level]);
  assert.equal(s.hp,6);assert.equal(s.reach,153);
  let hit=0;
  for(const f of sample.lesson){
   if(b.fire()){
    assert.equal(f.at,sample.marks[hit]);
    assert.equal(s.hitId,sample.aim[hit][0]);hit++
   }
   assert.equal(f.x,s.x);assert.equal(f.y,s.y);assert.equal(f.open,s.open);
   assert.deepEqual(f.jets,s.jets);assert.deepEqual(f.mines,s.mines);assert.ok(f.tip.length>=8);
   assert.equal(s.hp,6);
   b.update(1/60,{target:f.target})
  }
  assert.equal(s.status,'won');assert.equal(s.hits,hit);
  assert.equal(s.saves,0);assert.equal(s.remaining,0);
  const [route]=P.read([sample],level+1,{ms:sample.ms,count:1});
  assert.equal(route.lesson,undefined);assert.deepEqual(route.aim,sample.aim)
 }
});
test('示范可拖到红灯、出网、废铁、三次散热，不同演示计时和场景不串用',()=>{
 for(const id of [3,NaN,-1,'1',null])assert.equal(T.make(id),null);
 for(const i of [0,1,2]){
  const p=T.make(i),r=R.make([p]);
  const other=T.make(i);R.toggle(r);R.elapse(r,500);
  assert.deepEqual(p,other);assert.notEqual(p.lesson,other.lesson);
  for(const time of [0,p.ms/3,...p.marks,p.ms]){
   R.select(r,0,time);const f=R.frame(r),step=T.at(f.part,f.ms);
   assert.ok(step.at<=f.ms&&step.at>=f.ms-20);
   if(p.marks.includes(time))assert.equal(step.at,time)
  }
  if(i===0)assert.ok(T.at(p,1600).jets.length>0);
  if(i===1){
   assert.ok(T.at(p,0).trapped);assert.ok(!T.at(p,p.exit).trapped);
   assert.ok(p.lesson.some(l=>l.mines.length>0))
  }
  if(i===2){
   assert.ok(T.at(p,0).jets.length===3);
   for(const id of [0,6,12])assert.ok(T.at(p,p.marks[id]).open);
   assert.equal(T.at(p,6000).open,false)
  }
 }
});
