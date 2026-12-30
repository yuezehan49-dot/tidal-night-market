'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const P=require('../model');
const DR=require('../uiDrawer');

test('码头抽屉按四组收纳背包/任务/图鉴/系统，只读不修改存档状态',()=>{
 const g=P.newGame();
 const snap=structuredClone(g);
 const groups=DR.harborGroups(g,{compact:true,review:false});
 assert.deepEqual(groups.map(x=>x.id),['bag','quest','atlas','system']);
 const ids=groups.flatMap(x=>x.items.map(i=>i.id));
 for(const must of ['bag','ledger','book','journey','neighbors','species','album','gohome','slots','compact','preferences','help','menu']){
  assert.ok(ids.includes(must),must);
 }
 assert.equal(ids.includes('board'),false);
 assert.equal(ids.includes('chart'),false);
 assert.deepEqual(g,snap);
});

test('学会煎鱼并推进旅程后，抽屉自动收纳委托簿、海图、熟客与今日差事并统计红点提示',()=>{
 const g=P.newGame();
 g.sold=2;g.shop=true;g.served=1;g.visits=1;g.route='A';g.endings=['A'];
 const groups=DR.harborGroups(g,{compact:true,review:false});
 const ids=groups.flatMap(x=>x.items.map(i=>i.id));
 for(const unlocked of ['regulars','rush','furnish','board','agenda','daily','chart','coast']){
  assert.ok(ids.includes(unlocked),unlocked);
 }
 const n=DR.notices(g);
 assert.ok(n.shifts>=1);
 assert.equal(n.total,n.mail+n.ready+n.shorts+n.due+n.shifts+n.friends+n.street);
 assert.equal(n.street,1);
});

test('水下抽屉按两类收纳潜点图、相机、净海路线、鱼篓与回家入口',()=>{
 const g=P.newGame();
 const groups=DR.diveGroups(g,{depth:18,rank:2,trash:3,bag:[1,1,0,0],capacity:8},{compact:true});
 assert.deepEqual(groups.map(x=>x.id),['tools','bag']);
 const ids=groups.flatMap(x=>x.items.map(i=>i.id));
 for(const k of ['nav','lens','salvage','log','bag','book','gohome','compact','menu']){
  assert.ok(ids.includes(k),k);
 }
});

test('按键只打开当前可见场景允许的项目，码头和潜水的同键分开处理',()=>{
 const g=P.newGame();
 const shore=DR.harborGroups(g),sea=DR.diveGroups(g,{depth:22,rank:2,trash:0,bag:[0,0,0,0],capacity:8});
 const name=(list,c)=>DR.shortcut(list,{code:'Key'+c});
 assert.equal(name(shore,'C'),'album');assert.equal(name(sea,'C'),'lens');
 assert.equal(name(shore,'M'),'');assert.equal(name(sea,'M'),'nav');
 assert.equal(name(shore,'N'),'');assert.equal(name(sea,'L'),'log');
 assert.equal(name(shore,'Q'),'close');assert.equal(name(sea,'Q'),'close');
 assert.equal(name(shore,'H'),'journey');assert.equal(DR.shortcut(shore,{code:'KeyH',shiftKey:true}),'gohome');
 assert.equal(name(shore,'U'),'gohome');assert.equal(DR.shortcut(sea,{code:'Home'}),'gohome');
 assert.equal(DR.shortcut(shore,{code:'Slash',shiftKey:true}),'help');
 assert.equal(DR.shortcut(shore,{key:'？'}),'help');
 for(const list of [shore,sea]){
  assert.equal(name(list,'P'),'menu');assert.equal(DR.shortcut(list,{code:'Escape'}),'');
  for(const flag of ['metaKey','ctrlKey','altKey','isComposing'])assert.equal(DR.shortcut(list,{code:'KeyC',[flag]:true}),'');
  for(const code of ['Digit1','Tab','Enter','Space','KeyE','ArrowUp','Slash'])assert.equal(DR.shortcut(list,{code}),'');
 }
});

test('岸上与水下每个标注的按键在本场景唯一，未开放的存档和差事不会被快捷键绕过',()=>{
 const g=P.newGame();g.sold=2;g.visits=3;g.shop=true;g.served=1;g.route='B';g.endings=['B'];
 const shore=DR.harborGroups(g,{review:true}),sea=DR.diveGroups(g,{depth:4,rank:3,trash:1,bag:[1,0,0,0],capacity:8});
 assert.equal(shore.flatMap(a=>a.items).some(a=>a.id==='slots'),false);
 assert.equal(DR.shortcut(shore,{code:'KeyN'}),'daily');assert.equal(DR.shortcut(sea,{code:'KeyN'}),'');
 for(const list of [shore,sea])for(const {id,key} of list.flatMap(q=>q.items).filter(q=>q.key)){
  const shiftKey=key.startsWith('Shift+'),letter=shiftKey?key.slice(6):key;
  const code=key==='?'?'Slash':key==='Home'?key:'Key'+letter;
  assert.equal(DR.shortcut(list,{code,key:letter,shiftKey}),id,key);
 }
});
