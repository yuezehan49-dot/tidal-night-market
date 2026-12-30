'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),V=require('../voyages'),A=require('../agenda'),M=require('../mailbook');
const runs=require('./runs');
require('./checkpoints');
const sample=i=>runs.after.load(i,P);
test('回信册只收录拆过的信。三个入口组都不泄漏尚未拆开的台词或当天的寄信人',()=>{
 const all=[...TideReview.list.map((_,i)=>P.readProgress(TideReview.make(i,P))),...runs.list.map((_,i)=>runs.load(i,P)),...runs.after.list.map((_,i)=>sample(i))];
 for(const g of all){
  const old=structuredClone(g),ids=M.collected(g);
  assert.equal(ids.length,V.badges(g).read);
  for(const id of [...V.ids,'','toString','bad']){
   const s=V.ids.includes(id)&&V.status(g,id);
   if(s!=='read'){
    assert.equal(M.read(g,id),null);assert.equal(M.read(g,id,true),null);
    if(s!=='mail')assert.equal(V.sender(g,id),'')
   }else{
    const item=M.read(g,id);
    assert.ok(ids.includes(item.previous));assert.ok(ids.includes(item.next));
    assert.equal(item.site,V.regions[V.region(id)]);assert.equal(item.day,g.jobs.events[id].day);
    assert.equal(M.read(g,item.next).previous,id);
    assert.equal(M.read(g,item.previous).next,id)
   }
  }
  assert.deepEqual(g,old)
 }
});
test('所有 4096 组实际选择都可重温十二封原信与另一种回答。交付日、委托状态和奖励保持原样',()=>{
 const g=sample(8);
 assert.deepEqual(M.collected(g),V.ids);
 const source=structuredClone(V.entries),responses=new Set();
 for(let mask=0;mask<1<<V.ids.length;mask++){
  for(const [i,id] of V.ids.entries())g.jobs.events[id].pick=mask>>i&1;
  const before=JSON.stringify(g.jobs);
  for(const [i,id] of V.ids.entries()){
   const pick=mask>>i&1,v=V.entries[id],orig=M.read(g,id),alt=M.read(g,id,true);
   assert.equal(orig.active,pick);assert.equal(alt.active,1-pick);assert.equal(orig.sender,v.options[pick].next[0]);
   assert.equal(alt.pick,pick);assert.equal(orig.index,i);assert.equal(orig.count,12);
   assert.deepEqual(orig.lines,V.sequence(g,id));assert.deepEqual(alt.choices,orig.choices);
   assert.equal(alt.choices[1],v.options[1-pick].text);
   assert.deepEqual(alt.lines,[...v.opening,['你',alt.choices[1]],v.options[1-pick].finish,v.options[1-pick].next]);
   responses.add(alt.lines[4][1])
  }
  assert.equal(JSON.stringify(g.jobs),before)
 }
 assert.equal(responses.size,24);
 const q=M.read(g,'D1');q.lines.forEach(line=>{line[1]='副本'});q.choices[0]='副本';
 assert.deepEqual(V.entries,source);
 assert.deepEqual(M.read(g,'D1').lines,V.sequence(g,'D1'))
});
test('净海船队的木匠和伙计可代为回信。今早清单和委托簿显示实际落款，拆信后归档',()=>{
 for(const [id,who] of [['C2','木匠'],['C3','伙计']]){
  const g=sample(id==='C2'?6:7),e=g.jobs.events[id];
  e.pick=1;e.stage='done';e.day=g.day-1;
  assert.equal(V.status(g,id),'mail');assert.equal(V.sender(g,id),who);
  assert.notEqual(who,V.entries[id].client);
  assert.equal(V.routeHint(g,id,P),who+'来信了');
  assert.equal(A.list(g,P).groups.letters.find(j=>j.id===id).who,V.groups.C+' · '+who);
  assert.equal(M.read(g,id),null);assert.equal(V.letter(g,id)[0],who);
  assert.equal(V.letter(g,id),null);assert.equal(M.read(g,id).sender,who);
  assert.equal(M.read(g,id,true).lines[4][0],V.entries[id].client)
 }
});
test('一封信可独立查看，翻页环路不会跳到未读委托。导出的文字只含选中的原稿与日期',()=>{
 const g=sample(1);
 g.day++;
 V.letter(g,'D1');
 assert.deepEqual(M.collected(g),['D1']);
 const q=M.read(g,'D1');assert.equal(q.next,'D1');assert.equal(q.previous,'D1');
 const g2=sample(8),before=structuredClone(g2);
 for(const id of V.ids)for(const other of [false,true]){
  const item=M.read(g2,id,other),printed=[];
  const noop=()=>{},ctx={save:noop,restore:noop,translate:noop,scale:noop,beginPath:noop,rect:noop,clip:noop,fillRect:noop,
   fillText:(s,x,y)=>{assert.ok(x>0&&x<768&&y>0&&y<440);printed.push(s)}};
  M.paint(ctx,item,{sea:noop,icon:noop,fish:noop});
  assert.ok(printed.includes(item.title));assert.ok(printed.includes(other?'假如这样回答':'收到的原信'));
  for(const [,line] of item.lines)assert.ok(printed.includes(line));
  assert.ok(!printed.includes(M.read(g2,id,!other).lines[4][1]))
 }
 assert.deepEqual(g2,before)
});
