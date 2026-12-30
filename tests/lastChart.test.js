'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),S=require('../channel'),L=require('../living'),pilot=require('../pilot');
require('./checkpoints');
const sample=()=>TideReview.make(10,P);
const copy=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
function cross(route,day,path,spells=[],steady=false,stamp=false){
 const boat=S.create({route,day,steady,stamp}),s=boat.state;
 const seen=new Set();
 while(s.active){
  const a=pilot.advice(s);
  if(a)boat.shift(path?path[a.index]-1:a.lane);
  if(a&&spells.includes(a.index+1)&&!seen.has(a.index)&&s.course.find(o=>o.i===a.index).x-s.x-s.distance<92){
   boat.special();seen.add(a.index)
  }
  boat.update(1/48)
 }
 return s
}
const patchy=[2,2,2,2,2,1,1,3,3,1,2,1,1,2];
test('清湾第一次领七件，重跑满分仍复盘本次结算的拖网、触礁与漏收',()=>{
 const g=require('./shoreJourney').load(11,P),before=g.clean;
 const s=cross('C',g.day,patchy,[2]);assert.equal(s.score,7);assert.equal(s.hp,3);
 assert.equal(L.finish(g,'C',7,s).payment,32);
 assert.equal(g.coins,373);assert.equal(g.clean,before+7);
 const rows=S.review(s.course);
 assert.ok(rows[1].net);assert.equal(rows[3].impact,1);
 const full=cross('C',g.day);assert.equal(L.finish(g,'C',14,full).payment,0);
 assert.equal(g.paper.C.record,14);assert.equal(g.paper.C.last,7);
 const a=L.lastChart(copy(g),'C');assert.equal(a.hp,3);assert.equal(a.score,7);
 assert.deepEqual(S.review(a.course),rows);assert.equal(g.coins,373);assert.equal(g.clean,before+7);
 assert.equal(L.lastChart(g,'B'),null);
 P.sleep(g);assert.equal(g.day,8);assert.deepEqual(L.lastChart(copy(g),'C'),a);
 const first=cross('C',g.day,null,[],true,true);L.finish(g,'C',first.score,first);
 const b=L.lastChart(copy(g),'C');
 assert.equal(b.day,8);assert.equal(b.log.slow,true);assert.equal(b.log.stamp,false);assert.equal(g.clean,before+21)
});
test('邮路记住护盾所在礁石，复盘按当时慢速与邮票状态独立恢复',()=>{
 for(const speed of [false,true]){
  const g=require('./shoreJourney').load(10,P);
  const path=[2,3,1,3,1,2,3,2,3,1,2,3,1,3];
  const boat=cross('B',g.day,path,[3],speed,true);
  assert.equal(boat.score,13);assert.equal(boat.hp,4);
  assert.equal(L.finish(g,'B',boat.score,boat).payment,56);
  const q=L.lastChart(copy(g),'B');
  assert.equal(q.log.stamp,true);assert.equal(q.log.slow,speed);
  assert.deepEqual(S.review(q.course),S.review(boat.course));
  assert.equal(S.review(q.course)[2].blocked,0);
 }
});
test('两条船各留一份结算航线，旧存档没有图仍可继续，分段、弃船与错误航线不写账',()=>{
 const g=sample();
 assert.equal(L.lastChart(g,'B'),null);
 const a=cross('C',g.day),b=cross('B',g.day),segment=S.create({route:'C',day:g.day,practice:4});
 segment.update(30);
 const snapshot=JSON.stringify(g);
 for(const s of [segment.state,S.create({route:'C',day:g.day}).state,b,cross('C',g.day+1)]){
  assert.throws(()=>L.finish(g,'C',14,s));assert.equal(snapshot,JSON.stringify(g))
 }
 assert.throws(()=>L.finish(g,'C',11,a));assert.equal(snapshot,JSON.stringify(g));
 L.finish(g,'C',14,a);L.finish(g,'B',14,b);P.sleep(g);
 const same=copy(g);assert.deepEqual(same,g);
 const log=L.lastChart(same,'B');log.log.marks[0][1]=0;log.course[0].missed=true;
 assert.deepEqual(same,g);
 L.finish(same,'B',7);assert.equal(L.lastChart(same,'B'),null);
 assert.deepEqual(L.lastChart(same,'C'),L.lastChart(g,'C'))
});
test('拒绝篡改上次结算的航标数量、收货位置、礁石、技能、日期和航速',()=>{
 const g=require('./shoreJourney').load(11,P),s=cross('C',7,patchy,[2]);
 L.finish(g,'C',s.score,s);
 for(const change of [
   a=>a.chart.marks.pop(),a=>a.last=6,a=>a.day=6,a=>a.chart.slow=2,a=>a.chart.stamp=true,
   a=>a.chart.marks[0]=['miss',209,0],a=>a.chart.marks[0][1]=140,a=>a.chart.marks[0][2]=1,
   a=>a.chart.marks[3][2]=-2,a=>a.chart.marks[3][2]=1,a=>a.chart.marks[3][1]=279,
   a=>a.chart.marks[1][0]='got',a=>a.chart.marks[4][0]='n',a=>a.chart.marks[5].push(0),
   a=>{for(const i of [4,5,6])a.chart.marks[i][2]=[1,2,3][i-4]}
 ]){
  const v=structuredClone(g);change(v.paper.C);assert.throws(()=>copy(v))
 }
 const b=structuredClone(g);b.paper.A.chart=b.paper.C.chart;assert.throws(()=>copy(b));
 const old=structuredClone(g);delete old.paper.C.chart;assert.deepEqual(copy(old),old);
 assert.equal(L.lastChart(old,'C'),null)
});

test('混合帧率与不同掌舵时机，所有成功靠岸的航标复原后判定一致',()=>{
 let seed=89062,num=0;
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(const route of ['B','C'])for(let day=1;day<=90;day++){
  const boat=S.create({route,day,steady:rnd()<.55,stamp:rnd()<.5}),s=boat.state;
  let next=0;
  while(s.active){
   const a=pilot.advice(s);
   if(a&&s.time>=next){
    boat.shift(rnd()<.62?a.lane:Math.floor(rnd()*3));if(rnd()<.23)boat.special();
    next=s.time+.07+rnd()*.93
   }
   boat.update(.01+rnd()*.069)
  }
  if(!s.hp||s.score<4)continue;
  const raw=S.saveChart(s,route,day,s.score);assert.ok(JSON.stringify(raw).length<700);
  const archive=S.openChart(route,day,s.score,JSON.parse(JSON.stringify(raw)));
  assert.deepEqual(S.review(archive.course),S.review(s.course));assert.equal(archive.hp,s.hp);num++
 }
 assert.ok(num>=125)
});
