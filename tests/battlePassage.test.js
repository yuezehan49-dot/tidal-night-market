'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const A=require('../acts'),P=require('../model'),S=require('../passage'),Store=require('../archives');
global.window={};require('../story');require('../drama');require('./checkpoints');
const short=window.TideStory,full=A.expanded(short,window.TideDrama);
const again=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
function journey(elite=false){return again({...TideReview.make(6,P),elite})}
function pause(g,step,n,brief,page=0){
 const passage=S.at(step,{n,brief,page}),v=again({...g,passage});
 a.deepEqual(v.passage,passage);a.equal(S.group(step),'battle');
 a.ok(Store.describe(v).includes('锈潮号 · '));a.deepEqual(again(v),v);
 return v
}
test('三关对白按剧本原行号各演一次，开战前说明刺豚，没救刺豚的路线略过该句',()=>{
 for(const brief of [false,true])for(const elite of [false,true])for(const stage of [0,1,2]){
  const t=brief?short:full,id='终'+(stage+1),part=b=>A.battleLines(t,stage,b,elite,brief);
  const before=part(false),after=part(true),whole=[...before,...after],fullSet=A.lineGroup(t,id);
  a.deepEqual(whole,fullSet.filter(([, , ,i])=>stage!==0||i!==3||elite));
  a.ok(before.every(row=>row[2]===id));
  if(!stage){
   a.equal(before.some(row=>row[3]===3),elite);
   a.equal(after.length,Number(!brief));
   if(!brief)a.match(after[0][1],/放下深海拖网/)
  }
 }
});
test('完整版与精简版逐页复原，章节、库存、参战记录和奖励不会因恢复或连点改变',()=>{
 for(const brief of [false,true])for(const elite of [false,true]){
  let g=journey(elite);const first=structuredClone(g),t=brief?short:full;
  for(let stage=0;stage<3;stage++){
   const n=stage+1,pages=after=>A.pages(A.battleLines(t,stage,after,elite,brief));
   for(const i of pages(false).keys())g=pause(g,'battleBefore',n,brief,i);
   g=pause(g,'battleReady',n,brief);a.equal(g.bossStage,stage);
   a.ok(P.clearBattle(g,stage,brief));
   const onHit=again(g);a.equal(onHit.bossStage,Math.min(n,2));
   a.equal(onHit.heart,n===3);a.equal(onHit.said.includes('刺豚支援'),elite);
   a.equal(onHit.passage.step,brief&&n===1?'battleBefore':'battleAfter');
   a.equal(onHit.passage.n,brief&&n===1?2:n);
   a.equal(P.clearBattle(g,stage,brief),false);a.deepEqual(again(g),onHit);
   for(const j of pages(true).keys())g=pause(g,'battleAfter',n,brief,j)
  }
  const reward=pause(g,'battleHeart',3,brief);
  a.equal(reward.bonds.defeat,first.day);a.equal(reward.trial,false);
  for(const key of ['coins','stock','day','xp','visits','drills','ledger','caught','served','endings','route'])a.deepEqual(reward[key],first[key]);
  a.ok(Store.describe(reward).includes('潮汐之心'));
  a.equal(P.clearBattle(reward,2),false)
 }
});
test('不能从未出航的书签跳到胜利、伪造潮汐之心或把战前对白带进第五章',()=>{
 const base=journey(),wrong=(g,key,n,opts={})=>a.throws(()=>again({...g,passage:S.at(key,{n,...opts})}),TypeError);
 for(const n of [0,2,3,4])wrong(base,'battleReady',n);
 wrong(base,'battleReady',1,{page:1});wrong(base,'battleAfter',1);wrong(base,'battleHeart',3);
 wrong({...base,traced:false},'battleBefore',1);wrong({...base,pending:['4.4']},'battleReady',1);
 for(const n of [1,2,-1,0.3,3])a.equal(P.clearBattle(base,n),false);
 a.equal(P.clearBattle({...base,traced:false},0),false);
 a.ok(P.clearBattle(base,0));wrong(base,'battleBefore',1);wrong(base,'battleAfter',1,{brief:true});
 wrong({...base,said:base.said.filter(x=>x!=='终1')},'battleAfter',1);
 a.ok(P.clearBattle(base,1));wrong(base,'battleHeart',2);wrong(base,'battleAfter',3);
 a.ok(P.clearBattle(base,2));wrong(base,'battleBefore',3);wrong(base,'battleReady',3);
 wrong(base,'battleHeart',3,{page:1});wrong({...base,trial:true},'battleAfter',3);
 for(const k of [0,1,2])a.equal(P.clearBattle(base,k),false);
 const old=again({...base,passage:undefined});a.equal(old.heart,true);a.equal(old.passage,null)
});
