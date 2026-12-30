'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../epilogue.js'),P=require('../model'),Pass=require('../passage');
global.window={};require('../drama');require('../story');require('./checkpoints');
const routes=['A','B','C'];
function roll(k,brief=false){
 return E.script(k,(brief?window.TideStory:window.TideDrama)[k+'-落幕'],brief)
}
test('三种归宿和两版台词逐帧推进，字幕按原有次序各出现一次，留店完整版静置五秒',()=>{
 for(const k of routes)for(const short of [true,false]){
  const plan=roll(k,short);
  assert.equal(E.sample(plan,0).phase,'lead');
  assert.equal(E.sample(plan,plan.total).phase,'done');
  const captions=new Set(),sounds=[];
  let last=-1;
  for(let i=0;i<plan.total+.12;i+=.017){
   const shot=E.sample(plan,i);
   if(shot.label)captions.add(shot.label.text);
   assert.ok(shot.action);assert.ok(shot.ratio>=0&&shot.ratio<=1);
   sounds.push(...E.sounds(plan,last,i));last=i
  }
  assert.deepEqual([...captions],plan.labels.map(l=>l.text));
  assert.deepEqual(sounds,plan.sounds.map(s=>s[1]));
  assert.equal(E.sample(plan,plan.end+.01).phase,'hold');
  if(!short&&k==='A')assert.ok(Math.abs(plan.total-plan.end-5)<1e-6);
  assert.ok(plan.total<21)
 }
});
test('交钱、拆信、盖戳和汽笛对应不同的动作与声音，不改变其他归宿',()=>{
 const a=roll('A'),b=roll('B'),c=roll('C');
 assert.equal(E.sample(a,.55).action,'把鱼钱交到年轻人手里');
 assert.equal(E.sample(a,a.lead).bowl,1);
 assert.equal(E.sample(b,b.lead).open,1);
 assert.equal(E.sample(b,b.last+.42).action,'给回信盖邮戳');
 assert.equal(E.sample(b,b.last+1).stamp,1);
 assert.equal(E.sample(b,b.total-.18).depart,1);
 assert.equal(E.sample(c,1).action,'身后船只依次回应');
 assert.equal(E.sample(c,c.total-.12).turn,1);
 assert.ok(E.sounds(c,0,2.1).includes('reply2'));
 assert.ok(!E.sounds(c,0,11).includes('coin'));
 assert.ok(!E.sounds(a,0,11).includes('horn'));
 assert.deepEqual(E.sounds(b,b.last+.84,b.end),[])
});
test('片尾书签保留当前镜头，兼容早期仅记录字幕页码的档案',()=>{
 for(const k of routes){
  const plan=roll(k),g=TideReview.make(9,P);
  P.finish(g,k);g.passage=Pass.at('caption',{route:k});
  assert.equal(E.start(plan,undefined),0);
  assert.equal(E.start(plan,0),plan.lead);
  assert.equal(E.start(plan,1,true),plan.total);
  for(const t of [0,.65,plan.lead+.5,plan.last+.34,plan.end+.3]){
   const ms=Math.round(t*1000);
   g.passage.elapsedMs=ms;const p=P.readProgress(g).passage;
   const next=E.sample(plan,E.start(plan,p.page,false,p.elapsedMs));
   assert.equal(next.action,E.sample(plan,t).action);
   assert.equal(next.phase,E.sample(plan,t).phase)
  }
  for(const invalid of [1.5,NaN,-1,60001,'1',false]){
   g.passage.elapsedMs=invalid;assert.throws(()=>P.readProgress(g))
  }
  g.passage=Pass.at('credits',{route:k});g.passage.elapsedMs=11;assert.throws(()=>P.readProgress(g))
 }
});
