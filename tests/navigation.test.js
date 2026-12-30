'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),V=require('../voyages'),N=require('../navigation');
global.window={};require('../dive.js');require('./checkpoints.js');
const stage=n=>TideReview.make(n,P);
function water(g,zone='D'){
 const d=window.createDive({zone,xp:g.xp,elite:g.elite,rescued:g.rescued,hasLamp:g.lamp,chest:g.chest});
 Object.assign(d.state,{zone,cargo:[]});
 return d
}
function reach(g,d,k,dt=1/60){
 const s=d.state;
 let n=0,p;
 for(;n<12/dt;n++){
  p=N.points(g,s).find(p=>p.key===k);assert.ok(p);
  const move=N.steering(s,p);
  if(!move)break;
  assert.ok(Math.hypot(move.dx,move.dy)<=1.000001);
  d.update(dt,move)
 }
 assert.ok(n<12/dt,'无需传送即可游到 '+k);
 assert.equal(N.heading(s,p),'◆');
 const oxygen=s.oxygen;d.update(.33,{stop:true});assert.ok(s.oxygen<oxygen);
 return p
}
test('潜点图随玩家位置改变八个方位，图示深度和地图点选使用同一坐标',()=>{
 const s={x:240,worldY:480},parts=['→','↘','↓','↙','←','↖','↑','↗'];
 parts.forEach((h,i)=>assert.equal(N.heading(s,{x:s.x+80*Math.cos(i*Math.PI/4),y:s.worldY+80*Math.sin(i*Math.PI/4)}),h));
 assert.equal(N.heading(s,{x:s.x,y:s.worldY}),'◆');
 const g=stage(4),d=water(g),list=N.points(g,d.state);
 assert.deepEqual(list.map(p=>p.depth??N.meters(p)),[10,26,20,36,35,44]);
 for(const p of list){const m=N.marker(p);assert.equal(N.closest(m.x+2,m.y-3,list),p)}
 assert.equal(N.closest(20,295,list),null)
});
test('同一潜点在低帧率与高帧率下都能停在交互范围内，路线本身不会收鱼、开箱或触发对话',()=>{
 for(const dt of [1/144,1/60,1/30,.075]){
  const g=stage(4),d=water(g),s=d.state;
  assert.equal(N.priority(g,s).key,'king');
  assert.ok(N.dist(s,reach(g,d,'king',dt))<48);assert.equal(g.king,false);
  g.king=true;assert.equal(N.priority(g,s).key,'lamp');
  reach(g,d,'lamp',dt);assert.ok(s.lampNear);assert.equal(s.found,false);
  d.cast();assert.equal(s.found,true);assert.equal(N.priority(g,s),null);
  reach(g,d,'chest',dt);assert.ok(s.chestNear);assert.equal(s.chest,false);d.cast();
  assert.ok(s.chest);assert.equal(P.total(s.bag),0);
  assert.equal(d.survey().fish.length,41);
  assert.ok(s.oxygen<97&&s.oxygen>84)
 }
});
test('救援地点按等级限制航向，目标移动与断链后更新，已回收废物和鱼不再标注',()=>{
 const early=P.newGame(),d=water(early);
 for(const p of N.points(early,d.state).filter(p=>p.rank))assert.equal(N.steering(d.state,p),null);
 const prev=d.survey().fish.length;d.cast();assert.ok(d.survey().fish.length<prev);
 const g=stage(5),a=water(g);
 assert.equal(N.priority(g,a.state).key,'giant');
 reach(g,a,'giant');assert.equal(a.state.rescue,'灯笼鮟鱇');
 for(let i=0;i<420&&!a.state.boss;i++){if(a.state.guard?.opened)a.cast();a.update(.05)}
 assert.equal(a.state.boss,1);assert.ok(!N.points(g,a.state).some(p=>p.key==='giant'));
 assert.equal(a.survey().waste.length+a.state.trash,6)
});
test('收信按挂灯次日，旧街、邮灯站、珊瑚湾分别只指向本海域未带回的委托',()=>{
 const g=stage(10),d=water(g);
 g.letter=false;g.lit=g.day;g.heart=false;
 assert.ok(!N.points(g,d.state).some(p=>p.key==='turtle'));
 g.day++;assert.equal(N.priority(g,d.state).key,'turtle');g.letter=true;
 for(const id of ['D3','B1','C1'])assert.equal(V.take(g,id,0),true);
 for(const id of ['D3','B1','C1']){
  V.tag(g,id);const ocean=water(g,V.region(id)),s=ocean.state;
  assert.equal(N.priority(g,s).key,id);
  assert.ok(N.dist(s,reach(g,ocean,id))<48);
  s.cargo.push(id);assert.ok(!N.points(g,s).some(p=>p.job))
 }
});


