'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../pilot'),S=require('../channel');
test('当日海图逐列映射目标、暗礁和四标练习范围，末段始终完整',()=>{
 for(const route of ['B','C'])for(const day of [1,3,9,10,211,912,99999]){
  const root=P.map(route,day);
  assert.equal(root.rows.length,14);assert.equal(root.done,false);assert.equal(root.problems,0);
  for(const [i,r] of root.rows.entries()){
   assert.ok(r.rocks.every(j=>j!==r.lane));
   const range=S.section(i);
   assert.equal(range.end-range.begin,3);assert.ok(range.begin<=i&&range.end>=i);
   const b=S.create({route,day,practice:i});
   assert.equal(b.state.total,4);assert.equal(b.state.begin,range.begin);
   assert.deepEqual(S.review(b.state.course),root.rows.slice(range.begin,range.end+1));
   assert.equal(b.state.course[0].x,428);
   assert.ok(P.inspect(route,r,false).shore.includes(P.lanes[r.lane]+'航道'))
  }
 }
 for(const i of [-1,14,1.22,false,NaN,Infinity,'1'])assert.throws(()=>S.section(i))
});
test('遵循提示能在不同帧率下无伤收齐，练习与正航互不移动',()=>{
 for(const route of ['B','C'])for(const day of [1,9,12,16,119])for(const steady of [true,false]){
  const full=S.create({route,day,steady});full.special();full.update(1.66);
  const real=JSON.stringify(full.state);
  for(let i=0;i<14;i++){
   const finished=[],q=S.create({route,day,steady,practice:i,onFinish:a=>finished.push(a)});
   const dt=[1/90,1/30,1/16,.075][i%4];
   for(let j=0;q.state.active&&j<12/dt;j++){
    const hint=P.advice(q.state);
    if(hint)q.shift(hint.lane);
    q.update(dt)
   }
   assert.equal(finished.length,1);
   assert.equal(q.state.hp,4);assert.equal(q.state.score,4);assert.equal(q.state.combo,4);
   assert.ok(S.review(q.state.course).every(row=>row.caught&&!P.missed(row)));
   assert.equal(P.advice(q.state),null)
  }
  assert.equal(JSON.stringify(full.state),real)
 }
});

test('邮袋漏收、护盾生效、触礁和半途救援按实际航标区分，未到的水域不记漏收',()=>{
 const b=S.create({day:9,route:'B'});
 b.update(3.7);assert.ok(b.special());b.update(25);
 const {rows,picked,done,problems}=P.map('B',9,b.state.course);
 assert.equal(b.state.hp,0);assert.ok(done);assert.equal(picked,1);assert.equal(problems,8);
 assert.ok(rows[1].missed);assert.equal(rows[1].missedAt,S.stops[1]);
 assert.equal(P.nextIssue(rows,1),2);
 assert.equal(rows[2].blocked,1);assert.ok(rows[2].missed);assert.equal(rows[2].impact,undefined);
 assert.ok(P.inspect('B',rows[2],true).tip.includes('护盾不能代收'));
 assert.equal(rows[4].impact,1);assert.equal(rows[9].impact,1);
 assert.equal(rows[9].missed,false);assert.equal(P.inspect('B',rows[9],true).tag,'触礁');
 assert.equal(P.nextIssue(rows,9),1);
 assert.ok(rows.slice(10).every(r=>!P.missed(r)&&P.inspect('B',r,true).tag==='未到'))
});
test('净海船队可以从邻道拉网，捕捞范围和触礁判定各自独立',()=>{
 const b=S.create({day:9,route:'C'});
 b.update(2.1);b.special();b.update(1.2);
 const q=P.map('C',9,b.state.course).rows;
 assert.equal(q[0].net,false);assert.equal(q[1].net,true);assert.equal(q[1].collectedAt,S.stops[1]);
 assert.ok(P.inspect('C',q[1],true).tip.includes('中航道展开拖网'));
 const m=S.create({day:9,route:'C'});m.update(3.7);m.special();m.update(.9);
 const t=S.review(m.state.course)[2];
 assert.ok(t.net&&t.caught);assert.equal(t.impact,1);assert.ok(P.missed(t));
 assert.ok(P.inspect('C',t,true).tip.includes('拖网收到了废网，但船在中道触礁'));
 assert.equal(P.laneAt(175),'上、中两道之间');assert.equal(P.laneAt(248),'中、下两道之间')
});


test('正式航道提示不中断手操，邮票加速、慢船和四种帧间隔下都能无伤接齐',()=>{
 for(const route of ['B','C'])for(const day of [1,7,9,13,28,10302])for(const stamp of [false,true])for(const steady of [false,true]){
  const boat=S.create({route,day,stamp,steady}),s=boat.state;
  assert.deepEqual(P.signal(s,false),{text:'航道提示',danger:false});
  let at=0;
  while(s.active&&at<3000){
   const view=P.signal(s,true),a=P.advice(s);
   if(a){
    assert.equal(view.danger,a.danger);assert.ok(view.text.includes('第 '+(a.index+1)+' 标'));
    if(a.action!=='保持航道')boat.steer((a.action.includes('下')?1:-1)*(a.action.includes('两')?2:1))
   }else assert.equal(view.text,'即将靠岸');
   boat.update([1/30,1/60,.075,.05][at++%4])
  }
  assert.equal(s.hp,4);assert.equal(s.score,14);assert.equal(s.progress,1);
  assert.equal(P.signal(s,true).text,'已经靠岸')
 }
});
test('邻道拉网先收货仍要避本航道的礁石，提前变道能保住船体',()=>{
 for(const listen of [true,false]){
  const boat=S.create({route:'C',day:9}),s=boat.state;
  boat.update(3.7);boat.special();boat.update(.23);
  const initial=JSON.stringify(s),step=P.advice(s);
  assert.equal(step.ready,true);assert.equal(step.danger,true);
  assert.deepEqual(P.signal(s,true),{text:'第 3 标 · 下道　避礁 向下一道',danger:true});
  assert.equal(JSON.stringify(s),initial);
  if(listen)boat.steer(1);
  boat.update(.74);assert.equal(s.hp,listen?4:3)
 }
});
test('船体耗尽结算时不再显示换道动作，也不伪报到岸',()=>{
 const boat=S.create({day:9,route:'B'});boat.update(40);
 assert.equal(boat.state.hp,0);assert.ok(boat.state.progress<1);assert.equal(P.advice(boat.state),null);
 assert.deepEqual(P.signal(boat.state,true),{text:'救援船已到',danger:false})
});

test('邮路与清湾的技能最后一瞬仍显示倒数，冷却结束才恢复按钮文字',()=>{
 assert.equal(P.cooldown(4.6),'4.6 秒');assert.equal(P.cooldown(.01),'0.1 秒');
 assert.equal(P.cooldown(0),'');assert.equal(P.cooldown(-1),'')
});
