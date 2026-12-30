'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const B=require('../boss'),D=require('../dodgeCoach');
function setup(stage,options={},time=50){
 const b=B.createTideBattle({stage,review:true,...options});b.update(time);
 const w=D.open(b);a.ok(w);return {b,w,r:w.r}
}
function finish(w,fps=60){
 for(let i=0;i<fps*16&&w.tick(1/fps);i++){}
 return w.r.mode
}
test('受击回看开关不改实战帧、音效和结局，未受击时不生成片段',()=>{
 for(const stage of [0,1,2])for(const elite of [true,false]){
  const effects=[[],[]];
  const [plain,b]=[false,true].map((review,i)=>B.createTideBattle({stage,elite,review,
   sound:key=>effects[i].push(key),onFail:j=>effects[i].push('lost'+j),onClear:j=>effects[i].push('won'+j)}));
  a.equal(D.open(b),null);a.equal(D.open(plain),null);
  for(let n=0;n<240;n++){
   const input={dx:Math.sin(n/6),dy:Math.cos(n/5)},dt=(n%4+1)/30;
   for(const battle of [plain,b]){
    if(n%3===0)battle.fire();battle.update(dt,input)
   }
   a.deepEqual(plain.state,b.state)
  }
  a.deepEqual(effects[0],effects[1]);a.equal(b.impacts.length,b.state.hitsTaken);
  a.ok(b.impacts.length<=b.state.maxHp)
 }
});
test('三关失利各留下真实来源，最多每格护甲一段，刺豚拦下的中闸不算受击',()=>{
 for(const stage of [0,1,2]){
  const {b,r}=setup(stage);a.equal(b.state.status,'done');
  a.equal(b.impacts.length,[6,6,3][stage]);a.equal(r.index,r.count-1);
  let armor=6,prev=-1;
  for(const clip of b.impacts){
   a.equal(clip.kind,['gate','mine','wave'][stage]);a.equal(clip.before,armor);
   a.equal(clip.after,armor-(stage===2?2:1));armor=clip.after;
   a.ok(clip.start>prev&&clip.start<clip.at&&clip.until>clip.at);
   a.ok(clip.at-clip.start<=2.21);a.ok(clip.frames.length<=56);
   a.equal(clip.frames[0].state.time,clip.start);a.equal(clip.frames.at(-1).state.time,clip.at);
   a.equal(clip.frames[0].state.hp,clip.before);a.equal(clip.frames.at(-1).state.hp,clip.after);
   prev=clip.at
  }
  a.equal(armor,0)
 }
 const b=B.createTideBattle({stage:0,elite:true,review:true});
 b.update(12);a.ok(b.state.saves);a.equal(b.impacts.length,0);a.equal(D.open(b),null)
});
test('可向前后切片、定位和回看真实时间码，暂停时不走帧',()=>{
 const {b,w,r}=setup(0);
 a.equal(r.count,6);a.equal(w.select(-1),false);a.equal(w.select(6),false);a.equal(w.select(.5),false);
 a.equal(r.index,5);a.equal(r.clip,b.impacts[5]);a.equal(r.note.name,'中闸黑水');
 a.equal(w.select(0),true);a.equal(w.current().progress,0);
 w.pause();a.equal(w.tick(.06),false);a.equal(w.current().f,r.clip.frames[0]);
 w.toggle();a.ok(w.tick(.08));a.ok(w.current().progress>0);
 for(const f of [0,.12,.89,.41,1,2,-1]){
  w.seek(f);a.ok(r.paused);
  const {progress,s,live}=w.current();
  a.ok(Math.abs(progress-Math.max(0,Math.min(1,f)))<1e-9);
  a.equal(live,false);a.equal(s.hp,f>=1?5:6);a.ok(s.time<=r.time&&r.time-s.time<.056)
 }
 w.seek(1);w.seek(NaN);w.seek(Infinity);a.equal(r.time,r.clip.at);
 w.toggle();a.equal(r.paused,false);a.equal(r.time,r.clip.start);
 finish(w);a.ok(r.paused);a.equal(w.current().f,r.clip.frames.at(-1));
 a.equal(w.select(1),true);a.equal(w.current().s.hp,5);a.equal(w.current().progress,0)
});
test('三阶段和四种护甲配置的每次受击都可原地重现，三种速度和五种帧率均可照提示游开',()=>{
 let runs=0;
 for(const stage of [0,1,2])for(const tank of [true,false])for(const relaxed of [false,true]){
  const calls=[],{b,w,r}=setup(stage,{tank,relaxed,steady:true,
   sound:k=>calls.push(k),onFail:k=>calls.push('fail'+k),onClear:k=>calls.push('win'+k)},60);
  const before=structuredClone(b.state),clips=structuredClone(b.impacts),saved=[...calls];
  a.equal(b.state.status,'done');a.equal(r.clip.after,0);a.equal(r.count,Math.ceil(b.state.maxHp/(stage===2?2:1)));
  if(stage===2&&b.state.maxHp%2)a.equal(r.note.loss,1);
  for(let i=0;i<r.count;i++){
   w.select(i);w.prepare();a.equal(w.tick(.1),false);a.equal(r.time,r.clip.start);
   w.toggle();a.equal(finish(w),'lost');a.equal(w.current().s.hp,r.clip.after);
   a.ok(r.point);
   for(const speed of [1,.25,.5]){
    w.speed();a.equal(r.speed,speed);
    for(const fps of [20,30,60,90,120]){
     w.prepare();a.ok(w.aim(r.point.x,r.point.y));a.equal(finish(w,fps),'won');
     a.equal(w.current().s.hp,r.clip.before);a.ok(Math.abs(r.time-r.clip.until)<1e-6);
     runs++
    }
   }
  }
  a.deepEqual(calls,saved);a.deepEqual(b.state,before);a.deepEqual(b.impacts,clips)
 }
 a.equal(runs,1215)
});
test('从暂停练习时，触控和方向键可以接替，跳回原片不改变实战剩余无敌帧',()=>{
 const {b,w,r}=setup(0,{},2.11);const ref=B.createTideBattle({stage:0});ref.update(2.11);
 a.ok(b.state.inv>0);a.equal(b.state.status,'active');a.equal(b.state.hp,5);
 a.equal(w.aim(450,267),false);a.equal(w.move(),false);
 w.prepare();a.equal(w.aim(NaN,267),false);a.equal(w.aim(300,Infinity),false);
 a.equal(w.aim(799,62),true);a.deepEqual(r.focus,{x:614,y:110});a.ok(w.tick(.08));
 w.pause();const paused=structuredClone(r.test.state);a.equal(w.tick(.1,1),false);a.deepEqual(paused,r.test.state);
 a.ok(w.move());a.equal(r.focus,null);a.equal(r.paused,false);
 for(let i=0;i<480&&w.tick(1/60,1);i++){}
 a.equal(r.mode,'won');a.equal(w.move(),false);a.equal(w.aim(200,267),false);
 w.seek(.6);a.equal(r.mode,'watch');a.equal(r.test,null);a.deepEqual(b.state,ref.state);
 b.update(1,{dx:1});ref.update(1,{dx:1});a.deepEqual(b.state,ref.state);
 a.equal(b.impacts.length,1);a.equal(D.open(b).r.index,0)
});
test('钻出拖网后也会保留废铁下沉和落点，沙盒的锁扣、飞铁与原片互不引用',()=>{
 const b=B.createTideBattle({stage:1,review:true});
 b.update(.86,{dx:1});b.update(1,{dy:-1});b.update(8);
 a.ok(!b.state.trapped);a.ok(b.impacts.length>0);
 const w=D.open(b),r=w.r;
 a.equal(r.clip.kind,'mine');a.equal(r.clip.frames[0].state.trapped,false);
 a.ok(r.note.hint.includes('侧面'));a.ok(!r.note.hint.includes('金色'));
 const snap=r.clip.frames.find(f=>f.state.mines.length);
 a.ok(snap);
 const before=structuredClone(snap),copy=b.dodge(snap);
 copy.update(.1,{dx:1});copy.state.targets[0].hp--;
 a.deepEqual(snap,before);a.ok(!copy.impacts);a.equal(b.state.targets[0].hp,5)
});