test('按鱼种追踪真实游动的鱼，声波炮逐尾瞄准，捕鱼后取消追踪且只扣对应鱼群',()=>{
 for(const zone of ['D','B','C'])for(const fps of [15,60]){
  const g=stage(4),d=water(g,zone),s=d.state;
  for(const id of [3,2,1,0]){
   const count=N.school(s,id,d.survey()).n;
   assert.equal(d.mark(id),true);const target=s.mark.ref;
   const startXP=s.xp;let n=0;
   for(;n<15*fps&&!s.markReady;n++){
    const p=N.tracking(s,P);
    assert.equal(p.x,target.x);assert.equal(p.y,target.y);assert.equal(p.name,P.fish[id]);
    assert.equal(d.cast(),false);
    d.update(1/fps,N.steering(s,p)||{})
   }
   assert.ok(s.markReady);assert.ok(n<15*fps);
   if(s.cooldown)d.update(.3);
   assert.ok(d.cast());assert.ok(target.caught);assert.equal(s.mark,null);
   assert.equal(s.bag[id],1);assert.equal(N.school(s,id,d.survey()).n,count-1);
   assert.ok(s.xp>startXP);d.update(.31,{stop:true})
  }
  assert.equal(P.total(s.bag),4);assert.equal(s.xp,g.xp+21)
 }
});
test('潜点图按经验标明不可捞的鱼，鱼叉优先选定目标，换向可取消标记',()=>{
 for(const xp of [0,9,10,29,30]){
  const g=P.newGame();g.xp=xp;
  const d=water(g),s=d.state;
  for(let i=0;i<4;i++){
   const locked=Math.max(0,[0,0,10,30][i]-xp);
   const item=N.school(s,i,d.survey());assert.equal(item.short,locked);
   assert.equal(d.mark(i),item.available);d.unmark();assert.equal(N.tracking(s,P),null)
  }
  for(const key of [4,-2,1.1,'0',{},null])assert.equal(d.mark(key),false)
 }
});
test('只追废物能清空旧街、邮灯站和珊瑚湾，期间不收鱼，清空后没有虚假目标',()=>{
 for(const [zone,total] of [['D',6],['B',3],['C',8]]){
  const g=stage(4),d=water(g,zone),s=d.state;
  for(let n=0;n<total&&d.mark(-1);n++){
   for(let i=0;i<14*30&&s.mark;i++)d.update(1/30,N.steering(s,N.tracking(s,P))||{});
   assert.equal(s.mark,null);assert.equal(s.trash+d.survey().waste.length,total)
  }
  assert.equal(s.trash,total);assert.equal(P.total(s.bag),0);assert.equal(d.mark(-1),false);
  assert.equal(s.waste.length,zone==='D'?total:0)
 }
});
test('点鱼只追所点的一尾，触屏的命中范围略宽，空点、越界和未解锁鱼种不锁定',()=>{
 const g=stage(4);g.xp=10;
 const d=water(g),s=d.state,fish=d.survey().fish;
 for(let i=0;i<fish.length;i++){fish[i].x=28;fish[i].y=88}
 const f=fish.find(f=>f.id===1),near=fish.find(h=>h.id===1&&h!==f);
 near.x=310;near.y=151;f.x=463;f.y=208;
 assert.equal(d.markAt(f.x+21,f.y),false);assert.equal(d.markAt(f.x+21,f.y,true),true);
 assert.equal(s.mark.ref,f);assert.equal(s.mark.id,1);assert.equal(P.total(s.bag),0);
 d.unmark();assert.equal(s.mark,null);
 const gold=fish.find(h=>h.id===3);gold.x=493;gold.y=164;
 for(const [x,y] of [[493,164],[0,11],[-1,184],[999,120],[100,389],[NaN,10],[124,'2'],[286,65]])assert.equal(d.markAt(x,y,true),false);
 assert.equal(d.mark(1,{...f}),false);assert.equal(d.mark(-1,f),false)
});
test('点击水下废物和直接设置游动目标都能进入 29 像素回收半径，不会停在外侧',()=>{
 for(const hz of [15,30,60,120]){
  for(const tap of [false,true]){
   const d=water(stage(4)),s=d.state,p=d.survey().waste[0];
   if(tap){assert.ok(d.markAt(p.x,p.y));assert.equal(s.mark.ref,p)}
   else d.update(1/hz,{target:{x:p.x,y:p.y}});
   for(let i=0;i<3*hz&&!s.trash;i++)d.update(1/hz,tap?N.steering(s,N.tracking(s,P))||{}:{});
   assert.equal(s.trash,1);assert.equal(P.total(s.bag),0);assert.equal(s.mark,null);assert.ok(p.done);
   assert.equal(d.mark(-1,p),false)
  }
 }
});
test('点桥桩能指定 4 米或 10 米的清理点，非旧街、已清理或尚未污染时没有隐形按钮',()=>{
 const E=require('../coast'),Pier=require('../pier');
 const g=stage(3);g.lampsAt=g.day-1;
 for(const order of [[0,1],[1,0]]){
  const d=window.createDive({zone:'D',coast:E.survey(g,'D'),xp:40}),s=d.state;
  for(const id of order){
   const [x,y]=id?[196,78]:[423,39];
   s.camera=0;assert.ok(d.markAt(x,y,true));assert.equal(s.mark.ref.point,id);
   assert.equal(Pier.hanging({...s,zone:'B'},x,y),-1);
   assert.equal(Pier.hanging({...s,coast:{...s.coast,pressure:false}},x,y),-1);
   for(let i=0;i<200&&s.mark;i++)d.update(1/30,N.steering(s,N.tracking(s,P))||{});
   assert.ok(s.coast.fixed.includes(id));assert.equal(Pier.hanging(s,x,y),-1)
  }
  assert.equal(s.trash,2)
 }
});
test('第一尾鱼上下浮动时从网边触摸也能锁定，贴近塑料瓶仍能按意图分别选取',()=>{
 for(let j=0;j<=50;j++){
  const d=window.createDive({zone:'D',xp:0,firstNet:true}),s=d.state;
  d.update(j*.09,{});
  const f=d.survey().fish.find(f=>f.first);
  assert.ok(d.markAt(340,144,true));assert.equal(s.mark.ref,f);
  d.unmark();const p=d.survey().waste[0];assert.equal(p.point,0);
  assert.ok(d.markAt(p.x,p.y,true));assert.equal(s.mark.ref,p);
  assert.equal(P.total(s.bag),0);assert.equal(s.trash,0);
  d.unmark();assert.equal(s.mark,null)
 }
});

