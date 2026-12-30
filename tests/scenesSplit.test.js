'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const SP=require('../scenesSplit');

test('六个原地点严格拆分到家/码头/夜市三大陆地场景，各屏互不挤占',()=>{
 assert.equal(SP.zoneOf('house'),'home');
 assert.equal(SP.zoneOf('dive'),'dock');
 assert.equal(SP.zoneOf('ship'),'dock');
 assert.equal(SP.zoneOf('guest'),'market');
 assert.equal(SP.zoneOf('shop'),'market');
 assert.equal(SP.zoneOf('chef'),'market');
 const dockKeys=Object.keys(SP.spotsIn('dock'));
 const marketKeys=Object.keys(SP.spotsIn('market'));
 assert.deepEqual(dockKeys,['dive','ship']);
 assert.deepEqual(marketKeys,['guest','shop','chef']);
 for(const k of dockKeys)assert.equal(marketKeys.includes(k),false);
});

test('码头与夜市人物列表按场景过滤且重排横坐标不重叠',()=>{
 const sample=[
  {id:'crew',x:580,y:222},{id:'walker',x:120,y:222},
  {id:'chef',x:449,y:222},{id:'sailor',x:130,y:222},{id:'father',x:180,y:222},{id:'cat',x:368,y:222}
 ];
 const dockActors=SP.actorsIn('dock',sample);
 const marketActors=SP.actorsIn('market',sample);
 assert.deepEqual(dockActors.map(a=>a.id),['crew','walker']);
 assert.deepEqual(marketActors.map(a=>a.id),['chef','sailor','father','cat']);
 for(const list of [dockActors,marketActors]){
  const xs=list.map(a=>a.x).sort((a,b)=>a-b);
  for(let i=1;i<xs.length;i++)assert.ok(xs[i]-xs[i-1]>=40,'actors spaced apart');
 }
});

test('四场景切屏栏正确标注当前场景与主线目标所在场景',()=>{
 const t1=SP.tabs('market','dive');
 assert.deepEqual(t1.map(x=>x.id),['home','dock','market','sea']);
 assert.equal(t1.find(x=>x.id==='market').active,true);
 assert.equal(t1.find(x=>x.id==='dock').hasGoal,true);
 assert.equal(t1.find(x=>x.id==='sea').hasGoal,true);
 const t2=SP.tabs('dock','chef');
 assert.equal(t2.find(x=>x.id==='market').hasGoal,true);
 assert.equal(t2.find(x=>x.id==='dock').hasGoal,false);
});

const P=require('../model'),entry=require('./entry'),W=require('../wharf');
test('90 个试玩起点分屏后，角色热区、交谈停步和菜牌仍落在同一人物上',()=>{
 for(const card of entry.list(P)){
  const g=entry.at(card.hash,P).record;
  const actors=W.cast(g,1.8),original=structuredClone(actors);
  const list=['dock','market'].map(zone=>SP.actorsIn(zone,actors));
  assert.deepEqual(list.flat().map(a=>a.id).sort(),actors.map(a=>a.id).sort());
  for(const scene of list)for(const a of scene){
   const x=W.landing(a);
   assert.ok(x>=25&&x<=610);
   assert.ok(scene.every(o=>Math.abs(x-o.x)>=28),card.code+' '+a.id+' 与人重叠');
   assert.ok(W.nearby(scene,x).includes(a),card.code+' '+a.id+' 太远');
   for(const touch of [true,false]){
    assert.equal(W.pick(scene,a.x,a.y-14,touch)?.id,a.id);
    const badge=W.ticket(a);
    if(badge)assert.equal(W.pick(scene,badge.x,badge.y,touch)?.id,a.id);
    if(a.scene){const p=W.bubble(a);assert.equal(W.pick(scene,p.x,p.y,touch)?.id,a.id)}
   }
  }
  assert.deepEqual(actors,original);
  for(const zone of ['home','sea'])assert.deepEqual(SP.actorsIn(zone,actors),[]);
 }
});
test('抵达梯口时保留任务优先，交鱼、挂灯、对战与赴宴不会误过夜',()=>{
 const g=P.newGame();assert.deepEqual(SP.primary(g,'','dive'),{id:'dive',label:'去栈桥'});
 g.visits=1;g.stock[0]=2;g.period='dusk';
 assert.deepEqual(SP.primary(g,'dive',P.objective(g)[0]),{id:'chef',label:'去卖鱼'});
 g.sold=1;assert.equal(SP.primary(g,'dive','chef').label,'再交一次鱼');
 g.lamp=true;assert.equal(SP.primary(g,'dive','shop').label,'去挂鱼灯');
 g.traced=true;assert.equal(SP.primary(g,'dive','ship').label,'迎战锈潮号');
 g.heart=true;assert.equal(SP.primary(g,'dive','guest').label,'去长桌宴');
 assert.equal(SP.primary(g,'ship','guest').id,'ship');
 assert.equal(SP.primary(g,'dive','dive').id,'dive');
 g.route='B';assert.equal(SP.primary(g,'dive','shop').id,'dive')
})

