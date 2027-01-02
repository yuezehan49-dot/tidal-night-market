'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const F=require('../firstHour'),P=require('../model'),D=require('../uiDrawer'),E=require('./entry'),B=require('../marketBuzz'),H=require('./revivalFixture');
test('首日两键随回港与交鱼状态更新，今日任务只读并逐项划掉',()=>{
 const g=P.newGame();assert.deepEqual(F.quick(g,'dive'),[['dive','下海'],['chef','交鱼']]);
 assert.deepEqual(F.today(g).map(q=>q.done),[false,false,false]);
 g.stock[0]=2;assert.deepEqual(F.today(g).map(q=>q.done),[true,false,false]);
 g.sold=1;g.stock[0]=1;assert.equal(F.quick(g,'chef')[1][1],'再交一尾');
 assert.deepEqual(F.today(g).map(q=>q.done),[true,true,false]);
 g.sold=2;g.stock[0]=0;assert.ok(F.today(g).every(q=>q.done));
 assert.deepEqual(F.quick(g,'house')[1],['house','修老屋']);
 for(const [sold,stock,task,goal] of [[0,0,'捕一尾','dive'],[0,1,'交第一尾','chef'],[1,0,'再捕一尾','dive'],[1,1,'学煎鱼','chef']]){
  g.sold=sold;g.stock[0]=stock;
  const choices=F.tasks(g).filter(q=>!q.disabled);
  assert.deepEqual(choices.map(q=>[q.title,q.target]),[[task,goal]])
 }
});
test('显示入口随天数和真实进度开放，手记、熟客、双灶和委托不抢开局',()=>{
 const g=P.newGame(),ids=()=>F.groups(g,D.harborGroups(g)).flatMap(q=>q.items.map(x=>x.id));
 for(const key of ['book','regulars','rush','board','deep'])assert.ok(!ids().includes(key));
 assert.ok(!F.keys(g).has('J'));g.day=2;assert.ok(F.keys(g).has('J'));assert.ok(ids().includes('book'));
 g.day=3;assert.ok(ids().includes('deep'));assert.ok(!ids().includes('regulars'));
 g.sold=2;assert.ok(ids().includes('board'));g.shop=true;g.served=1;
 for(const id of ['regulars','rush'])assert.ok(ids().includes(id));assert.ok(F.keys(g).has('T'))
});
test('九十个起点均可展开原入口，三项清单和抽屉分组不改变存档',()=>{
 for(const {hash} of E.list(P)){
  const g=H.get(hash),copy=structuredClone(g),all=D.harborGroups(g,{compact:true});
  assert.deepEqual(F.groups(g,all,true),all);assert.equal(F.today(g).length,3);
  for(const group of F.groups(g,all))for(const it of group.items)if(it.key)assert.equal(D.shortcut(all,{code:'Key'+it.key.at(-1),shiftKey:it.key.startsWith('Shift+'),key:it.key}),it.id);
  assert.deepEqual(g,copy,hash)
 }
});
test('口碑墙家常、招牌默认仅三列，展开后显示成本与差额且不消耗食材',()=>{
 const g=H.get('#play=H10'),copy=structuredClone(g);
 for(const tab of [0,1]){
  let html;const actions={};const ops={action:(title,fn)=>{actions[title]=fn;return title},panel:(t,id,s)=>{html=s},icon:()=>'',fish:-1};
  B.open(g,ops,tab);assert.doesNotMatch(html,/卖鱼|多赚|香料/);assert.match(html,/展开明细/);
  actions['展开明细']();assert.match(html,/卖鱼.*香料.*多赚/);
  actions['收起明细']();assert.doesNotMatch(html,/卖鱼|多赚|香料/)
 }
 assert.deepEqual(g,copy)
});
test('当天学会菜就提示修灶，试炼、长桌宴与选择归宿分别在实际完成时划掉',()=>{
 const g=P.newGame();g.sold=2;g.said.push('1.3');
 assert.deepEqual(F.today(g).map(v=>v.done),[true,false,false]);
 for(const [code,done] of [['C08',[true,true,false]],['C09',[true,false,false]]]){
  const save=H.get('#play='+code);assert.deepEqual(F.today(save).map(v=>v.done),done);
  assert.ok(F.today(save).some(x=>!x.done&&x.target===P.objective(save)[0]))
 }
 const at=H.get('#play=C09');at.feast=true;
 assert.deepEqual(F.today(at).map(v=>v.done),[true,true,false]);assert.equal(F.today(at)[2].target,'guest')
});
