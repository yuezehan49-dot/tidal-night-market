'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const S=require('../shoals'),G=require('../gearRoute'),P=require('../model'),E=require('../coast'),N=require('../navigation'),L=require('../landing'),H=require('./revivalFixture');
global.window={};require('../dive');require('../story');
function follow(d,ref,fps){
 const s=d.state;
 a.ok(d.mark(ref.id,ref));a.equal(s.mark.ref,ref);
 for(let n=0;n<15*fps&&!s.markReady;n++)d.update(1/fps,N.steering(s,N.tracking(s,P))||{});
 a.ok(s.markReady);a.equal(s.mark.ref,ref);
 a.ok(!s.cooldown);a.ok(d.cast());a.ok(ref.caught);a.equal(s.mark,null);
 for(let n=0;n<fps&&s.cooldown>0;n++)d.update(1/fps,{stop:true})
}
test('岸上和 F 所写鱼种在同样快的路线中优先，已捕、未解锁或多占格时才改选',()=>{
 const s={x:0,worldY:0,capacity:2,xp:22,bag:[0,0,0,0]};
 const list=[{id:0,x:2,y:1},{id:1,x:9,y:8},{id:2,x:15,y:12},{id:3,x:0,y:0}];
 a.equal(G.plan(s,list,3).ref.id,0);
 a.equal(G.plan(s,list,3,'',1).ref.id,1);
 list[1].caught=true;a.equal(G.plan(s,list,3,'',1).ref.id,0);
 a.equal(G.plan(s,list,3,'',3).ref.id,0);
 s.xp=24;a.equal(G.plan(s,list,3,'',0).ref.id,2);
 s.xp=8;a.equal(G.plan(s,list,2,'',2).ref.id,0);
 a.ok(!G.plan(s,list,4));
});
test('真实游动、手动捕捞和升级接金灯鱼，15、30、60 帧各 16 趟。看图与返港试算不写岸上库存',()=>{
 const rand=Math.random;
 try{
  for(const fps of [15,30,60])for(let i=0;i<16;i++){
   let seed=2559+i;Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
   const g=H.get('#play=C02'),next=E.forecast(g,'D');
   const from=G.plan({xp:g.xp,capacity:P.capacity(g),bag:[0,0,0,0],x:286,worldY:144},S.stock('D',next.water),3);
   a.equal(from.needed,2);a.ok(next.later);P.sleep(g);const old=structuredClone(g);
   const d=window.createDive({zone:'D',xp:g.xp,capacity:P.capacity(g),coast:E.survey(g,'D')});
   const s=d.state;s.cargo=[];s.zone='D';s.gearGoal={id:3,key:''};
   let q=G.plan(s,d.survey().fish,3,'',from.ref.id);
   a.equal(q.ref.id,from.ref.id);
   for(let n=0;n<3;n++){
    a.equal(q.action,'mark');a.equal(s.mark,null);a.equal(P.total(s.bag),n);
    const before=s.xp,ref=q.ref;a.ok(n===2?ref.id===3:ref.id<3);
    follow(d,ref,fps);a.equal(s.xp,before+S.xp[ref.id]);
    q=G.plan(s,d.survey().fish,3);
    if(n===1){a.equal(q.short,0);a.equal(s.rank,3);a.equal(s.weapon,3)}
   }
   a.ok(s.xp>=40);a.equal(s.bag[3],1);a.equal(P.total(s.bag),3);
   const a1=L.prepare(g,s,true,window.TideStory),a2=L.prepare(g,s,true,window.TideStory);
   a.deepEqual(g,old);a.deepEqual(a1.next,a2.next);a.equal(a1.next.xp,s.xp);
   a.equal(P.total(a1.next.stock),P.total(g.stock)+3);a.ok(!('gearGoal' in a1.next));a.deepEqual(H.roundTrip(a1.next),a1.next)
  }
 }finally{Math.random=rand}
});
test('计划不预支救援经验，达到条件后可去救援。满篓和抛网时不占用方向',()=>{
 for(const [id,key] of [[2,'puffer'],[3,'giant']]){
  const fish=S.stock('D'),s={x:286,worldY:144,xp:S.threshold[id]-2,capacity:4,bag:[0,0,0,0]};
  const q=G.plan(s,fish,id,key);a.equal(q.action,'mark');a.equal(q.steps.length,1);a.ok(q.ready);
  a.match(G.summary(q),/按 F/);a.match(G.heading(q,s),/下一尾/);a.equal(s.xp,S.threshold[id]-2);
  s.xp+=2;const finish=G.plan(s,fish,id,key);
  a.equal(finish.action,key);a.equal(finish.ref,null);a.match(G.heading(finish,s),/前往/);
  s.hand={};a.equal(G.plan(s,fish,id,key).action,'');s.hand=null;
  s.bag=[4,0,0,0];a.equal(G.plan(s,fish,id,key).action,'')
 }
});

