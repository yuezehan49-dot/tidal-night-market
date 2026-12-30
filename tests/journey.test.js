'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const J=require('../journey'),P=require('../model'),runs=require('./runs');
require('./checkpoints');
const from=i=>runs.load(i,P),pre=i=>P.readProgress(TideReview.make(i,P));
const show=g=>J.chart(g,P);
test('所有 27 个起点，海港旅程和主线同一目标。未到章节不透露节点，回看不写入原档',()=>{
 const list=[...TideReview.list.map((_,i)=>pre(i)),...runs.list.map((_,i)=>from(i))];
 assert.equal(list.length,27);
 for(const g of list){
  const before=structuredClone(g),data=show(g),{current,pages,goal,place,note}=data;
  assert.deepEqual([place,goal,note],P.objective(g));assert.equal(current,P.chapter(g));
  assert.equal(pages.length,7);
  pages.forEach((item,i)=>{
   assert.equal(item.here,i===current);assert.equal(item.open,i<=current);assert.equal(item.tag,P.labels[i]);
   if(!item.open){
    assert.equal(item.title+item.note+item.icon,'');assert.deepEqual(item.rows,[]);assert.equal(item.count,0);return
   }
   assert.equal(item.title,P.chapterNames[i]);assert.equal(item.count,item.rows.filter(r=>r.done).length);
   if(i<current)assert.equal(item.count,item.rows.length);
   if(i===current&&i<6)assert(item.count<item.rows.length);
   for(const row of item.rows){assert(row.name);assert.equal(typeof row.done,'boolean');assert(row.detail)}
  });
  pages[0].rows[0].detail='改写';data.tally.menu=33;assert.deepEqual(g,before);
  assert.notEqual(show(g).pages[0].rows[0].detail,'改写')
 }
});
test('两次实测路线的修缮、捎话、网扣与救援记录分开。饭盒交回前不记完成',()=>{
 const shop=show(from(6)),home=show(from(7)),night=show(from(2));
 assert.equal(shop.pages[1].rows[0].detail,'先开摊');
 assert.equal(home.pages[1].rows[0].detail,'先安家');
 assert.equal(shop.pages[2].rows[0].detail,'挪碗');
 assert.equal(shop.pages[2].rows[1].detail,'送了姜汁鱼饭');
 assert.equal(home.pages[2].rows[1].detail,'目送船工离港');
 assert.equal(shop.pages[3].rows[3].detail,'饭盒夹层');
 assert.equal(home.pages[3].rows[3].detail,'沉船旧街');
 assert.match(shop.pages[3].note,/已获救/);assert.doesNotMatch(home.pages[3].note,/已获救/);
 assert.equal(night.pages[3].count,2);assert(!night.pages[3].rows[3].done);assert.match(night.pages[3].rows[3].detail,/明早/);
 assert.deepEqual(shop.tally,{endings:1,kept:15,mail:0,routes:1,menu:6,photos:5})
});
test('终战逐段记进度，获得武器和试用分开计，三条归宿可任意重温',()=>{
 let g=pre(6);
 for(const step of [0,1,2]){
  g.bossStage=step;assert.equal(show(g).pages[4].count,step)
 }
 g=pre(7);assert.equal(show(g).pages[4].count,3);assert.equal(show(g).place,'dive');
 g=pre(8);assert.equal(show(g).pages[4].count,4);assert.equal(show(g).pages[5].count,0);
 g=pre(9);assert.equal(show(g).pages[5].count,1);
 for(const k of ['C','B','A','B']){
  assert(P.finish(g,k));const d=show(g);
  assert.equal(d.pages[5].count,2);assert.equal(d.pages[5].rows[1].detail,P.routes[k]);
  assert.equal(d.tally.endings,g.endings.length);assert.equal(d.current,6);
  assert.deepEqual(P.readProgress(g),g)
 }
 assert.equal(show(g).tally.endings,3)
});
test('只把已拆的回信列入累计，选择不插手也能过第三章',()=>{
 const V=require('../voyages'),g=pre(11);
 assert.equal(show(g).tally.mail,0);assert(V.letter(g,'A1'));assert.equal(show(g).tally.mail,1);
 assert.equal(show(g).pages[2].rows[0].detail,'让父子自己说');
 assert.equal(show(g).pages[2].count,2)
});
