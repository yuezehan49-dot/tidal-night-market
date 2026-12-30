'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),D=require('../drills'),T=require('../pace'),{createTideBattle}=require('../boss');
require('./checkpoints');
const game=()=>TideReview.make(10,P);
const read=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
function play(g,index=0,{fps=60,relaxed=false,wait=0}={}){
 const run=D.start(g,index,relaxed);
 run.racing=!!run.ghost;
 let result;
 do{
  const i=run.stage;
  assert.ok(D.launch(run));
  const b=createTideBattle({...run,onClear:()=>result=D.settle(g,run,b.state)}),s=b.state;
  for(let n=0;n<fps*32&&s.status!=='done';n++){
   const target=s.targets.find(t=>t.hp);
   const x=i===0?(s.targets[0].hp?230:410):i===1?(s.trapped?464:target?.x||320):(s.wave%2?413:320);
   if(n>=wait&&b.fire())T.watch(run.reel,s);
   b.update(1/fps,{target:{x,y:s.trapped?268:196}});
   if(run.phase==='fighting'){
    T.watch(run.reel,s);
    if(run.ghost){
     const part=T.piece(run),t=s.clearedAt??s.time;
     if(t*1000<part.ms)assert.ok(T.sample(part,t*1000));
     const d=T.delta(run,s);
     assert.ok(d===null||Number.isFinite(d))
    }
   }
  }
  assert.ok(result);assert.ok(run.parts.at(-1));
  if(run.ghost)assert.equal(T.delta(run,s),run.ms-T.total(run.ghost.filter(p=>p.stage<=i)));
 }while(!result.done&&D.next(run));
 assert.equal(run.phase,'finished');
 return {run,...result}
}
test('同一海战录像在标准、舒缓、三种帧率下都按实际关节命中时间结束，单练与连战成绩隔离',()=>{
 for(const fps of [15,60,120])for(const relaxed of [false,true]){
  const g=game();delete g.drills;
  for(const index of [0,1,2,3]){
   const {run,best}=play(g,index,{fps,relaxed});
   assert.equal(run.ghost,null);assert.equal(best.route.length,index?1:3);
   assert.equal(T.total(best.route),best.ms);
   for(const p of best.route){
    assert.equal(p.marks.length,[14,15,18][p.stage]);assert.ok(p.points.length<=T.limit);
    assert.deepEqual(p.points[0],[0,320,267]);assert.equal(p.points.at(-1)[0],p.ms);
    assert.equal(p.marks.at(-1),p.ms);
   }
  }
  assert.deepEqual(read(g).drills,g.drills);
  assert.deepEqual(g.drills[D.column(!relaxed)],D.fresh().standard)
 }
});
test('跟着自己的航迹无加成，慢一局不覆盖，连战半途退出不写入成绩',()=>{
 const g=game(),first=play(g),initial=structuredClone(first.best.route);
 const {run,best}=play(g);
 assert.deepEqual(run.parts,initial);assert.deepEqual(best.route,initial);
 assert.equal(run.ms,first.run.ms);assert.equal(run.harm,first.run.harm);
 const slow=play(g,0,{wait:128});assert.ok(slow.run.ms>best.ms);
 assert.deepEqual(slow.best.route,initial);assert.equal(slow.best.count,3);
 const before=JSON.stringify(g);
 const bail=D.start(g,0);D.launch(bail);T.watch(bail.reel,{stage:0,hits:1,x:228,y:191,time:.5});
 D.lose(bail,0);assert.equal(JSON.stringify(g),before);assert.deepEqual(read(g).drills,g.drills)
});
test('早期成绩没有航迹时保留原纪录，收下第一条有效航迹，最快航迹可独立刷新',()=>{
 const g=game();
 g.drills.standard[1]={ms:1010,harm:0,clean:1010,count:1};
 const old=play(g,1,{wait:154}),next=play(g,1);
 assert.equal(old.record,false);assert.equal(next.record,false);
 assert.ok(T.total(old.best.route)>T.total(next.best.route));
 assert.equal(next.best.ms,1010);assert.deepEqual(read(g).drills,g.drills)
});

