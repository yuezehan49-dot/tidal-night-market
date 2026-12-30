'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),S=require('../stovetop'),Mark=require('../passage'),SP=require('../scenesSplit'),Store=require('../archives');
function lesson(){
 const g=P.newGame();
 g.said=['1.1','1.2'];g.chapterShown=0;
 P.settle(g,{bag:[1,1,0,0],xp:5,trash:0});P.evening(g);P.sell(g,0);P.sell(g,1);
 g.passage=Mark.at('board');return g
}
const copy=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
test('教学案板可以记录零刀到两刀，第三刀与翻面接到下一步，已确认的菜保持原味',()=>{
 const g=lesson(),before=copy(g);
 for(const cuts of [0,1,2]){
  g.passage.practice=S.practice(0,cuts,0,'light');
  const next=copy(g);
  a.deepEqual(next,g);a.equal(S.resumePractice(next.passage.practice,false).chops,cuts);
  a.ok(Store.describe(next).includes('切菜 '+cuts+' / 3'))
 }
 for(const [i,part,expected] of [[1,'heat',2],[2,'heat',2],[3,'taste',4],[4,'taste',4],[5,'dish',5]]){
  g.passage.practice=S.practice(i,3,1.46,'spicy');
  const next=copy(g),p=next.passage.practice,pan=S.resumePractice(p,false);
  a.equal(p.part,part);a.equal(pan.step,expected);a.equal(pan.chops,3);
  a.equal(pan.quality,expected===2?0:3);a.equal(pan.taste,expected===2?'light':'spicy');
  a.equal(pan.phase,i===1?0:1.46);
  a.equal(next.coins,28);a.equal(P.total(next.stock),0);
  a.deepEqual({...next,passage:before.passage},before)
 }
});
test('火候往返位置及方向在标准和舒缓之间保留，星数从翻面那一帧重算',()=>{
 for(const slow of [true,false])for(const resumeSlow of [true,false]){
  for(let n=0;n<=960;n++){
   const t=n/73,heat=S.heat(t,0,slow),phase=S.beat(t,0,slow);
   const stop=S.resumePractice(S.practice(2,3,phase,'light'),resumeSlow);
   a.deepEqual(S.atBeat(stop.phase),heat);
   const next=S.heat(stop.elapsed,0,resumeSlow);
   a.ok(Math.abs(next.aim-heat.aim)<1e-9);a.equal(next.dir,heat.dir);
   a.equal(S.resumePractice(S.practice(4,3,phase,'light'),resumeSlow).quality,heat.quality)
  }
 }
});
test('教学书签只在老摊主的练习里有效，拒绝额外字段、非法位置和假奖励',()=>{
 const g=lesson();a.deepEqual(copy(g),g);
 for(const p of [null,false,[],{part:'cut',chops:3},{part:'cut',chops:.5},{part:'cut',chops:-1},
  {part:'heat',phase:-.1},{part:'heat',phase:2},{part:'heat',phase:Infinity},{part:'heat',phase:'1'},
  {part:'taste',phase:1,taste:'sweet'},{part:'taste',phase:.8,taste:'light',quality:3},
  {part:'dish',phase:1,taste:'light',coins:100},{part:'cut',chops:0,stock:[3]},{part:'serve',phase:1,taste:'light'}]){
  g.passage.practice=p;a.throws(()=>copy(g))
 }
 for(const [step,page] of [['lesson',0],['learned',0],['board',1]]){
  g.passage={...Mark.at(step,{page}),practice:{part:'cut',chops:2}};a.throws(()=>copy(g))
 }
});
test('自动存档和手动记录各自记住案板，读取不改钱也不扣食材',()=>{
 const g=lesson(),map=new Map();
 const db={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 const archive=Store.create({key:'chef',backend:()=>db,parse:P.readProgress});
 g.passage.practice=S.practice(0,2,0,'light');a.ok(archive.auto(g));
 a.ok(archive.slot('one',archive.load().value));
 g.passage.practice=S.practice(4,3,1.48,'spicy');a.ok(archive.auto(g));
 const original=archive.load('one').value,reloaded=archive.load().value;
 a.equal(original.passage.practice.chops,2);a.equal(reloaded.passage.practice.taste,'spicy');
 a.equal(original.coins,reloaded.coins);a.deepEqual(original.stock,reloaded.stock);
 a.match(Store.describe(reloaded),/偷师 · 调味/)
});
test('交鱼续读后靠近老摊主，临时返港仍然先靠木梯',()=>{
 for(const g of [{sold:1},{pending:['1.2']},{pending:['1.3']},{passage:Mark.at('lesson')},lesson(),{passage:Mark.at('learned')}]){
  a.deepEqual(SP.arrival('chef',false,g),{zone:'market',x:SP.defaultX('market','chef'),tired:false});
  a.deepEqual(SP.arrival('chef',true,g),SP.arrival('chef',true))
 }
 a.deepEqual(SP.arrival('ship',false,{sold:3}),SP.arrival('ship'))
});