test('手记只带人去已经遇见的水下朋友，地图和实际游动共用深度和坐标',()=>{
 const E=require('../neighbors'),g=stage(4);
 for(const k of ['1C','4A','4B','4C','5A','bad'])assert.equal(N.meeting(g,k),null);
 for(const [key,field,m] of [['4A','king',10],['4B','letter',15],['4C','elite',35]]){
  g[field]=true;const old=structuredClone(g),view=N.meeting(g,key);
  assert.equal(view.kind,'story');assert.equal(view.meters,m);
  const p=reach(g,water(g),view.key);
  assert.ok(p.name.endsWith(' · 新故事'));assert.equal(N.meters(p),m);
  assert.equal(view.title,E.notes[key][3]);assert.deepEqual(g,old);
  assert.ok(E.award(g,key,1,'sea'));
  const revisit=N.meeting(g,key);
  assert.equal(revisit.kind,key==='4C'?'pose':'chat');assert.equal(revisit.key,view.key);
  const other=reach(g,water(g),view.key);assert.equal(other.x,p.x);assert.equal(other.y,p.y);
  assert.equal(other.name,view.who+' · '+(key==='4C'?'合影':'闲聊'))
 }
});
test('潮汐之心初试不让手记改道，通关后即便错过剧情仍能去找朋友',()=>{
 const g=stage(7);g.elite=true;
 for(const key of ['4A','4B','4C'])assert.equal(N.meeting(g,key),null);
 const next=stage(10);next.elite=true;
 assert.equal(N.meeting(next,'4C').kind,'pose');
 for(const key of ['4A','4B'])assert.equal(N.meeting(next,key).kind,'chat');
 assert.deepEqual(N.visits(next,{zone:'C'}),[]);
 assert.equal(N.meeting(next,'1C'),null)
});