test('特别长的单练自动稀疏采样，起终点和全部命中保留，命中前后能平滑取样',()=>{
 const rec=T.begin(0),s={stage:0,hits:0,x:320,y:267,time:0};
 for(let i=1;i<=84000;i++){
  Object.assign(s,{hits:Math.floor(i/6000),time:i/10,x:320+Math.sin(i/10)*290});
  T.watch(rec,s)
 }
 const ms=8400000;
 const saved=T.end(rec,{...s,clearedAt:s.time},ms);
 assert.ok(saved.points.length<=T.limit);
 assert.deepEqual(saved.marks,Array.from({length:14},(_,i)=>(i+1)*600000));
 assert.deepEqual(T.read([saved],1,{ms,count:1}),[saved]);
 assert.equal(T.sample(saved,0).x,320);assert.equal(T.sample(saved,ms).x,Math.round(s.x));
 for(const t of [-1,NaN,ms+1])assert.equal(T.sample(saved,t),null);
 const [a,b]=saved.points;
 assert.equal(T.sample(saved,b[0]/2).x,(a[1]+b[1])/2)
});
test('航迹入档校验同时核对关号、时钟、末击、位置范围、点数上限和前后顺序',()=>{
 const g=game();
 play(g);
 for(const change of [a=>a.pop(),a=>a.reverse(),a=>a[0].stage=2,a=>a[0].points.length=0,
  a=>a[0].points[0][1]=300,a=>a[0].points[0][0]=10,a=>a[2].points[1][2]=159,
  a=>a[0].points[1][1]=615,a=>a[0].points[1][2]=null,a=>a[1].marks.length=4,
  a=>a[2].marks[3]=a[2].marks[5],a=>a[0].marks[8]++,a=>a[0].marks[13]-=10,
  a=>a[0].points[1][0]=a[0].points[2][0],a=>a[2].points.pop(),a=>a[0].points.length=241,
  a=>a[0].ms+=10,a=>a[0].points[2].push(50)]){
  const broken=structuredClone(g);
  change(broken.drills.standard[0].route);
  assert.throws(()=>read(broken),/航迹/)
 }
 const copy=read(g);
 g.drills.standard[0].route[1].points.pop();assert.notDeepEqual(copy,g)
});
test('第几击进度与航迹到达后按相同一段的累计时差显示，关间休息不重复加时',()=>{
 const part={ms:4100,marks:[1300,2300,4100],stage:1},ghost=[{stage:0,ms:3820},part];
 const run={stage:1,ms:3820,phase:'fighting',reel:{marks:[]},ghost};
 assert.equal(T.delta(run,{time:.5}),null);
 run.ms+=320;
 assert.equal(T.delta(run,{time:.5}),320);
 run.reel.marks.push(850);assert.equal(T.delta(run,{time:1.1}),-130);
 assert.equal(T.delta(run,{time:5.1}),1320);
 run.phase='break';run.ms+=5100;
 assert.equal(T.delta(run,{time:5.75,clearedAt:5.1}),1320);
 assert.deepEqual([null,-130,0,1320].map(T.lead),['等待首击','快 0.13 秒','持平','慢 1.32 秒'])
});


