'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),R=require('../tideRun'),C=require('../coast'),N=require('../navigation');
const Q=require('../runChart'),L=require('../landing'),J=require('../diveLog'),V=require('./entry');
global.window={};require('../dive');require('../story');
function start(g,seed,zone='D',options={}){
 const d=window.createDive({zone,expedition:g,seed,waste:g.waste,xp:g.xp,coast:C.survey(g,zone),
  landmarks:N.points(g,{zone,cargo:[],rank:P.rank(g.xp),chest:g.chest,found:g.lamp}),
  hasLamp:true,chest:true,elite:true,rescued:true,capacity:P.capacity(g),level:+g.tank,...options});
 d.state.cargo=[];J.start(d.state,g.day);d.skipEntry();return d
}
const book=()=>V.at('#play=H10',P).record;
test('本趟海图 · 三层各一地貌、一独特事件，九处标记可逐一点中，已取走的点不再可选',()=>{
 const events=new Set(),forms=new Set();
 for(let seed=0;seed<512;seed++){
  const r=R.layout({seed});
  const kinds=r.nodes.filter(o=>o.kind!=='sample').map(o=>o.kind);
  a.equal(new Set(kinds).size,3);a.equal(new Set(r.styles).size,3);
  a.equal(r.nodes.length,9);events.add(kinds.join());forms.add(r.styles.join());
  for(const o of r.nodes){
   const p=Q.marker(o);
   a.ok(p.x>=31&&p.x<360&&p.y>0&&p.y<314);
   a.equal(Q.closest(r,p.x,p.y),o);
   o.done=true;a.notEqual(Q.closest(r,p.x,p.y),o)
  }
  a.equal(Q.suggest({run:r}),null)
 }
 a.equal(events.size,24);a.equal(forms.size,6)
});
test('天然样本成对才给当趟效果，货袋与重复采集不计，三层奖励既能叠加也会重置',()=>{
 let caches=0;
 for(let seed=0;seed<48;seed++){
  const r=R.layout({seed}),notes=[];
  const take=o=>R.advance(r,o,0,(_,str)=>notes.push(str));
  for(const i of [2,0,1]){
   const [a1,a2,spot]=r.nodes.filter(o=>o.band===i),style=r.styles[i];
   if(spot.kind==='cache'){take(spot);caches++}
   take(a1);take(a1);
   a.equal(r.pairs[i],1);a.equal(r.active[style],false);take(a2);
   a.equal(r.pairs[i],2);a.equal(r.active[style],true);a.ok(notes.at(-1).includes(R.effects[style]))
  }
  a.equal(R.speed(r,320,62,0,1,false),130*1.15);
  a.equal(R.cost(r,0),1);a.ok(R.cost(r,2)>R.cost(r,1));a.ok(Math.abs(R.cost(r,2)-(1+.42*.65))<1e-10);
  const next=R.layout({seed});a.deepEqual(next.active,[false,false,false]);a.deepEqual(next.pairs,[0,0,0])
 }
 a.ok(caches>0)
});
function navigate(d,p){
 const s=d.state,r=s.run,prior=R.value(r.earned),before=structuredClone(r),air=s.oxygen;
 const preview=Q.preview(s,p,d.motion);
 a.deepEqual(r,before);a.equal(s.oxygen,air);
 a.ok(preview.arrived,'航线不可达 '+[r.seed,p.key]);
 a.equal(preview.picked.at(-1),p.key);
 for(let i=0;i<540&&!p.done;i++){
  d.update(1/30,N.steering(s,p)||{});J.watch(s,d.elapsed)
 }
 a.ok(p.done);a.equal(Q.preview(s,p,d.motion),null);
 a.ok(Math.abs(s.oxygen-preview.oxygen)<1e-6,'耗氧差 '+[r.seed,p.key,s.oxygen,preview.oxygen]);
 a.equal(R.value(r.earned)-prior,preview.coins);
 a.ok(Math.abs(s.x-preview.trace.at(-1).x)<1e-5);a.ok(Math.abs(s.worldY-preview.trace.at(-1).y)<1e-5)
}
test('航线预演与实际潜水一致 · 跨三海域游动、返程、洋流、途中补氧、采集样本和当趟加成',()=>{
 const g=book();
 for(let seed=0;seed<12;seed++){
  const d=start(g,seed,['D','B','C'][seed%3],{stamp:seed%2===0,relaxed:seed%4===0});
  const r=d.state.run;
  if(seed%2)d.descend(1);
  for(const i of [8,7,6,3,5,4,2,0,1])if(!r.nodes[i].done)navigate(d,r.nodes[i]);
  a.equal(r.seen,9);a.equal(Q.suggest(d.state),null);a.deepEqual(r.active,[true,true,true])
 }
});
test('低氧优先推荐气泡泉，氧不足时预演中止，已采集、外来目标与独立渔场不预扣',()=>{
 const d=start(book(),11),s=d.state,r=s.run,p=r.nodes[8];
 const spring=r.nodes.find(o=>o.kind==='air')||r.nodes[2];spring.kind='air';
 s.oxygen=23;a.equal(Q.suggest(s),spring);s.oxygen=.01;
 const next=Q.preview(s,p);a.equal(next.risk,'short');a.ok(!next.arrived);a.equal(next.oxygen,0);
 a.equal(s.oxygen,.01);a.equal(r.seen,0);
 a.equal(Q.preview(s,{...p}),null);a.equal(Q.preview({},p),null);
 const pool=R.layout({seed:1,pool:true});a.equal(Q.preview({run:pool},pool.nodes[0]),null)
});
test('连续两次返港、休息、读档保留蓝图和图鉴及深度，第三次入水重新分配地形与临时奖励',()=>{
 let g=book(),history=[],depth=g.coast.D.maxDepth;
 const fish=structuredClone(g.fishBook);
 for(const seed of [5,41,49]){
  const d=start(g,seed),s=d.state,r=s.run;
  a.deepEqual(r.pairs,[0,0,0]);a.equal(r.seen,0);a.equal(r.best,depth);a.deepEqual(g.fishBook,fish);
  for(const old of history)a.notDeepEqual(old.rocks,r.rocks);
  if(history.length===2){a.deepEqual(r.perks,[true,true,true]);a.equal(d.descend(2),true);break}
  for(const p of r.nodes)if(!p.done)navigate(d,p);
  const next=L.prepare(g,s,true,window.TideStory).next;
  a.equal(next.coins-g.coins,R.value(r.earned));depth=Math.max(depth,s.maxDepth);
  P.sleep(next);g=P.readProgress(JSON.parse(JSON.stringify(next)));
  a.equal(g.coast.D.maxDepth,depth);a.equal('active' in g.drift,false);a.equal('pairs' in g.drift,false);history.push(r)
 }
});
