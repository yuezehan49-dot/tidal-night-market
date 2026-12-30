'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),S=require('../passage');
require('./checkpoints');
const stage=n=>TideReview.make(n,P);
const read=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
const expect=(g,step,opts={})=>{
 const before=JSON.stringify(g);
 const p=S.at(step,opts);assert.deepEqual(read({...g,passage:p}).passage,p);
 assert.equal(JSON.stringify(g),before)
};
test('老屋物件、翻页和练习三刀随进度恢复，旧存档默认没有书签',()=>{
 const h=stage(0);delete h.passage;assert.equal(read(h).passage,null);
 for(let n=0;n<3;n++)for(const key of ['room','object'])expect(h,key,{n,page:2});
 const g=stage(1);g.said=['1.1','1.2'];
 for(const step of ['lesson','board','learned'])expect(g,step,{page:1});
 assert.throws(()=>read({...g,passage:S.at('room')}));
 assert.throws(()=>read({...g,passage:S.at('lesson',{brief:true})}));
 assert.throws(()=>read({...h,passage:S.at('board')}))
});
test('长桌宴入席、拜访顺序、三次动作和两版邀请保留页码且不提前授予归宿',()=>{
 const g=stage(13);
 for(const k of ['guests','sit','apron','owner','bowl','dish','noodles','invite'])expect(g,k,{page:1});
 for(const k of ['briefSeat','briefMeal','invite'])expect(g,k,{brief:true,page:2});
 for(let n=0;n<4;n++)expect(g,'talk',{n,page:2});
 assert.throws(()=>read({...g,passage:S.at('talk',{n:4})}));
 assert.throws(()=>read({...g,passage:S.at('lastButton',{route:'A'})}));
 assert.throws(()=>read({...stage(7),passage:S.at('guests')}));
 assert.throws(()=>read({...stage(9),passage:S.at('dish')}));
 assert.equal(g.feast,false);assert.deepEqual(g.endings,[])
});
test('选中、最后一按、字幕和片尾相互独立，重温原位置和时段留存',()=>{
 for(const route of ['A','B','C'])for(const brief of [false,true]){
  const g=stage(9);
  for(const origin of [null,{period:'dusk',x:169.7},{period:'night',x:161,arrival:true}]){
   expect(g,'choice',{origin,brief});
   for(const step of ['lastTalk','lastButton'])expect(g,step,{origin,brief,route,page:3});
   if(!origin)assert.throws(()=>read({...g,passage:S.at('credits',{route})}));
   assert.ok(P.finish(g,route));
   for(const step of ['caption','credits'])expect(g,step,{origin,brief,route,page:1});
   assert.deepEqual(g.endings,[route]);assert.equal(g.day,7)
  }
 }
});
test('异常书签、冲突的普通对白、未经历的片尾和跳章数据不会执行',()=>{
 const g=stage(9);P.finish(g,'C');
 const p=S.at('lastTalk',{route:'B',origin:{period:'day',x:350}});
 for(const patch of [{step:'__proto__'},{step:'constructor'},{step:'sell'},{route:'X'},{route:''},{n:-1},{n:1},{brief:1},{page:-1},{page:1025},{page:2.5},{origin:null},{origin:{...p.origin,x:700}},{origin:{...p.origin,period:'noon'}},{origin:{...p.origin,arrival:true}},{step:'caption'},{step:'credits'}]){
  assert.throws(()=>read({...g,passage:{...p,...patch}}),/场景书签/)
 }
 assert.throws(()=>read({...g,passage:p,pending:['2.2']}));
 assert.deepEqual(read({...g,passage:{...p,action:'extra'}}).passage,p);
 assert.equal(S.matches(p,'lastTalk',0,'B'),true);assert.equal(S.matches(p,'lastTalk',0,'C'),false)
});
test('父子传话的两个站位、两段对白和选择恢复时不替玩家选、不送饭',()=>{
 const g=stage(3);
 for(const step of ['toSon','sonLines','toDad','dadLines','answer']){
  expect(g,step,{page:3});
  if(step!=='answer')assert.throws(()=>read({...g,passage:S.at(step,{brief:true})}));
  for(const bad of [stage(0),stage(4),{...g,family:'直说'},{...g,gift:'sent'},{...g,served:0}]){
   assert.throws(()=>read({...bad,passage:S.at(step)}))
  }
 }
 expect(g,'answer',{brief:true});
 assert.equal(g.gift,'');assert.equal(g.family,'')
});
test('街心点灯与对白续读只在第一桌结账后开放，看见扣子不会直接加证物',()=>{
 const g=stage(3);
 g.said=g.said.filter(s=>s!=='2.3');
 for(const k of ['square','lamps']){
  expect(g,k,{page:4});
  for(const h of [stage(1),stage(3),stage(4),{...g,served:0},{...g,gift:'sent'}]){
   assert.throws(()=>read({...h,passage:S.at(k)}))
  }
  assert.throws(()=>read({...g,passage:S.at(k,{brief:true})}));
  assert.equal(g.buckle,false)
 }
});

test('分屏前的旧书签兼容，码头或夜市重温归宿后仍可回到原场景，拒绝室内和海底来源',()=>{
 const g=stage(9);P.finish(g,'A');
 for(const zone of ['dock','market',null]){
  const origin={period:'dusk',x:142,arrival:false,...(zone?{zone}:{})};
  const p=S.at('choice',{origin});assert.deepEqual(read({...g,passage:p}).passage.origin,origin);
  for(const invalid of ['sea','home',0,{},null]){
   assert.throws(()=>read({...g,passage:{...p,origin:{...origin,zone:invalid}}}),/场景书签/)
  }
 }
})

test('船坞和外海分开续页，不带三证不能读对峙，旧版读到一半仍按原页走',()=>{
 const I=require('../interludes');
 const g=stage(6);g.said=g.said.filter(id=>id!=='4.4');g.traced=false;
 g.interludes={};
 const pending=read({...g,pending:['4.4'],pendingLine:4});
 assert.equal(pending.pendingLine,4);assert.deepEqual(pending.pending,['4.4']);
 for(const brief of [true,false]){
  expect(g,'traceDock',{brief,page:1});
  assert.throws(()=>read({...g,passage:S.at('traceShip',{brief})}));
  for(const field of ['lit','letter','buckle','rescued','king']){
   assert.throws(()=>read({...g,[field]:field==='lit'?0:false,passage:S.at('traceDock',{brief})}))
  }
 }
 g.traced=true;g.said.push('4.4-定位');assert.equal(I.record(g,4,P.cost),true);
 for(const brief of [true,false]){
  expect(g,'traceShip',{brief,page:2});
  assert.throws(()=>read({...g,passage:S.at('traceDock',{brief})}))
 }
 for(const h of [stage(6),{...g,bossStage:1},{...g,heart:true},{...g,pending:['4.4']}]){
  assert.throws(()=>read({...h,passage:S.at('traceShip')}))
 }
});
