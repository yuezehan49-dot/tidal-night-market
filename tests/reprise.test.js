'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../reprise'),A=require('../acts'),P=require('../model'),H=require('../loft'),runs=require('./runs');
global.window={};require('../story');require('../drama');require('./checkpoints');
const all=A.expanded(window.TideStory,window.TideDrama);
const stage=i=>P.readProgress(TideReview.make(i,P)),after=i=>runs.after.load(i,P);
test('玩家先选过一个归宿才有试演。没有试演记录和条件阻拦三种归宿',()=>{
 const samples=[...TideReview.list.map((_,i)=>stage(i)),...runs.list.map((_,i)=>runs.load(i,P)),...runs.after.list.map((_,i)=>after(i))];
 for(const g of samples){
  const before=structuredClone(g),opts=R.initial(g);
  if(g.route){
   assert.ok(opts);assert.ok(R.plan(g,opts,all).lines.length)
  }else{assert.equal(opts,null);assert.equal(R.plan(g,{},all),null)}
  assert.deepEqual(g,before)
 }
 const banquet=stage(9);assert.equal(R.initial(banquet),null);
 for(const route of Object.keys(P.routes)){
  const g=structuredClone(banquet);
  assert.equal(P.finish(g,route),true);
  assert.deepEqual(g.endings,[route]);assert.deepEqual(R.initial(g),{family:'skip',gift:'skipped',soup:'',crew:false,cat:false})
 }
});
test('84 组选择共享正式来客与完整剧本。可从捎话起看或只看宴席，全程不重演结局',()=>{
 const g=after(8),before=structuredClone(g),base=R.initial(g),paths=new Set();
 assert.deepEqual(base,{family:'挪碗',gift:'sent',soup:'spicy',crew:true,cat:false});
 function visit(i,state){
  if(i<R.rows.length){
   const [key,,,opts]=R.rows[i];
   for(const [value] of opts){
    if(key==='gift'&&state.family==='skip'&&value==='sent')continue;
    const next=R.change(state,key,value);assert.equal(next[key],value);
    assert.ok(R.caption(key,value));visit(i+1,next)
   }
   return
  }
  const short=R.plan(g,state,all),long=R.plan(g,state,all,true),seats=A.tableTalk(short.scene,P,H);
  assert.deepEqual(short.keys,seats.flatMap(s=>s.keys));assert.deepEqual(Object.keys(long.seats),short.keys);
  assert.deepEqual(long.keys.slice(-short.keys.length),short.keys);
  assert.deepEqual(long.lines.slice(-short.lines.length),short.lines);
  assert.equal(new Set(long.keys).size,long.keys.length);
  assert.equal(short.keys.includes('52cat'),state.cat);assert.equal(short.keys.includes('52hired'),state.crew);
  assert.equal(short.keys.includes('52sent'),state.gift==='sent');
  assert.equal(long.keys.includes('3.3-未送'),state.gift==='skipped');
  assert.equal(long.keys.includes('3.3-送饭'),state.gift==='sent');
  assert.equal(long.keys.includes('3.3'),state.family!=='skip');assert.equal(long.keys.includes('33pass'),state.family==='skip');
  assert.equal(long.keys.includes('3.4'),!!state.soup);assert.equal(long.keys.includes('34hot'),state.soup==='spicy');
  assert.equal(long.keys.includes('34light'),state.soup==='light');assert.equal(short.keys.includes('52none'),!state.soup);
  for(const part of [long,short]){
   assert.equal(part.pages,A.pages(part.lines).length);
   for(const key of part.keys){
    assert.ok(part.seats[key]||R.titles[key]);
    assert.ok(!['A','B','C','5.1','5.2','5.3'].includes(key));
    assert.deepEqual(part.lines.filter(k=>k[2]===key).map(k=>k.slice(0,2)),all[key])
   }
  }
  paths.add(short.keys.join('|'))
 }
 visit(0,base);assert.equal(paths.size,84);assert.deepEqual(g,before);assert.deepEqual(P.readProgress(g),before)
});
test('改为不插手就同时放下饭盒，禁用送饭。恢复和取消都不会写入居民或食材',()=>{
 const g=after(8),base=R.initial(g);const pass=R.change(base,'family','skip');
 assert.equal(pass.gift,'skipped');assert.deepEqual(R.change(pass,'gift','sent'),pass);
 assert.equal(R.change(pass,'crew',42),pass);assert.equal(R.change(pass,'__proto__',1),pass);
 const old=structuredClone(g);let scene=pass;
 for(const [key,value] of [['soup',''],['crew',false],['cat',true]])scene=R.change(scene,key,value);
 const q=R.plan(g,scene,all);
 assert.equal(H.owned(q.scene,'cat'),true);assert.equal(H.owned(g,'cat'),false);
 assert.equal(R.changes(base,scene).length,5);assert.equal(R.changes(base,base).length,0);
 assert.equal(R.plan(g,base,all).keys.includes('52bowl'),true);assert.deepEqual(g,old)
});
test('初值沿用宴席当天的台词，保留通关以后才发生的雇人、添猫与怪味汤',()=>{
 const g=stage(10),first=R.initial(g);
 g.soup='light';g.crew=true;g.home=true;g.room.owned.push('cat');g.said.push('2.2-伙计','3.4-清淡');
 assert.deepEqual(R.initial(g),first);assert.deepEqual(R.plan(g,first,all).keys,['52friends','52pass','52none']);
 const skipped=structuredClone(g);skipped.said=skipped.said.filter(k=>!k.startsWith('52'));
 assert.deepEqual(R.initial(skipped),first);
 const seen=after(8);seen.room.owned.push('cat');seen.said.push('52cat');assert.equal(R.initial(seen).cat,true);
 const archive=structuredClone(seen);archive.said=archive.said.filter(k=>!k.startsWith('5'));assert.equal(R.initial(archive).cat,true)
});