const R=require('../reel');
test('录下真正命中的关节与游动位置，复盘逐击前后移动，读档保留全部位置',()=>{
 const g=game(),{best}=play(g);
 const reel=R.make(read(g).drills.standard[0].route);
 assert.equal(JSON.stringify(read(g).drills),JSON.stringify(g.drills));
 assert.deepEqual(read(g).drills,g.drills);
 for(const part of best.route){
  assert.equal(part.aim.length,part.marks.length);
  if(part.stage===1)assert.ok(part.exit>0&&part.exit<=part.marks[0]);
  assert.ok(R.select(reel,part.stage));assert.equal(R.frame(reel).ms,0);
  for(const [j,time] of part.marks.entries()){
   assert.ok(R.step(reel,1));
   const f=R.frame(reel);
   assert.deepEqual([f.id,f.x,f.y],part.aim[j]);assert.equal(f.ms,time);
   assert.equal(f.gap,time-(part.marks[j-1]||0))
  }
  const steps=R.moments(part);
  assert.equal(steps.length,3);assert.equal(steps.at(-1).at,part.ms);
  if(part.stage===2)assert.deepEqual(steps.map(x=>x.at),[5,11,17].map(i=>part.marks[i]));
  for(const p of steps.filter(p=>p.id!=null)){
   const hits=part.aim.map(([id],i)=>id===p.id?part.marks[i]:0);assert.equal(p.at,Math.max(...hits))
  }
 }
 assert.ok(R.finished(reel));assert.equal(R.frame(reel).elapsed,best.ms);assert.equal(R.step(reel,1),false);
 assert.ok(R.select(reel,2));assert.ok(R.step(reel,-1));assert.equal(R.frame(reel).count,15);
 assert.equal(R.frame(reel).part.stage,1);assert.deepEqual(g.drills,read(g).drills)
});
test('复盘倍速可以横跨任意关卡，暂停和拖动不改原航迹，播放到终点可以从头重播',()=>{
 const g=game(),{best}=play(g),before=JSON.stringify(g);
 const r=R.make(best.route);assert.equal(R.elapse(r,50),false);
 R.speed(r);R.toggle(r);R.elapse(r,(best.route[0].ms+370)/2);
 assert.equal(r.index,1);assert.equal(r.ms,370);
 assert.ok(R.jump(r,.25));assert.equal(r.playing,false);
 assert.equal(r.ms,Math.round(best.route[1].ms/40)*10);
 assert.ok(R.jump(r,-1));assert.equal(r.ms,0);
 assert.ok(R.jump(r,3));assert.equal(r.ms,best.route[1].ms);
 for(const t of [NaN,Infinity,-Infinity])assert.equal(R.jump(r,t),false);
 assert.equal(R.select(r,9),false);
 R.speed(r);R.toggle(r);R.elapse(r,200);assert.equal(r.index,2);assert.equal(r.ms,100);
 R.elapse(r,999999);assert.ok(R.finished(r));assert.equal(r.playing,false);
 R.toggle(r);assert.equal(r.index,0);assert.equal(r.ms,0);assert.ok(r.playing);
 assert.equal(JSON.stringify(g),before);assert.equal(R.make([null]),null)
});
test('老航迹只显示时刻，不猜测目标。新航迹拒绝多打一次同一关节、非法网口时间或超出范围的命中点',()=>{
 const g=game(),{best}=play(g);
 for(const mutate of [p=>p[0].aim[0][0]=null,p=>p[0].aim[0][0]=1-p[0].aim[0][0],p=>p[1].aim.shift(),
  p=>p[2].aim[0][2]=179,p=>p[1].exit=9999999,p=>p[0].exit=10,p=>p[1].exit=3,p=>p[0].aim.at(-1)[1]++]){
  const copy=structuredClone(g);mutate(copy.drills.standard[0].route);assert.throws(()=>read(copy),/航迹/)
 }
 for(const p of best.route){delete p.aim;delete p.exit}
 const reel=R.make(read(g).drills.standard[0].route);R.step(reel,1);
 assert.equal(R.frame(reel).id,null);assert.equal(R.moments(reel.tracks[0])[2].hit,14)
});
test('高刷新率下终击可与前一帧同一厘秒，命中位置优先于这一厘秒的旧位置',()=>{
 const rec=T.begin(0);const s={x:270,y:175,stage:0,time:.3,hits:0};
 for(let i=0;i<14;i++){
  s.time=.3*(i+1);T.watch(rec,s);
  Object.assign(s,{time:s.time+.003,hits:i+1,hitId:i<7?0:1,x:268-i});
  if(i===13)s.clearedAt=s.time;
  T.watch(rec,s)
 }
 const part=T.end(rec,s,4200);assert.equal(part.points.at(-1)[1],s.x);
 assert.deepEqual(T.read([part],1,{ms:4200,count:1}),[part])
});

