'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),L=require('../living'),S=require('../sailLog'),Pilot=require('../pilot');
const M=require('../passage'),Archives=require('../archives'),Bond=require('./bondFixture');
require('./checkpoints');
const read=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
const world=(stamp=false)=>read(stamp?Bond.full():TideReview.make(10,P));
const opts=(out,sounds)=>({sound:id=>sounds.push(id),onFinish:r=>out.push(r)});
function mark(g,b){return {...M.at('onWatch'),spot:{zone:'dock',x:g.x,floor:''},sail:b.record()}}
function reopen(g,boat,out=[],sounds=[]){
 const before=structuredClone(g),p=mark(g,boat),v=read({...g,passage:p});
 a.deepEqual(p,v.passage);a.ok(Archives.describe(v).includes(S.label(p.sail)));
 const count=out.length,n=sounds.length,b=S.resume(v,v.passage.sail,opts(out,sounds));
 a.equal(out.length,count);a.equal(sounds.length,n);a.deepEqual(b.state,boat.state);
 a.deepEqual(b.record(),p.sail);a.equal(b.hints,boat.hints);
 a.deepEqual(Pilot.watch(b.state),Pilot.watch(boat.state));
 v.passage=null;a.deepEqual(v,read(g));a.deepEqual(g,before);
 return b
}
function cross(g,route,slow,reload){
 const out=[],sounds=[],options=opts(out,sounds);
 let b=S.create(g,route,{slow,...options}),i=0;
 const check=()=>{if(reload)b=reopen(g,b,out,sounds)};
 check();a.equal(b.hints,slow);a.equal(b.state.stamp,route==='B'&&g.bonds.turtle.done);
 while(b.state.active&&i<2600){
  const m=Pilot.advice(b.state);
  if(m&&m.lane!==b.state.lane){
   if(i%2)b.point([140,209,278][m.lane]);else b.steer(m.lane-b.state.lane);
   check()
  }
  if(i%193===0){b.hints=!b.hints;b.special();check()}
  const n=b.state.passed;
  b.update([1/61,.035,1/49,.014,.012][i%5]);
  if(b.state.active&&n!==b.state.passed)check();
  i++
 }
 a.equal(out.length,1);a.equal(out[0].reason,'pier');a.equal(out[0].hp,4);a.equal(out[0].score,14);
 a.throws(b.record,TypeError);b.update(5);a.equal(out.length,1);
 const {payment}=L.finish(g,route,b.state.score,b.state);
 a.equal(payment,56);a.equal(L.finish(g,route,b.state.score,b.state).payment,0);
 return {out,sounds,state:b.state,g:read(g)}
}
test('两条正式航线收货、转向、开技能后读档，慢船、普通船和邮戳快船与全程连跑一致',()=>{
 for(const stamped of [false,true]){
  const g=world(stamped);
  for(const route of ['B','C'])for(const slow of [false,true]){
   const v=cross(read(g),route,slow,true);
   a.deepEqual(v,cross(read(g),route,slow,false));
   a.equal(v.g.coins,g.coins+56);a.equal(v.g.clean,g.clean+(route==='C'?14:0));
   a.equal(v.g.paper[route].count,g.paper[route].count+1);
   a.equal(L.lastChart(v.g,route).score,14)
  }
 }
});
test('同一步多次拖动只留最后的意图，开盾、剩余冷却与半途换道精确接续',()=>{
 const g=world(),b=S.create(g,'B');b.shift(0);b.point(278);b.steer(-1);
 a.deepEqual(b.record().log,[]);b.update(.527);a.ok(b.special());a.equal(b.special(),false);
 b.steer(1);b.steer(-1);b.point(140);a.deepEqual(b.record().log,[[47,0,1]]);
 b.update(.116);const x=reopen(g,b);a.ok(x.state.skill>0&&x.state.cooldown>4);
 a.ok(x.state.y>140&&x.state.y<209);x.point(278);b.point(278);
 for(const dt of [.0001,.004,1/20,.911,2.9,1.38]){x.update(dt);b.update(dt);a.deepEqual(x.state,b.state)}
 a.equal(x.state.cooldown,0);a.ok(x.special());a.equal(x.state.lane,2);
 const next=reopen(g,x);a.deepEqual(next.state,x.state)
});
test('拖网跨道已收但仍要避礁，撞坏一格船体后重开不再多扣，分段练习不动主船',()=>{
 const g=world(),b=S.create(g,'C');b.update(2.72);a.ok(b.special());
 b.update(1.16);a.equal(b.state.score,3);
 const v=Pilot.watch(b.state);a.deepEqual(v.columns[0],{number:3,cells:['water','rock','got']});
 const first=reopen(g,b);first.update(.44);const s=first.state;
 a.equal(s.score,3);a.equal(s.hp,3);a.equal(s.combo,3);a.equal(s.chain,0);a.ok(s.hit>0);
 a.deepEqual(Pilot.watch(s).columns[0].cells,['water','water','got']);
 const backup=structuredClone(s),practice=require('../channel').create({route:'C',day:g.day,practice:2});
 practice.update(999);a.deepEqual(s,backup);
 const x=reopen(g,first);x.shift(0);x.update(.95);a.equal(x.state.hp,3);a.equal(x.state.score,4);
 a.equal(x.state.chain,1)
});
test('再跑一趟保留首次结算。途中错用昨天、另一归宿或首份报酬前的航迹都会被拒绝',()=>{
 const g=world(),ship=S.create(g,'C');ship.update(2);
 const first=ship.record(),prev=structuredClone(g);
 a.equal(L.finish(g,'C',5).payment,32);
 a.throws(()=>S.read(first,g),TypeError);
 const rerun=S.create(g,'C');rerun.update(2);const v=reopen(g,rerun);
 a.equal(v.record().settled,5);a.throws(()=>S.read(v.record(),prev),TypeError);
 const c=g.coins,n=g.clean;
 while(v.state.active){const m=Pilot.advice(v.state);if(m)v.shift(m.lane);v.update(.025)}
 a.equal(L.finish(g,'C',v.state.score,v.state).payment,0);a.equal(g.coins,c);a.equal(g.clean,n);
 a.equal(g.paper.C.record,14);a.equal(g.paper.C.last,5);a.equal(g.paper.C.count,1);
 P.sleep(g);a.throws(()=>S.read(first,g),TypeError);
 const closed=world();closed.endings=['A'];a.throws(()=>S.read(first,closed),TypeError);
 a.throws(()=>S.create(closed,'A'),TypeError);a.throws(()=>S.create(closed,'C'),TypeError)
});
test('船体耗尽后没有在途存档，复原旧航迹不能重播音效或提前发救援',()=>{
 const g=world(),out=[],sounds=[],b=S.create(g,'B',opts(out,sounds));
 b.update(9.1);a.ok(b.state.hp<4&&b.state.hp>0);const p=b.record(),x=reopen(g,b,out,sounds);
 x.update(100);a.equal(out.length,1);a.equal(out[0].reason,'hull');a.equal(x.state.hp,0);
 a.throws(x.record,TypeError);
 const count=sounds.length;a.throws(()=>S.resume(g,{...p,tick:2000},opts(out,sounds)),TypeError);
 a.equal(out.length,1);a.equal(sounds.length,count);a.deepEqual(g,world())
});
test('无效操舵、连续放技能、改货量、伪造靠岸及同时下潜的存档均不采用',()=>{
 const g=world(),b=S.create(g,'B');b.update(2.1);b.shift(0);b.special();b.update(.1);
 const p=mark(g,b),data={...g,passage:p};read(data);
 for(const damage of [
  q=>q.route='A',q=>q.day++,q=>q.stamp=true,q=>q.hints=0,q=>q.slow='快',q=>q.settled=4,
  q=>q.percent=101,q=>q.score++,q=>q.hp--,q=>q.coins=10,q=>q.part=1,q=>q.part=-1,q=>q.tick=99e8,
  q=>q.tick=12.5,q=>q.log[0][0]=-1,q=>q.log[0][0]=q.tick+1,q=>q.log[0][1]=3,q=>q.log[0][2]=9,
  q=>q.log.push(q.log[0]),q=>q.log.push([q.tick,0,1]),q=>q.log.unshift([0,1,0]),
  (q,g)=>g.pending=['2.2'],(q,g)=>g.passage.page=1,(q,g)=>g.passage.brief=true,
  (q,g)=>g.passage.spot.zone='boat',(q,g)=>delete g.passage.spot,(q,g)=>g.passage.spot.x++,
  (q,g)=>g.passage.step='singleStove',(q,g)=>g.afterDive={place:'market'}
 ]){
  const v=structuredClone(data);damage(v.passage.sail,v);
  a.throws(()=>read(v),TypeError,String(damage))
 }
});
test('航标预告包含双礁、当前目标和最近的三标，最后一标过后只等靠岸',()=>{
 const g=world(),b=S.create(g,'C',{slow:true}),s=b.state;
 const flags=new Set();
 while(s.active){
  const next=Pilot.advice(s),v=Pilot.watch(s);
  if(next){
   a.equal(v.columns[0].number,next.index+1);
   a.ok(v.columns.length<=3);b.shift(next.lane);
   if(next.index===11&&!next.ready&&v.columns[0].cells.filter(i=>i==='rock').length===2)flags.add('reef')
  }else{a.equal(v.columns.length,0);a.match(v.aim,/三星/);flags.add('ready')}
  b.update(.03)
 }
 a.equal(flags.size,2)
});
test('够四件却沉船定位最后一次触礁，安全靠岸不足四件定位第一处漏收',()=>{
 const g=world();
 for(const route of ['B','C']){
  const b=S.create(g,route);a.equal(Pilot.debrief(b.state),null);
  b.update(2.9);a.ok(b.special());b.update(22);
  const rows=require('../channel').review(b.state.course),hint=Pilot.debrief(b.state);
  a.equal(b.state.hp,0);a.equal(hint.index,rows.filter(r=>r.impact!=null).at(-1).index);
  a.ok(hint.tip.includes('触礁'));a.equal(hint.reason.includes('收货已达标'),b.state.score>=4);
  if(route==='C'){a.equal(b.state.score,4);a.equal(hint.index,9);a.equal(hint.lesson,'练第 9–12 标')}
  const short=S.create(g,route),s=short.state;
  while(s.active){
   const step=Pilot.advice(s);
   if(step){
    const option=[0,1,2].find(i=>!s.course.some(o=>o.i===step.index&&o.lane===i));
    short.shift(option??step.lane)
   }
   short.update(.03)
  }
  a.equal(s.score,1);a.equal(s.hp,4);
  const go=Pilot.debrief(s);a.equal(go.index,0);a.equal(go.lesson,'练第 1–4 标');
  a.ok(go.reason.includes('还差 3'));a.ok(go.tip.includes('中航道'))
 }
});
