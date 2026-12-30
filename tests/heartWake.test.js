'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),E=require('../coast'),R=require('../diveLog'),L=require('../landing');
const N=require('../navigation'),starts=require('./entry'),H=require('../heartWake'),A=require('../acts'),hint=require('../playHints');
global.window={};require('../dive');require('../story');require('../drama');
const words=A.expanded(window.TideStory,window.TideDrama);
const sample=code=>starts.at('#play='+code,P).record;
function launch(g=sample('S08'),opts={}){
 const exits=[];
 const d=window.createDive({zone:'D',xp:g.xp,level:g.tank,capacity:P.capacity(g),elite:g.elite,
  hasLamp:g.lamp,chest:g.chest,rescued:g.rescued,coast:E.survey(g,'D'),waste:g.waste,
  ultimate:g.heart,trialRun:g.heart&&!g.trial,onExit:r=>exits.push(r),...opts});
 const s=d.state;
 s.cargo=[];R.start(s,g.day);
 const step=(t=0)=>{d.update(t,N.steering(s,N.tracking(s,P))||{});R.watch(s,d.elapsed)};
 const land=(reason='back')=>L.prepare(g,s,false,words,'',reason);
 function collect(i){
  const p=d.survey().waste.find(w=>w.drift===i);assert(p&&d.mark(-1,p));
  for(let n=0;n<160&&s.mark;n++)step(.025);
  assert.ok(p.done);
 }
 return {g,s,d,step,land,collect,exits}
}
test('漂网和瓶子使用海域当天的实物，轻点、半蓄、满蓄不另造垃圾',()=>{
 for(const code of ['C08','S08'])for(const t of [0,.52,.84]){
  const {g,s,d,exits,step,land}=launch(sample(code));
  assert.equal(s.wake.total,2);
  assert.equal(d.survey().waste.filter(v=>!v.bottle&&v.drift!=null).length,2);
  assert(d.startCharge());assert.equal(d.advanceCharge(t),t>=.84);step(t);
  assert.ok(d.cast());step(.6);
  assert.equal(s.wake.byWave,2);assert.equal(s.wake.cleared,2);
  assert.equal(s.trash,code==='S08'?3:t?6:5);
  assert.equal(s.trash,s.coast.repaired+s.coast.taken.length);
  assert.deepEqual(exits,[]);step(1.6);assert.deepEqual(exits,['full']);
  const r=land('full'),next=r.next;
  assert.equal(next.trial,true);assert.equal(next.day,g.day+1);assert.equal(next.clean,g.clean+s.trash);
  assert.deepEqual(next.pending,['终4']);assert.equal(next.coast.D.loose,3);
  assert.equal(next.stock.reduce((a,b)=>a+b,0),P.total(g.stock)+s.capacity);
  assert.match(H.result(s),/卷起 2 张碎网/);assert.equal(H.result(s).includes('满蓄力'),t===.84);
  assert.equal(R.marks(next.traces.D).filter(p=>p.kinds.some(([k])=>k===10)).length,1)
 }
});
test('在红白浮子、网眼处可选中对应实物，已经捞起的碎网不挡其他目标',()=>{
 const s={x:286,worldY:144,camera:0,charge:1},item=E.make('D',{ultimate:true}).waste;
 const w=H.create(s,item);assert.equal(w.pick(133,108,0,true)?.drift,0);
 assert.equal(w.pick(555,161,0,true)?.drift,1);
 assert.equal(w.pick(290,144,0),null);assert.equal(w.pick(123,360,0),null);
 const left=w.pick(172,136,0,true);assert.equal(left.drift,0);
 w.collect(left,3);w.collect(left,4,364);
 assert.equal(w.pick(172,136,0,true),null);assert.equal(s.wake.cleared,1);assert.equal(s.wake.byWave,0);
 assert.equal(w.pending(3.2),false);assert.equal(w.pick(555,161,0,true)?.drift,1)
});
test('触碰捞网，原日返港不跨章，重进潮汐之心只卷起剩下一片',()=>{
 const a=launch();a.collect(0);
 assert.equal(a.s.trash,1);assert.equal(H.result(a.s),'');
 const {next:g}=a.land();assert.deepEqual(g.coast.D.taken,[0]);assert(!g.trial);assert.equal(g.day,a.g.day);
 const {d,s,step,land}=launch(P.readProgress(JSON.parse(JSON.stringify(g))));
 assert.deepEqual(s.wake,{total:2,prior:1,cleared:1,byWave:0});
 d.cast();step(2);assert.equal(s.trash,2);assert.equal(s.wake.byWave,1);
 assert(!H.result(s).includes('另捞'));
 const r=land().next;assert.equal(r.clean,a.g.clean+3);assert.equal(r.coast.D.loose,3);
 assert.ok(!launch(r).s.wake);assert.deepEqual(E.survey(r,'D').taken,[])
});
test('提前收齐两片后再释放仍可前进，手动捞到的网不重复计为潮波收获',()=>{
 const first=launch();first.collect(0);first.collect(1);assert.match(H.prompt(first.s,true),/释放潮波/);
 first.d.cast();first.step(2);
 assert.match(H.result(first.s),/另捞 2 张/);assert.doesNotMatch(H.result(first.s),/卷起/);
 assert.equal(first.land().next.clean,first.g.clean+3)
});
test('先切回渔网再回港，账本不把普通出招计作潮波',()=>{
 const {s,d,land,step}=launch();
 d.startCharge();d.advanceCharge(.38);d.switchWeapon();d.cast();step(.68);
 assert.equal(s.pulses,0);assert.equal(s.wake.byWave,0);assert.equal(s.wake.cleared,1);
 const {next}=land();assert(!next.trial);assert.equal(next.day,5);assert.ok(!next.pending.includes('终4'))
});
test('潮波的视觉半径与碎网响应使用同一条曲线，静态模式不等待卷网动画',()=>{
 for(let radius of [264,278,364,378])for(let k=0;k<=19;k++){
  const distance=radius*k/19;
  assert(Math.abs(H.front(radius,H.impact(distance,radius)/.56)-distance)<1e-6)
 }
 const {d,step,exits,s,land}=launch(sample('S08'),{steady:true});
 d.cast();step(.65);assert.deepEqual(exits,['full']);assert.equal(s.trash,3);
 assert.equal(land().next.day,6)
});
test('对照全部入口，只有终战刚胜利的两份旧街进度布置返航水道',()=>{
 const seen=[];
 for(const {code} of starts.list(P)){
  const {s,g}=launch(sample(code));
  if(s.wake){
   seen.push(code);assert.match(hint.task(P.objective(g)[2],true),/按住出招/);
   assert.match(H.prompt(s,false),/按住空格/);assert.match(H.prompt(s,true),/按住出招/);
   s.camera=217;assert.match(H.prompt(s,false),/释放潮波/)
  }else{assert.equal(H.prompt(s,false),'');assert.equal(H.result(s),'')}
 }
 assert.deepEqual(seen.sort(),['C08','S08']);
 for(const [zone,code] of [['B','S11'],['C','S12']]){
  const g=sample(code);assert.equal(launch(g,{zone,trialRun:true,coast:E.survey(g,zone),waste:[]}).s.wake,undefined)
 }
});
test('两张网没有额外回收入账，在任一动画帧离开都按整次收获保存',()=>{
 const {g,s,step,d,land}=launch();
 d.startCharge();d.advanceCharge(.84);step(.84);d.cast();step(0);
 const before=JSON.stringify(g);
 for(const delta of [0,.03,.26,.3,.81,.35]){
  step(delta);
  const r=land('pending');
  assert.equal(r.next.clean,g.clean+3);assert.equal(r.next.day,g.day+1);
  assert.equal(r.next.pending.filter(id=>id==='终4').length,1);assert.equal(r.next.visits,g.visits+1);
  assert.equal(JSON.stringify(g),before);assert.equal(s.pulses,1);
  assert(!Object.hasOwn(r.next,'wake'));assert.equal(R.info(r.next.traces.D).trash,3)
 }
});
test('视效绘制不影响游动与出招状态，静态模式和低帧率也能结束',()=>{
 const points=[];
 const ctx={createRadialGradient(){return {addColorStop(){}}},save(){},restore(){},
  fillRect(...a){assert(a.every(Number.isFinite));points.push(a)}};
 for(const steady of [false,true]){
  const s={x:286,worldY:144,camera:0,charging:true,charge:1},item=E.make('D',{ultimate:true}).waste;
  const w=H.create(s,item,steady),first=JSON.stringify([s,item]);points.length=0;
  w.draw(ctx,11,11);assert(points.length>100);assert.equal(JSON.stringify([s,item]),first);
  for(const p of item)w.collect(p,11,364);
  const released=JSON.stringify([s,item]);points.length=0;
  for(const t of [.01,.2,.6,1,1.29])w.draw(ctx,11+t,11+t);
  assert.equal(points.length>100,!steady);assert.equal(JSON.stringify([s,item]),released);
  points.length=0;w.draw(ctx,13,13);assert.equal(points.length,0);assert(!w.pending(13))
 }
});
