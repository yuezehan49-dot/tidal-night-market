'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const P=require('../model');
const H=require('../loft');
const N=require('../neighbors');
const SH=require('../safeHome');

test('任意游玩场景均可回家，标题/弹窗/厨房/演练时不误触发',()=>{
 for(const m of ['harbor','dive','boss','sail','guide']){
  assert.equal(SH.canReturnHome(m,false,false,null),true,m);
  assert.equal(SH.canReturnHome(m,true,false,null),false,m+' modal');
  assert.equal(SH.canReturnHome(m,false,true,null),false,m+' busy');
 }
 assert.equal(SH.canReturnHome('title',false,false,null),false);
 assert.equal(SH.canReturnHome('boss',false,false,{index:0}),false);
});

test('开局第一天未修二楼也能进入安全区，包含休息/存档/任务板/剧情/修缮五项交互',()=>{
 const g=P.newGame();
 const st=SH.status(g,true);
 assert.equal(st.repaired,false);
 assert.equal(st.tired,true);
 assert.match(st.stamina,/小憩/);
 const spots=SH.downstairsSpots(g);
 assert.deepEqual(spots.map(s=>s.id),['rest','repair','board','story','save']);
 for(const s of spots){
  assert.ok(s.x>40&&s.x<600&&s.y>60&&s.y<320,s.id);
 }
});

test('家庭剧情列表按进度自动汇总：奶奶字条、来信、蓝边碗与阿葱/合影互动，且只读不改存档',()=>{
 const g=P.newGame();
 g.said.push('1.1','4.2','5.2');
 g.letter=true;g.home=true;g.coins=50;
 H.buy(g,'cat');H.buy(g,'frame');
 const snap=structuredClone(g);
 const stories=SH.familyStories(g,N);
 const ids=stories.map(x=>x.id);
 assert.ok(ids.includes('cat'));
 assert.ok(ids.includes('frame'));
 assert.ok(ids.includes('note'));
 assert.ok(ids.includes('letter'));
 assert.ok(ids.includes('bowls'));
 assert.equal(stories.find(x=>x.id==='cat').fresh,true);
 assert.deepEqual(g,snap);
});

test('第四章老屋回信只介绍管线图，长桌宴说过蓝边碗后才可回看',()=>{
 const g=P.newGame();g.letter=true;g.said.push('4.2','5.1');
 const list=SH.familyStories(g,N);
 assert.match(list.find(it=>it.id==='letter').desc,/管线图/);
 assert.doesNotMatch(JSON.stringify(list),/缺口|蓝边碗|月牙/);
 g.said.push('5.2');assert.ok(SH.familyStories(g,N).some(it=>it.id==='bowls'))
});

test('二楼旧事只读已经看过的片段。送葱盆或买空鱼缸还没有回忆，重复陪猫最多三段',()=>{
 const E=require('./entry'),read=code=>E.at('#play='+code,P).record;
 const ids=g=>SH.roomMemories(g).map(it=>it.id);
 assert.deepEqual(ids(P.newGame()),[]);
 assert.deepEqual(ids(read('S02')),['upstairs','cat','pet1']);
 assert.deepEqual(ids(read('S03')),['upstairs','cat','pet1','pet2']);
 const g=read('S09'),before=structuredClone(g);
 const six=['upstairs','cat','pet1','pet2','pet3','green'];
 assert.deepEqual(ids(g),six);assert.deepEqual(g,before);
 assert.ok(SH.familyStories(g).some(it=>it.id==='cat'&&it.fresh));
 assert.equal(H.pet(g),'pet1');assert.deepEqual(ids(g),six);
 assert.equal(H.pet(g),'');assert.equal(SH.familyStories(g).some(it=>it.id==='cat'),false);
 assert.ok(H.buy(g,'tank'));assert.deepEqual(ids(g),six);
 assert.ok(H.fish(g,3,true));assert.ok(H.mark(g,'tank'));assert.ok(H.fish(g,3,false));
 for(const item of ['rug','frame','mail']){assert.ok(H.buy(g,item));assert.ok(H.mark(g,item))}
 const full=[...six,'tank','rug','frame','mail'];
 assert.deepEqual(ids(g),full);assert.deepEqual(ids(P.readProgress(g)),full);
 assert.equal(g.coins,45);assert.deepEqual(g.stock,before.stock);
 const fake=read('S09');fake.room.seen.push('tank');assert.deepEqual(ids(fake),six);
 const old=read('S02');old.room.seen=[];assert.deepEqual(ids(old),['pet1'])
});
test('二楼十幕取自本人已解锁的对白。翻看 90 个起点不改变角色、剪葱、鱼缸、信箱或今日陪伴',()=>{
 const E=require('./entry'),A=require('../acts');
 global.window={};require('../story');require('../drama');
 const lines=A.expanded(window.TideStory,window.TideDrama);
 const full=E.at('#play=S09',P).record;
 for(const id of ['tank','rug','frame','mail']){H.buy(full,id);H.mark(full,id)}
 const seen=new Set();
 for(const g of [full,...E.list(P).map(c=>E.at(c.hash,P).record)]){
  const old=structuredClone(g),fresh=SH.status(g).homeStories;
  for(const item of SH.roomMemories(g)){
   assert.ok(item.title&&item.desc&&item.icon);
   const script=A.lineGroup(lines,item.key);
   assert.equal(script.length,2,item.key);
   assert.ok(script.every(([who,text,id])=>who&&text&&id===item.key));
   assert.deepEqual(A.lineGroup(window.TideStory,item.key),script);seen.add(item.key)
  }
  assert.equal(SH.status(g).homeStories,fresh);assert.deepEqual(g,old)
 }
 assert.equal(seen.size,10)
});