test('转场开始到落地只接受一次操作，下一幕已开始时前一幕不能提前撤幕',()=>{
 const timers=[],log=[],x=SP.crossing((fn,time)=>timers.push({time,fn}));
 const start=label=>x.run(()=>log.push(label),()=>log.push(label+'结束'));
 assert.ok(start('码头'));assert.equal(x.pending,true);assert.equal(start('海底'),false);
 assert.deepEqual(timers.map(v=>v.time),[175,470]);timers[0].fn();
 assert.equal(x.pending,false);assert.deepEqual(log,['码头']);
 assert.ok(start('夜市'));timers[1].fn();assert.deepEqual(log,['码头']);
 timers[2].fn();timers[3].fn();assert.deepEqual(log,['码头','夜市','夜市结束']);
});
test('读档、新旅程或退出取消旧转场，过期的回调不会改新画面和时段',()=>{
 const timers=[],log=[],x=SP.crossing(fn=>timers.push(fn));
 x.run(()=>log.push('过期下海'),()=>log.push('过期清场'));x.cancel();
 assert.equal(x.pending,false);
 x.run(()=>log.push('回家'),()=>log.push('屋里'));
 timers[0]();assert.equal(x.pending,true);timers[1]();timers[2]();timers[3]();
 assert.deepEqual(log,['回家','屋里']);assert.equal(x.pending,false)
});

test('带着收获返港与手动上岸都到栈桥，普通继续按当前任务定位',()=>{
 for(const goal of ['house','guest','shop','chef','ship','dive']){
  const place=SP.arrival(goal,true);
  assert.equal(place.zone,'dock');assert.equal(place.x,SP.spotsIn('dock').dive.x);assert.equal(place.tired,true);
  const usual=SP.arrival(goal);
  assert.equal(usual.zone,['dive','ship'].includes(goal)?'dock':'market');
  assert.equal(usual.x,SP.defaultX(usual.zone));assert.equal(usual.tired,false)
 }
});

test('跨场后面摊先就位，遮挡完全退去前不接受键盘和触控，连续换场由最后一次解锁',()=>{
 const timers=[],history=[],x=SP.crossing(f=>timers.push(f));
 assert.equal(x.covered,false);
 const go=()=>x.run(()=>history.push(x.covered),()=>history.push(x.covered));
 assert.ok(go());assert.equal(x.covered,true);timers[0]();
 assert.equal(x.pending,false);assert.equal(x.covered,true);
 assert.ok(go());timers[1]();assert.equal(x.covered,true);
 timers[2]();assert.equal(x.covered,true);timers[3]();
 assert.deepEqual(history,[true,true,false]);assert.equal(x.covered,false);
 assert.ok(go());x.cancel();assert.equal(x.covered,false);
 timers.slice(-2).forEach(f=>f());assert.deepEqual(history,[true,true,false])
});
