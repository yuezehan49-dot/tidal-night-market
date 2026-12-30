'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),NN=require('../neighbors'),H=require('../loft'),A=require('../acts'),S=require('../passage');
require('./checkpoints');
function base(cat=false){
 const g=P.readProgress(TideReview.make(8,P));g.family='挪碗';g.gift='sent';g.giftDay=3;g.reunion=true;
 g.passage=S.at('guests');g.period='night';if(cat){g.home=true;H.buy(g,'cat')}
 return g
}
function arrange(list){
 if(!list.length)return [[]];
 return list.flatMap((x,i)=>arrange(list.filter((_,j)=>j!==i)).map(t=>[x,...t]))
}
const copy=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
test('三桌与加猫座四桌的 30 种拜访顺序，最后一桌不会挤掉任何席间小剧场',()=>{
 let count=0;
 for(const cat of [false,true]){
  const guests=A.tableTalk(base(cat),P,H);assert.equal(guests.length,cat?4:3);
  for(const order of arrange(guests)){
   let g=base(cat);
   for(let i=0;i<=order.length;i++){
    const before=JSON.stringify(g),v=A.tableVisit(g,guests,NN);
    assert.equal(JSON.stringify(g),before);assert.equal(v.greeted,i);assert.equal(v.total,order.length);
    assert.deepEqual(v.plays,['5A','5B']);assert.equal(v.first,v.open[0]);assert.equal(v.open.length,order.length-i);
    assert.equal(g.feast,false);if(!order[i])break;
    g.said.push(...order[i].keys);g=copy(g)
   }
   count++
  }
 }
 assert.equal(count,30)
});
test('挪碗与送饭分开记，听过留座后桌上仍有饭盒故事，已选的小剧场不再出现',()=>{
 let g=base(),guests=A.tableTalk(g,P,H),pair=guests[1];assert.deepEqual(pair.keys,['52bowl','52sent']);
 g.said.push('52bowl');assert.ok(A.tableVisit(g,guests,NN).open.includes(pair));
 g.said.push('52sent');assert.ok(!A.tableVisit(g,guests,NN).open.includes(pair));
 for(const id of ['5B','5A']){
  assert.ok(NN.award(g,id,1,'table'));g=copy(g);assert.ok(!A.tableVisit(g,guests,NN).plays.includes(id));
  assert.ok(!NN.award(g,id,1,'table'));assert.equal(g.passage.step,'guests')
 }
 assert.deepEqual(A.tableVisit(g,guests,NN).plays,[]);
 assert.deepEqual(NN.available(g,'invite'),['5C'])
});
test('全跳过、只看一桌或全部拜访，完成共宴都能直接选任一归宿',()=>{
 for(const cat of [false,true])for(const n of [0,1,4])for(const route of ['A','B','C']){
  const g=base(cat),guests=A.tableTalk(g,P,H);
  g.said.push(...guests.slice(0,n).flatMap(o=>o.keys));
  assert.equal(A.tableVisit(g,guests,NN).greeted,Math.min(n,guests.length));
  assert.equal(P.finish(g,route),false);g.passage=null;g.feast=true;
  assert.ok(P.finish(g,route));assert.equal(copy(g).route,route)
 }
});
test('阿葱闻到的菜和老罗的接话一致，只有香辣汤保留整段原词',()=>{
 const raw=NN.plays['5B'].lines.map(([,s])=>s);
 for(const soup of ['', 'light','spicy']){
  const g={...base(),soup};
  const lines=raw.map(s=>NN.format(g,'5B',s,P.fish));
  if(soup==='spicy'){
   assert.deepEqual(lines,raw);assert.match(lines[0],/怪味汤/);assert.match(lines[1],/我那汤/)
  }else{
   assert.match(lines[0],/辣椒/);assert.doesNotMatch(lines.join(''),/怪味汤|我那汤/);
   assert.match(lines[1],/小祖宗，你当众/);assert.equal(lines[2],raw[2])
  }
 }
});

