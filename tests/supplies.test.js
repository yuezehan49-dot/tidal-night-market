'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),N=require('../navigation'),V=require('../voyages'),R=require('../regulars'),C=require('../counter');
global.window={};require('../dive');require('./checkpoints');
function start(jobs=false,crew=false){
 const g=TideReview.make(16,P);
 if(jobs){
  assert(V.take(g,'A1',0));assert(P.serve(g,0,1,3,'light','light'));assert(V.mark(g,'A1','kitchen',0));assert(V.deliver(g,'A1'))
 }
 for(const [id,dish,fish] of [[0,0,0],[1,0,1],[2,2,2],[3,3,3],[4,5,0]])assert(R.serve(g,P,id,dish,fish,3,R.patrons[id].fav));
 P.sleep(g);
 if(jobs){assert(V.letter(g,'A1'));assert(V.take(g,'A2',0));assert(V.take(g,'D1',1))}
 if(crew)assert(P.build(g,'crew'));
 return P.readProgress(g)
}
function water(g,zone='D',capacity=P.capacity(g)){
 const d=window.createDive({zone,capacity,elite:true,rescued:true,hasLamp:true,chest:true,xp:g.xp,ultimate:true});
 Object.assign(d.state,{zone,cargo:[]});return d
}
const plan=(g,d)=>C.supplies(g,P,d.state,d.survey().fish);
function pursue(d,q,dt){
 assert(d.mark(q.id,q.ref));const s=d.state;
 for(let n=0;n<12/dt&&(!s.markReady||s.cooldown);n++)d.update(dt,N.steering(s,N.tracking(s,P))||{stop:true});
 assert(s.markReady);assert(!s.cooldown);assert(!q.ref.caught)
}
test('按单备菜先扣家中和随船，阿涛不占鱼篓，返港结算不重复',()=>{
 for(const jobs of [true,false])for(const crew of [true,false]){
  const g=start(jobs,crew),d=water(g),s=d.state;
  const before=structuredClone(g),bill=plan(g,d);
  assert.equal(bill.need,jobs?8:5);assert.equal(bill.ready,(jobs?0:1)+(crew?(jobs?3:2):0));
  assert.equal(bill.due,bill.left);assert.equal(bill.room,P.capacity(g));assert.equal(bill.possible,bill.left);
  assert.equal(bill.incoming,crew?3:0);assert.deepEqual(g,before);
  assert.deepEqual(bill.items.map(i=>i.need),jobs?[3,3,1,1]:[2,1,1,1]);
  assert.deepEqual(C.demand(g),bill.items.map(i=>i.need));
  assert.equal(P.evening(g),crew);assert.equal(plan(g,d).incoming,0);
  assert.equal(plan(g,d).ready,bill.ready);assert.equal(P.evening(g),false);
  assert.equal(P.total(s.bag),0);assert.deepEqual(P.readProgress(g),g)
 }
});
test('缺货优先于距离，已备齐、未解锁、海里没有和无空位时不指定无效鱼',()=>{
 const g=start(true),s=water(g).state;
 g.regulars[2].order.day=g.day+1;
 const sample=[{id:2,x:s.x,y:s.worldY},{id:3,x:s.x,y:770},{id:0,x:s.x,y:150,caught:true}];
 let q=C.supplies(g,P,s,sample);assert.equal(q.next.id,3);assert.equal(q.due,7);assert.equal(q.possible,2);
 s.xp=10;q=C.supplies(g,P,s,sample);assert.equal(q.next.id,2);assert.equal(q.items[3].short,20);
 s.bag[2]=1;q=C.supplies(g,P,s,sample);assert(!q.next);assert.equal(q.possible,0);
 s.xp=50;s.bag[2]=s.capacity;assert(!C.supplies(g,P,s,sample).next);
 assert.equal(C.supplies(g,P,s,[]).next,null)
});
test('五份预约加两件委托，从三片海域逐尾追满八尾，选定不自动捕获',()=>{
 for(const zone of ['D','B','C'])for(const dt of [1/144,1/60,1/30,.075]){
  const g=start(true),d=water(g,zone),s=d.state;
  d.switchWeapon();assert.equal(d.switchWeapon(),2);
  const before=structuredClone(g);
  for(let i=0;i<8;i++){
   const q=plan(g,d);
   assert.equal(q.ready,i);assert(q.next);assert.equal(q.possible,8-i);
   pursue(d,q.next,dt);assert.equal(P.total(s.bag),i);
   assert(d.cast());assert(q.next.ref.caught);assert(!s.mark)
  }
  const full=plan(g,d);assert(!full.next);assert.equal(full.left,0);
  assert.deepEqual(g,before);assert.deepEqual(s.bag,[3,3,1,1]);
  P.settle(g,s);P.evening(g);assert.deepEqual(g.stock,[3,3,1,1]);
  assert(V.deliver(g,'D1'));assert(V.deliver(g,'A2'));
  for(const q of R.list(g))assert(R.serve(g,P,q.id,q.dish,q.fish,3,q.client.fav,q.day));
  assert.equal(P.total(g.stock),0);assert.deepEqual(P.readProgress(g),g)
 }
});
test('潮汐之心一网收多种鱼，满篓只算真正拿到且仍需要的份额',()=>{
 const g=start(true),d=water(g,'D',3);
 const first=plan(g,d);assert.equal(first.possible,3);assert(first.next);
 pursue(d,first.next,1/30);assert(d.cast());assert.deepEqual(P.total(d.state.bag),3);
 const q=plan(g,d);assert.equal(q.room,0);assert(!q.next);assert.equal(q.possible,0);
 assert.equal(q.ready,P.total(d.state.bag.map((n,i)=>Math.min(n,C.demand(g)[i]))));
 assert.equal(q.ready+q.left,8);assert.equal(P.total(g.stock),0)
});

