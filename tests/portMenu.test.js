'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),K=require('../portMenu'),A=require('../agenda'),V=require('../voyages'),R=require('../regulars'),N=require('../neighbors');
require('./checkpoints');const runs=require('./runs');
const map=g=>Object.fromEntries(K.headings(g).flatMap(s=>s.items.map(it=>[it.key,it])));
test('36 个入口的码头菜单只给已经开放的入口。每一组布局的键、题名和图标均有效，读取不写入游戏',()=>{
 const records=[...TideReview.list.map((_,i)=>P.readProgress(TideReview.make(i,P))),...runs.list.map((_,i)=>runs.load(i,P)),...runs.after.list.map((_,i)=>runs.after.load(i,P))];
 assert.equal(records.length,36);
 for(const g of [P.newGame(),...records]){
  const saved=structuredClone(g),groups=K.headings(g,4),catalog=map(g),items=groups.flatMap(s=>s.items),keys=items.map(it=>it.key);
  assert.equal(groups.length,4);assert.equal(keys.length,new Set(keys).size);
  for(const section of groups)assert.ok(section.items.length>0&&section.items.length<=5);
  for(const it of items)assert.ok(it.name&&it.icon&&it.note&&!it.note.includes('undefined'));
  for(const k of ['H','J','B','?','Z','Y','K','species','C'])assert.ok(keys.includes(k));
  for(const k of ['M','L','O'])assert.equal(keys.includes(k),g.sold>=2);
  for(const k of ['N','F'])assert.equal(keys.includes(k),!!g.route);
  for(const k of ['G','V','T'])assert.equal(keys.includes(k),!!(g.shop&&g.served));
  assert.equal(keys.includes('letters'),!!V.badges(g).read);assert.equal(keys.includes('I'),g.visits>0);
  assert.equal(keys.includes('U'),!!g.home);assert.equal(catalog.K.notice,N.available(g).length>0);
  if(catalog.O)assert.equal(catalog.O.notice,A.list(g,P).groups.now.length>0);
  if(catalog.G)assert.equal(catalog.G.notice,R.list(g).some(q=>q.due));
  assert.deepEqual(g,saved)
 }
});
test('今日菜单即时反映拆信和约饭变动，新开局九项、完整旅程二十项',()=>{
 const g=P.newGame();assert.equal(Object.keys(map(g)).length,9);
 const active=runs.after.load(7,P);assert.equal(map(active).L.note,'1 封待拆');assert.equal(map(active).letters.note,'11 封已读');
 assert(V.letter(active,'C3'));assert.equal(map(active).letters.note,'12 封已读');assert.equal(map(active).L.notice,false);
 const all=runs.after.load(8,P),menu=map(all);assert.equal(Object.keys(menu).length,20);
 assert.equal(menu.G.note,'2 桌等候');assert.equal(menu.N.note,'3 班可接');assert.equal(menu.O.note,'5 件待办');
 assert.equal(menu.C.note,'5 / 9 张');assert.equal(menu.M.note,'3 片海域')
});
