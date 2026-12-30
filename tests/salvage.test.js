'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),N=require('../navigation'),E=require('../coast'),S=require('../salvage');
const L=require('../landing'),Lens=require('../lens');
global.window={};require('../dive');require('../story');require('./checkpoints');
const start=(i=10)=>P.readProgress(TideReview.make(i,P));
const make=(g,z,options={})=>window.createDive({zone:z,coast:E.survey(g,z),waste:g.waste,xp:g.xp,ultimate:g.heart,
  chest:true,hasLamp:true,elite:true,rescued:true,clean:g.clean,...options});
function go(d,plan,dt=1/60){
 const s=d.state,p=S.next(plan);if(!p)return false;
 assert(d.mark(-1,p));
 const marker=S.status(plan,s);assert(marker.moving);assert.equal(marker.p,p);
 for(let n=0;n<950&&s.mark;n++)d.update(dt,N.steering(s,N.tracking(s,P))||{});
 assert(p.done);assert.equal(s.mark,null);assert.notEqual(S.next(plan),p);
 return true
}
test('三片水域的路线区分固定物和漂来物，任意起点只排一次，顺序与选择不改水域',()=>{
 const g=start(),before=structuredClone(g);
 for(const [z,n,drift] of [['D',6,3],['B',3,0],['C',8,0]]){
  const d=make(g,z),s=d.state,goods=d.survey(),copy=structuredClone(goods.waste);
  for(const filter of S.filters){
   const plan=S.plan(s,goods,filter);
   assert.deepEqual(plan.counts,{all:n+drift,fixed:n,drift});
   assert.equal(plan.order.length,plan.counts[filter]);
   for(const ref of plan.order){
    const alt=S.plan(s,goods,filter,ref);
    assert.equal(alt.order[0],ref);
    assert.equal(new Set(alt.order).size,plan.order.length);
    assert.deepEqual(alt.marks,plan.marks);assert.equal(S.next(alt),ref);
    assert(alt.travel>0);assert(!alt.short);
    if(filter!=='all')assert.equal(S.type(ref),filter)
   }
  }
  assert.deepEqual(goods.waste,copy);assert.equal(s.trash,0);assert.equal(s.oxygen,100)
 }
 assert.deepEqual(g,before)
});
test('低帧率、常规和高帧率从各处出发，抵达才回收，路线终点复查为空，旧街不重复',()=>{
 for(const dt of [1/120,1/60,.075]){
  for(const [zone,n] of [['D',9],['B',3],['C',8]]){
   const indices=Array.from({length:n},(_,i)=>i);
   for(const first of indices){
    const g=start(),d=make(g,zone),s=d.state,goods=d.survey(),plan=S.plan(s,goods,'all',goods.waste[first]);
    let last=0;
    while(go(d,plan,dt)){
     assert(s.trash>last);last=s.trash;
     if(S.next(plan))assert(!S.status(plan,s).moving)
    }
    assert(!S.status(plan,s));assert.equal(last,n);
    assert.equal(d.survey().waste.length,0);
    const settled=L.prepare(g,s,true,window.TideStory);
    assert.equal(settled.repaired,E.tags[zone]);assert.equal(settled.next.clean,g.clean+n);
    assert.equal(settled.scenes.includes('4.1-净海'),zone==='D');
    assert.equal(E.survey(settled.next,zone).more,0)
   }
  }
 }
});
test('连续换日后的编号错开，自己和每个点都能单独点中',()=>{
 const g=start();
 for(let day=10;day<200;day++){
  g.day=day;const d=make(g,'D'),goods=d.survey();
  for(const ref of goods.waste){
   const s={...d.state,x:ref.x,worldY:ref.y},plan=S.plan(s,goods);
   const me=N.marker(ref);
   assert.equal(S.at(plan,me.x,me.y),null);
   for(const m of plan.marks){
    assert(m.x>=32&&m.x<=292&&m.y>=10&&m.y<=290);
    assert.equal(S.at(plan,m.x,m.y),m.ref);
    assert.equal(S.at(plan,m.x+3,m.y-5),m.ref)
   }
   assert.equal(S.at(plan,0,0),null)
  }
 }
});
test('低氧提示不剥夺操作，估计用同一气瓶和舒缓设置，一次回收多件后只指向仍在水中的点',()=>{
 for(const level of [0,1])for(const relaxed of [false,true]){
  const g=start(),d=make(g,'D',{level,relaxed}),s=d.state,goods=d.survey();
  const plan=S.plan(s,goods);
  assert.equal(plan.air,90+22*level+30*relaxed);
  assert(S.plan({...s,oxygen:2},goods).short);
  d.cast();assert(s.trash>=2);
  assert(!S.next(plan)?.done);assert.equal(S.status(plan,s).left,goods.waste.length-s.trash);
  assert.match(S.status(plan,s).name,/米/);
  assert.deepEqual(S.plan(s,d.survey()).counts.all,goods.waste.length-s.trash)
 }
});
test('外海物件和旧街的漂来物不代替桥桩固定点，入镜水色与实际一致',()=>{
 const g=start(),notices=[];
 const sea=make(g,'C',{onMessage:v=>notices.push(v)}),plan=S.plan(sea.state,sea.survey());
 for(let i=0;i<3;i++)go(sea,plan);
 const ret=L.prepare(g,sea.state,true,window.TideStory);
 assert(ret.next.clean>=5);assert(!ret.scenes.includes('4.1-净海'));
 assert(!notices.some(v=>v.includes('海水变清')||v.includes('桥桩')));
 const d=make(ret.next,'D',{onMessage:v=>notices.push(v)});
 const drift=S.plan(d.state,d.survey(),'drift');
 while(go(d,drift)){}
 assert(!L.prepare(ret.next,d.state,true,window.TideStory).scenes.includes('4.1-净海'));
 const fixed=S.plan(d.state,d.survey(),'fixed');
 while(go(d,fixed)){}
 assert(L.prepare(ret.next,d.state,true,window.TideStory).scenes.includes('4.1-净海'));
 assert.equal(notices.filter(v=>v.includes('旧街桥桩')).length,1);
 const early=start(3);early.lampsAt=early.day;P.sleep(early);
 const port=make(early,'D'),s=port.state;
 const picture=()=>Lens.scene(early,s,port.survey(),0).clarity;
 assert.equal(picture(),2);assert.equal(E.clarity(s,false),2);
 const clear=S.plan(s,port.survey());
 while(s.coast.fixed.length<5)go(port,clear);
 assert.equal(picture(),1);assert.equal(E.clarity(s,false),1);
 assert.equal(E.clarity(make(g,'D').state,true),1)
});