test('邀约首句能选退休宣言，直接继续、选完或中途重载时不重复写入，不限制归宿',()=>{
 for(const brief of [false,true])for(const answer of [-1,0,1]){
  const g=base();g.passage=S.at('invite',{brief});const start=copy(g);
  assert.equal(A.inviteChoices(start,NN),true);
  if(answer!==-1){
   assert.ok(NN.award(start,'5C',answer,'invite'));
   assert.equal(A.inviteChoices(copy(start),NN),false);
   assert.equal(!!NN.award(start,'5C',1-answer,'invite'),false)
  }
  start.passage.page=1;assert.equal(A.inviteChoices(copy(start),NN),false);
  start.passage=null;start.feast=true;
  for(const route of ['A','B','C']){
   const end=copy(start);assert.ok(P.finish(end,route));assert.deepEqual(end.endings,[route])
  }
 }
});
test('三场小剧场的开场、选择和回应可逐页重开，不额外写入一笔选择',()=>{
 for(const id of ['5A','5B','5C'])for(const brief of (id==='5C'?[true,false]:[false]))for(const answer of [0,1]){
  const stage=NN.notes[id][0],step=stage==='table'?'guests':'invite';
  let g=base(true);g.passage=S.at(step,{brief});
  const play=NN.plays[id],initial=JSON.stringify([g.coins,g.stock,g.day,g.journal,g.crewCount,g.said]);
  for(const [part,n] of [['lines',A.pages(play.lines).length],['choose',1],['reply',A.pages(play.picks[answer].reply).length]]){
   if(part==='reply')assert.ok(NN.award(g,id,answer,stage));
   for(let page=0;page<n;page++){
    const expected={id,part,page};
    g.passage.side=S.sideCut(g,g.passage,id,part,page);
    assert.deepEqual(g.passage.side,expected);
    g=copy(g);assert.equal(g.passage.step,step);assert.equal(g.passage.brief,brief);
    assert.equal(g.passage.page,0);assert.deepEqual(g.passage.side,expected);
    assert.equal(NN.picked(g,id),part==='reply'?answer:undefined);
    assert.equal(JSON.stringify([g.coins,g.stock,g.day,g.journal,g.crewCount,g.said]),initial)
   }
   assert.equal(S.sideCut(g,g.passage,id,part,n),null)
  }
  assert(!NN.award(g,id,1-answer,stage));delete g.passage.side;g=copy(g);
  assert.equal(g.passage.side,undefined);assert.equal(NN.offer(g,id,stage),false);assert.equal(g.feast,false)
 }
});
test('下次再聊不会登记回复，三线仍能直接选择，重读已选回应时只使用旅程里真正选过的分支',()=>{
 for(const route of ['A','B','C'])for(const id of ['5A','5B','5C']){
  let g=base();if(id==='5C')g.passage=S.at('invite');
  g.passage.side=S.sideCut(g,g.passage,id,'choose');g=copy(g);
  delete g.passage.side;g=copy(g);assert(!g.neighbors.choices[id]);
  const stage=NN.notes[id][0];assert(NN.offer(g,id,stage));assert.ok(NN.award(g,id,0,stage));
  g.passage.side={...S.sideCut(g,g.passage,id,'reply'),pick:1,coins:111,message:'别处的回应'};
  const recovered=copy(g);assert.deepEqual(recovered.passage.side,{id,part:'reply',page:0});assert.equal(NN.picked(recovered,id),0);
  recovered.passage=null;recovered.feast=true;assert(P.finish(recovered,route));assert.equal(copy(recovered).route,route)
 }
});
test('席间书签拒绝不是这张桌的剧情、未选的回应、过期或越界的页码',()=>{
 const g=base(),v={id:'5A',part:'lines',page:0};
 for(const side of [[],null,{},'5A',v.id,42,...[{id:'3C'},{id:'__proto__'},{id:'5C'},{id:0},
   {part:'reply'},{part:'story'},{part:null},{part:undefined},{page:'0'},{page:-1},{page:1.5},{page:undefined},{page:4},{part:'choose',page:1}].map(m=>({...v,...m}))]){
  assert.throws(()=>copy({...g,passage:{...g.passage,side}}),/场景书签/)
 }
 for(const p of [S.at('guests',{page:1}),S.at('apron'),S.at('briefSeat',{brief:true}),S.at('invite')]){
  assert.throws(()=>copy({...g,passage:{...p,side:v}}),/场景书签/)
 }
 assert.throws(()=>copy({...g,period:'day',passage:{...g.passage,side:v}}),/场景书签/);
 NN.award(g,'5A',1,'table');g.passage.side=v;
 assert.throws(()=>copy(g),/场景书签/);g.passage.side={...v,part:'reply'};g.neighbors.choices['5A'].day--;
 assert.throws(()=>copy(g),/场景书签/)
});