test('按单升级先追还缺的原料，不多占鱼篓，已备齐、救援和非订单路线沿用普通规划',()=>{
 const items=[0,0,1,1].map(left=>({left})),menu={items},s={x:0,worldY:0,xp:28,bag:[0,0,0,0],capacity:3};
 const fish=[0,1,2,3].map(id=>({id,x:1+id*40,y:2})),old=structuredClone({menu,fish,s});
 const q=G.plan(s,fish,3,'',-1,menu);
 a.equal(q.kept,1);a.equal(q.ref,fish[2]);a.equal(q.steps.length,1);a.equal(q.order,true);
 a.match(G.summary(q),/可补 1 尾订单鱼/);
 a.deepEqual({menu,fish,s},old);
 a.equal(G.plan(s,fish,3,'',0,menu).ref.id,0);
 a.equal(G.plan(s,fish,3).ref.id,0);
 a.equal(G.plan(s,fish,3,'giant',-1,menu).order,false);
 items[2].left=0;a.equal(G.plan(s,fish,3,'',-1,menu).ref.id,0);
 items[0].left=1;s.xp=24;
 a.equal(G.plan(s,fish,3,'',-1,menu).ref.id,2);
 items[3].left=0;a.equal(G.plan(s,fish,3,'',-1,menu).order,false);
 items[3].left=1;s.bag[0]=3;a.equal(G.plan(s,fish,3,'',-1,menu).action,'')
});
test('从 28 XP 预排两桌到手捕月光鱿与金灯鱼，切换路线只读，回港三份鱼按单保留',()=>{
 const C=require('../counter'),R=require('../rush'),rand=Math.random;
 try{
  for(const fps of [15,30,60])for(let i=0;i<8;i++){
   let seed=2990+i;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const g=H.get('#play=T02');
   a.ok(R.reserve(g,P,[{dish:0,fish:3},{dish:0,fish:2}]));
   const prior=structuredClone(g),stock=S.stock('D',E.forecast(g,'D').water);
   const pier=C.pierPlan(g,P,true),start={x:286,worldY:144,capacity:P.capacity(g),xp:g.xp,bag:[0,0,0,0]};
   const launch=G.plan(start,stock,3,'',-1,pier);
   a.equal(pier.items[3].xp,2);a.equal(launch.ref.id,2);a.equal(launch.after,34);a.deepEqual(g,prior);
   P.sleep(g);const old=structuredClone(g);
   const d=window.createDive({zone:'D',xp:g.xp,capacity:P.capacity(g),coast:E.survey(g,'D')});
   const s=d.state;s.cargo=[];s.zone='D';s.gearGoal={id:3,key:'',order:true};
   const bill=()=>C.supplies(g,P,s,d.survey().fish);
   const path=()=>G.plan(s,d.survey().fish,3,'',-1,bill());
   a.equal(path().ref.id,2);a.equal(bill().items[3].ref,null);
   const before=s.oxygen;a.ok(path().order);a.equal(s.mark,null);a.equal(s.oxygen,before);
   follow(d,path().ref,fps);a.equal(s.xp,34);a.equal(s.rank,3);
   a.equal(bill().ready,2);a.equal(bill().next.id,3);a.equal(path().short,0);
   a.equal(s.mark,null);a.equal(s.bag[3],0);a.equal(path().ref,bill().items[3].ref);
   follow(d,bill().items[3].ref,fps);a.equal(s.xp,44);a.equal(bill().left,0);
   a.equal(bill().next,null);a.equal(path().order,false);a.deepEqual(g,old);
   const next=L.prepare(g,s,true,window.TideStory).next,order=C.onLanding(next,P);
   a.equal(order.kept,3);a.equal(order.free,5);a.equal(order.ready.length,1);
   a.deepEqual(next.rush.queue,g.rush.queue);a.ok(R.schedule(next,P).ready);
   a.deepEqual(H.roundTrip(next),next);a.ok(!('gearGoal' in next))
  }
 }finally{Math.random=rand}
});
