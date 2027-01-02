'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),R=require('../tideRun'),C=require('../coast'),N=require('../navigation');
const D=require('../deepCatch'),L=require('../landing'),A=require('../archives'),J=require('../diveLog'),V=require('./entry');
global.window={};require('../dive');require('../story');
const get=id=>V.at('#play='+id,P).record;
function start(g,seed=0,zone='D',other={}){
 const s=window.createDive({zone,expedition:g,waste:g.waste,coast:C.survey(g,zone),xp:g.xp,
  landmarks:N.points(g,{zone,cargo:[],rank:P.rank(g.xp),chest:g.chest,found:g.lamp}),
  hasLamp:zone!=='D'||g.lamp,chest:zone!=='D'||g.chest,elite:zone!=='D'||g.elite,rescued:zone!=='D'||g.rescued,
  capacity:P.capacity(g),seed,firstNet:!g.sold,ultimate:g.heart,level:+g.tank,...other});
 s.state.cargo=[];J.start(s.state,g.day);return s
}
function tick(d,t=1/15,input={}){
 d.update(t,input);J.watch(d.state,d.elapsed)
}
function reach(d,p){
 const s=d.state;
 for(let i=0;i<210&&!p.done;i++){
  const move=N.steering(s,p);
  if(!move)break;
  tick(d,1/15,move)
 }
 a.ok(p.done||!N.steering(s,p),JSON.stringify([R.code(s.run),p.name,p.x,p.y,s.x,s.worldY,s.oxygen]))
}
function trip(g,d){J.watch(d.state,d.elapsed);return L.prepare(g,d.state,true,window.TideStory).next}
test('程序海域 · 2048 份种子，分层、事件、采集点和礁石碰撞共用坐标，中央主航道全程畅通',()=>{
 const variety=new Set(),event=new Set(),book=get('H10');
 const anchors=N.points(book,{zone:'D',cargo:[],rank:3});
 for(let seed=0;seed<2048;seed++){
  const r=R.layout({seed,anchors});
  a.equal(r.nodes.length,9);a.equal(r.flows.length,3);
  variety.add(JSON.stringify(r.rocks));
  for(let k=0;k<3;k++){
   const points=r.nodes.filter(o=>o.band===k);
   a.equal(points.length,3);a.equal(points.filter(o=>o.kind==='sample').length,2);event.add(points[2].kind)
  }
  for(const p of r.nodes){
   a.equal(R.at(p.y),p.band);a.equal(R.project(r,p.x,p.y),p.x);
   a.ok(anchors.every(q=>Math.hypot(q.x-p.x,q.y-p.y)>50))
  }
  for(let y=62;y<1057;y+=12)for(const x of [249,391])a.equal(R.project(r,x,y),x);
  for(const [x,y] of [[169,278],[332,816],[458,376],[240,480],[161,610],[524,795],[308,984]])a.equal(R.project(r,x,y),x)
 }
 a.equal(variety.size,2048);a.deepEqual(event,new Set(Object.keys(R.spots)))
});
test('同一海图还原同一鱼群；重掷后地形、鱼种、鱼位、资源与事件改变，第一网仍只中一尾银鳞',()=>{
 const g=P.newGame(),d=start(g,31),b=start(g,31),c=start(g,37);
 a.deepEqual(d.state.run,b.state.run);a.deepEqual(d.survey(),b.survey());
 for(const key of ['nodes','rocks','flows'])a.notDeepEqual(d.state.run[key],c.state.run[key]);
 a.notDeepEqual(d.survey().fish,c.survey().fish);
 for(let i=0;i<48;i++){
  const e=start(g,i);e.update(.38);
  a.ok(e.cast());a.deepEqual(e.state.bag,[1,0,0,0]);
  a.equal(trip(g,e).coins,0)
 }
});
test('真实自动寻路穿越三层，拿齐九处物资，最深记录与三张图纸跨日延续',()=>{
 let g=get('H10');
 for(let seed=0;seed<6;seed++){
  const d=start(g,seed),s=d.state;
  a.ok(!s.run.seen);
  for(const p of s.run.nodes)if(!p.done)reach(d,p);
  a.equal(s.run.seen,9);const got=R.value(s.run.earned);
  a.ok(got>=32);a.ok(s.maxDepth>=32);a.ok(s.oxygen>0);
  const next=trip(g,d);a.equal(next.coins,g.coins+got);a.equal(next.revenue,g.revenue+got);
  a.equal(next.coast.D.maxDepth,Math.max(g.coast.D.maxDepth,s.maxDepth));
  a.deepEqual(next.fishBook,g.fishBook);a.equal(next.chest,g.chest);
  P.sleep(next);g=P.readProgress(JSON.parse(JSON.stringify(next)));
  if(seed>=1)a.deepEqual(R.perks(g),[true,true,true])
 }
});
test('新档自由探索到海沟，深度达标返港才开下潜索，沿索不会偷过任务或重复使用',()=>{
 const g=P.newGame(),s=start(g,12);
 a.ok(!s.descend(1)&&!s.descend(2));tick(s,5.6,{dy:1});
 a.ok(s.state.maxDepth>=32);a.ok(!s.descend(1));
 const next=trip(g,s);a.equal(next.lamp,false);a.equal(next.rescued,false);a.equal(next.chest,false);
 const q=start(next,13);a.ok(q.descend(2));a.equal(q.state.depth,32);
 a.ok(!q.descend(1));J.watch(q.state,0);a.ok(trip(next,q))
});
test('水压与风险收益随深度递增，气泉有上限；临时事件与图纸变化不会重复入账',()=>{
 const extra=[];
 for(let i=0;i<3;i++){
  const r=R.layout({seed:5});r.nodes.length=0;
  R.advance(r,{x:320,y:155+i*336},10);a.equal(r.spent,10*R.layers[i].cost);
  R.record(r,{y:155+i*336,id:1});extra.push(R.value(r.earned))
 }
 a.deepEqual(extra,[0,2,5]);
 const g=get('H10');g.drift=R.fresh();g.drift.samples=[3,3,3];
 const d=start(g,209,'B'),s=d.state;
 const o=s.run.nodes[0];o.kind='air';o.x=s.x;o.y=s.worldY;tick(d,.15);
 a.ok(s.oxygen<=100);a.equal(s.run.springs,1);
 tick(d,.3);a.equal(s.run.springs,1);
 const check=R.layout({seed:2,progress:g});
 R.advance(check,{x:320,y:780},1);a.ok(Math.abs(check.spent-1.21)<.001)
});
test('三片海域补氧都可读回，航迹仍拒绝没有泉眼的增氧和不合理深度',()=>{
 for(const zone of ['D','B','C']){
  const g=get('H10'),d=start(g,133,zone),s=d.state;
  const spring=s.run.nodes.find(n=>n.kind!=='sample');spring.kind='air';
  tick(d,23);reach(d,spring);
  const next=trip(g,d),r=next.traces[zone];
  a.ok(r.events.some(e=>e[1]===16));a.ok(r.points.some((v,i)=>i&&v[3]>r.points[i-1][3]));
  r.events=r.events.filter(e=>e[1]!==16);
  a.throws(()=>P.readProgress(next),/航迹/)
 }
});
test('离开网页只保留一份返港副本：矿物、鱼货、余额、图纸与账本一起校验，不许加钱或改样本',()=>{
 const g=get('H10'),d=start(g,11),base=structuredClone(g);
 reach(d,d.state.run.nodes[3]);d.switchWeapon();
 if(!d.state.inSight){d.mark(2);reach(d,{...d.state.mark.ref,range:26})}
 d.cast();tick(d,.08);
 const next=trip(g,d);
 a.deepEqual(base,g);a.ok(next.coins>g.coins);
 const db=new Map(),ar=A.create({key:'test',backend:()=>({setItem:(k,v)=>db.set(k,v),getItem:k=>db.get(k)??null,removeItem:k=>db.delete(k)}),parse:P.readProgress});
 a.ok(ar.auto(g));a.ok(ar.reserve(g,next,'D'));a.deepEqual(ar.pending(g).next,next);
 for(const fn of [g=>g.coins++,g=>g.drift.samples[2]++,g=>g.drift.haul[0]++,g=>g.drift.samples[0]=-1,g=>g.ledger[0].money.seaFind++]){
  const b=structuredClone(next);fn(b);a.equal(ar.reserve(g,b,'D'),false)
 }
 a.ok(ar.auto(next));a.equal(ar.pending(g),null);a.equal(ar.pending(next),null)
});
test('32 种鱼的深潜渔场也换地形和事件，暂停冻结潜水，退出不抹图鉴与装备',()=>{
 const g=get('H10'),atlas=structuredClone(g.fishBook.records),suit=g.fishBook.suit;
 for(let k=0;k<4;k++){
  const d=D.begin(g,k);a.ok(d);const s=d.s,initial=structuredClone(s.run);
  a.ok(d.pause());d.step(.08);a.deepEqual(s.run,initial);d.pause(false);d.step(.08);
  a.ok(s.run.spent>0);d.stop();
  const e=D.begin(g,k);a.notDeepEqual(e.s.run.rocks,s.run.rocks);a.notDeepEqual(e.s.run.nodes,s.run.nodes);e.stop()
 }
 a.equal(g.fishBook.suit,suit);a.deepEqual(P.readProgress(g).fishBook.records,atlas)
});
test('三海区 384 次连续导航，每趟采满九点，返港后重读包含补氧航迹和实际收入的存档',()=>{
 const late=get('H10');
 let springs=0;
 for(let k=0;k<384;k++){
  const zone=['D','B','C'][k%3],seed=157*k+115,g=k%12===0?P.newGame():structuredClone(late);
  const d=start(g,seed,zone,{relaxed:k%4===3}),s=d.state;
  a.equal(s.run.nodes.length,9);
  for(const p of s.run.nodes){
   reach(d,p);
   a.ok(p.done,zone+' / '+seed+' / '+p.key)
  }
  a.equal(s.run.seen,9);a.ok(s.oxygen>0);
  const next=trip(g,d);
  a.equal(next.coins,g.coins+R.value(s.run.earned));
  const restored=P.readProgress(JSON.parse(JSON.stringify(next)));
  a.deepEqual(restored.drift,next.drift);
  a.deepEqual(restored.traces[zone],next.traces[zone]);
  springs+=s.run.springs||0
 }
 a.ok(springs>0)
});
