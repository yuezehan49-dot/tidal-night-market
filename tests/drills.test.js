'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),D=require('../drills'),{createTideBattle}=require('../boss');
require('./checkpoints');
const stage=n=>TideReview.make(n,P),read=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
const journey=({drills,...g})=>JSON.stringify(g);
const result=(stage,time,damage)=>({stage,remaining:0,clearedAt:time,hp:7-damage,maxHp:7});
test('演练只有结局之后开放，三条归宿均可参加，旧存档可继续，异常成绩拒读',()=>{
 for(const number of [0,3,6,7,8,9])assert.equal(D.start(stage(number),0),null);
 for(const route of ['A','B','C']){
  const g=stage(10);g.route=route;g.endings=[route];delete g.drills;
  assert.deepEqual(read(g).drills,D.fresh());
  for(const id of [0,1,2,3])assert.ok(D.start(g,id));
  for(const id of [true,1.2,4,-1,undefined,'2'])assert.equal(D.start(g,id),null);
 }
 const sample={ms:10000,harm:3,clean:13140,count:3};
 const special=o=>{const g=stage(10);g.drills.standard[1]=o;return g};
 assert.deepEqual(read(special(sample)).drills.standard[1],sample);
 for(const patch of [{harm:0},{harm:7},{harm:-1},{clean:1},{clean:10000},{ms:-1},{count:0},{count:1},{ms:.7}]){
  assert.throws(()=>read(special({...sample,...patch})))
 }
 assert.throws(()=>read({...stage(9),drills:special(sample).drills}));
 for(const drills of [null,{},[],{...D.fresh(),standard:[null,null]},''])assert.throws(()=>read({...stage(10),drills}))
});
test('单关计时区分标准、舒缓与无伤纪录，同一场不重复入账，剧情和经营状态原样保留',()=>{
 const g=stage(10),before=journey(g);
 function win(t,harm,relaxed=false){
  const run=D.start(g,1,relaxed);assert.ok(D.launch(run));assert.equal(D.launch(run),false);
  const s=result(0,t,harm);
  assert.equal(D.settle(g,run,{...s,stage:2}),null);
  assert.equal(D.settle(g,run,{...s,remaining:1}),null);
  const r=D.settle(g,run,s);
  assert.equal(D.settle(g,run,s),null);assert.equal(D.lose(run,0),false);
  assert.equal(journey(g),before);assert.deepEqual(read(g).drills,g.drills);
  return r
 }
 assert.equal(win(12.1,1).record,true);
 assert.equal(win(13.72,0).clean,true);
 assert.equal(win(12.9,2).record,false);
 assert.deepEqual(win(10.36,4).best,{ms:10360,harm:4,clean:13720,count:4});
 assert.deepEqual(win(10.36,0).best,{ms:10360,harm:0,clean:10360,count:5});
 assert.deepEqual(win(8,0,true).best,{ms:8000,harm:0,clean:8000,count:1});
 assert.equal(g.drills.standard[1].ms,10360);assert.equal(D.clock(82850),'01:22.85')
});
test('未打完连战和中断的单关都不留下成绩',()=>{
 const g=stage(10),before=JSON.stringify(g);
 for(const idx of [0,1,2,3]){
  const run=D.start(g,idx,true);assert.equal(D.next(run),false);D.launch(run);
  if(!idx){
   const r=D.settle(g,run,result(0,7.21,0));assert.equal(r.done,false);
   assert.equal(D.settle(g,run,result(0,7.21,0)),null);assert.ok(D.next(run));assert.ok(D.launch(run))
  }
  assert.equal(D.lose(run,(run.stage+1)%3),false);assert.equal(D.lose(run,run.stage),true);
  assert.equal(D.settle(g,run,result(run.stage,6,0)),null); assert.equal(D.next(run),false);
  assert.equal(JSON.stringify(g),before)
 }
});
test('以实际战斗时钟跑完三段，标准舒缓、刺豚和气瓶组合都按击破时刻计时，不计胜利演出',()=>{
 for(const tank of [false,true])for(const relaxed of [false,true])for(const elite of [false,true]){
  const g=stage(10);Object.assign(g,{tank,elite});
  const before=journey(g),run=D.start(g,0,relaxed);let total=0;
  for(let i=0;i<3;i++){
   assert.equal(run.stage,i);assert.ok(D.launch(run));let result;
   const b=createTideBattle({...run,onClear:()=>{result=D.settle(g,run,b.state)}});
   const s=b.state;
   for(let frame=0;frame<60*23&&s.status!=='done';frame++){
    const n=s.targets.find(t=>t.hp);
    const x=i===0?(s.targets[0].hp?230:410):i===1?(s.trapped?464:n?.x||320):s.wave%2===1?413:320;
    b.fire();b.update(1/60,{target:{x,y:s.trapped?268:196}})
   }
   assert.equal(result.done,i===2);assert.ok(s.time>s.clearedAt+.75);
   total+=Math.round(s.clearedAt*100)*10;
   if(i<2){assert.deepEqual(g.drills,D.fresh());assert.ok(D.next(run))}
  }
  assert.equal(journey(g),before);assert.equal(run.ms,total);
  assert.equal(read(g).drills[D.column(relaxed)][0].ms,total);
  assert.equal(D.next(run),false)
 }
});