test('岸上备菜单合并同鱼多桌，不以单独都能做误判全部已备齐，允许临场选择先做哪一桌',()=>{
 const menu=require('../portMenu'),g=start(false),q=R.list(g).filter(o=>o.fish===0);
 g.stock=[1,1,1,1];g.ledger=null;
 const old=structuredClone(g),a=C.pierPlan(g,P);
 assert.equal(a.need,5);assert.equal(a.guestsLeft,1);assert.equal(a.left,1);assert.equal(a.first.id,0);
 assert.equal(q.length,2);assert.equal(a.items[0].due,2);
 const cards=menu.headings(g).flatMap(section=>section.items);
 assert.equal(cards.find(it=>it.key==='G').note,'5 桌等候 · 缺 1 尾');
 assert.deepEqual(g,old);
 for(const choose of q){
  const copy=structuredClone(g),other=q.find(o=>o!==choose);
  assert(R.get(copy,choose.id).stocked);assert(R.get(copy,other.id).stocked);
  assert(R.serve(copy,P,choose.id,choose.dish,choose.fish,1,choose.client.fav,choose.day));
  assert.equal(copy.stock[0],0);assert.equal(R.get(copy,other.id).stocked,false);assert.equal(C.pierPlan(copy,P).guestsLeft,1)
 }
});
test('白天在途、手动派船、自动出海、睡前卸货、当天已收到。岸上预算与实际下水后可用鱼逐项相符',()=>{
 for(const jobs of [false,true])for(const period of ['day','dusk','night'])for(const schedule of ['none','away','rest','auto','received','daily']){
  const g=start(jobs,schedule!=='none'),overnight=period!=='day';
  g.regulars[2].order.day=g.day+1;
  if(schedule==='rest')g.crewAway=false;
  if(schedule==='auto'||schedule==='daily')assert(P.crewSchedule(g,true));
  if(schedule==='received'||schedule==='daily')assert(P.evening(g));
  g.period=period;
  const before=structuredClone(g),q=C.pierPlan(g,P,overnight);
  assert.deepEqual(g,before);assert.equal(q.need,jobs?8:5);assert.equal(q.soon,1);assert.equal(q.due,4);
  assert.equal(q.jobs,jobs?3:0);assert.equal(q.day,g.day+Number(overnight));
  const count=g.crewCount,storage=g.stock.slice();
  if(overnight)P.sleep(g);
  assert.equal(g.crewCount-count,q.before);
  const here=plan(g,water(g));
  assert.equal(q.arrival,here.incoming);assert.equal(q.left,here.left);assert.equal(q.now,here.due);
  for(const row of q.items){
   const next=here.items[row.id];assert.equal(next.crew,row.arrival);assert.equal(next.home,row.home+row.before);
   assert.equal(next.left,row.left);assert.equal(next.due,row.immediate)
  }
  P.evening(g);assert.equal(g.crewCount-count,q.before+q.arrival);
  assert.deepEqual(g.stock,q.items.map((it,i)=>it.arrival+it.before+storage[i]));
  assert.equal(P.evening(g),false)
 }
});
test('待收两船分开核算，先交的三尾够用时不要求多补。试用水域没有自动换日时也不提前收鱼',()=>{
 const g=start(false,true);P.crewSchedule(g,true);g.stock=[1,1,1,1];g.period='night';g.ledger=null;
 const p=C.pierPlan(g,P,true);assert.equal(p.before,3);assert.equal(p.arrival,3);assert.equal(p.left,0);assert.equal(p.first,null);
 const test=C.pierPlan(g,P,false);assert.equal(test.before,0);assert.equal(test.arrival,0);assert.equal(test.left,1);
 assert.equal(test.first.id,0);
 g.stock[2]=0;const miss=C.pierPlan(g,P,true);assert.equal(miss.first.id,2);assert.equal(miss.left,1)
});

test('熟客簿按需显示阿涛哪一趟卸货，未实际送到的银鱼不能做饭',()=>{
 const g=start(false,true);g.stock=[0,0,1,1];g.crewCatch=1;
 const before=structuredClone(g),today=C.pierPlan(g,P,false);
 assert.deepEqual(C.dispatchNote(today,0),{label:'黄昏送 2 尾',covered:true,short:0});
 assert.deepEqual(C.dispatchNote(today,1),{label:'黄昏送 1 尾',covered:true,short:0});
 assert.equal(C.dispatchNote(today,3),null);
 assert.deepEqual(g,before);
 for(const o of R.list(g).filter(q=>q.fish===0))assert.equal(o.stocked,false);
 assert.equal(P.evening(g),true);
 assert.equal(C.dispatchNote(C.pierPlan(g,P,true),0),null);
 assert.deepEqual(g.stock,[2,1,1,1])
});
test('睡前有鱼先用当晚这趟，仍有缺口才连下趟一起提示，手动停船不预支',()=>{
 const g=start(false,true);g.stock=[0,1,1,1];g.crewCatch=2;g.period='night';
 const look=()=>C.dispatchNote(C.pierPlan(g,P,true),0);
 assert.deepEqual(look(),{label:'睡前送 1 尾',covered:false,short:1});
 P.crewSchedule(g,true);g.crewOrder=1;
 assert.deepEqual(look(),{label:'睡前送 1、明晚送 2 尾',covered:true,short:0});
 g.stock[0]=1;assert.deepEqual(look(),{label:'睡前送 1 尾',covered:true,short:0});
 g.crewAway=false;assert.deepEqual(look(),{label:'明晚送 2 尾',covered:true,short:0});
 P.crewSchedule(g,false);assert.equal(look(),null)
});
