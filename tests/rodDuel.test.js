'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const D=require('../rodDuel'),S=require('../strand'),P=require('../model'),E=require('./entry');
function shore(){
 const g=E.at('#play=H10',P).record;
 S.enter(g,'west');g.strand.x=836;return g
}
const g0=shore();
function pull(q,fps=60,mode='read',wait=0,lag=0){
 const tick=()=>S.play(q,1/fps);
 while(q.stage==='float')tick();
 a.equal(q.stage,'bite');
 for(let i=0;i<wait*fps;i++)tick();
 S.take(q,true);
 if(mode==='loose')S.take(q,false);
 const moves=[];
 for(let i=0;i<fps*24&&q.stage==='reel';i++){
  if(mode==='read'&&q.beat==='attack'&&q.beatTime>=lag){
   moves[q.answered]=D.direction(q);S.take(q,D.direction(q)===1)
  }else if(mode==='read'||mode==='meter'){
   if(q.tension>=62)S.take(q,false);
   if(q.tension<=41)S.take(q,true)
  }
  tick()
 }
 return moves
}
test('竿 · 三饵百次分布与选饵卡一致，稀有率逐级变化，均可钓到四种鱼',()=>{
 for(const [bait,b] of D.baits.entries())for(const g of [P.newGame(),g0]){
  const odds=[0,0,0,0];
  for(let i=0;i<100;i++)odds[S.cast(g,false,i,bait).id]++;
  a.deepEqual(odds,b.odds);a.equal(odds[2]+odds[3],[5,26,75][bait]);a.ok(odds.every(n=>n>0))
 }
});
test('竿 · 15–120 帧下四种出招顺序一致，给玩家留反应时间，简易模式同样能反制',()=>{
 const seen=new Set();
 for(const fps of [15,24,30,60,120])for(const relaxed of [true,false])for(let turn=0;turn<100;turn++){
  const q=S.cast(g0,relaxed,turn,2),moves=pull(q,fps,'read',0,.14);
  a.equal(q.stage,'land');seen.add(q.id);a.ok(q.elapsed>2&&q.elapsed<9);
  const rhythm=[[-1],[-1],[1,-1],[-1,1,-1]][q.id];
  a.deepEqual(moves.slice(0,rhythm.length),rhythm);
  a.equal(D.grade(q),3);a.ok(q.answered>0&&q.best>0)
 }
 a.equal(seen.size,4)
});
test('竿 · 无脑长按会断线，放任不管会脱钩，提前和过晚各自失败',()=>{
 for(let i=0;i<100;i++)for(const [mode,result] of [['hold','snap'],['loose','loose']]){
  const q=D.cast(g0,!!(i%2),i,2);pull(q,30,mode);
  a.equal(q.stage,result);a.equal(D.grade(q),0);a.ok(!S.land(g0,q))
 }
 const a1=D.cast(g0);D.take(a1,true);a.equal(a1.stage,'early');
 const a2=D.cast(g0);for(let i=0;i<60;i++)S.play(a2,.1);a.equal(a2.stage,'late')
});
test('竿 · 金色时机提前拉近，识别连续摆尾比单看表更快，放宽设置延长两个窗口',()=>{
 const turn=Array.from({length:100},(_,i)=>i).find(i=>D.fishAt(g0,2,i)===2);
 const quick=D.cast(g0,false,turn,2),slow=structuredClone(quick),easy=D.cast(g0,true,turn,2);
 pull(quick);pull(slow,60,'meter',.43);
 a.equal(quick.sharpHit,true);a.equal(slow.sharpHit,false);
 a.ok(easy.sharp>quick.sharp&&easy.hook>quick.hook);a.equal(slow.stage,'land');
 a.ok(slow.elapsed>quick.elapsed&&D.grade(slow)<D.grade(quick))
});
test('竿 · 选择不消耗，抛出才记进度，离场重进承接下一竿且一天只留一尾',()=>{
 const g=shore(),prior=structuredClone(g);
 const q=S.cast(g,false,0,2);a.deepEqual(g,prior);
 a.ok(S.recordCast(g,q));a.ok(!S.recordCast(g,q));a.deepEqual(g.strand.rod,{bait:2,turn:1});
 a.ok(q.id>=2);pull(q);a.ok(S.land(g,q));a.ok(!S.land(g,q));
 a.equal(g.caught[q.id],prior.caught[q.id]+1);
 S.leave(g);const copy=P.readProgress(g);a.deepEqual(copy,g);
 S.enter(copy,'west');copy.strand.x=836;
 const next=S.cast(copy,false,copy.strand.rod.turn,copy.strand.rod.bait);
 a.ok(S.recordCast(copy,next));pull(next);a.ok(!S.land(copy,next));a.deepEqual(copy.stock,g.stock);
 a.deepEqual(P.readProgress(copy),copy);copy.day++;a.ok(S.available(copy));a.ok(!S.land(copy,next))
});
test('竿 · 旧存档兼容，拒绝伪造鱼种、错误位置、非法饵料或抛竿序号',()=>{
 const g=shore();a.deepEqual(P.readProgress(g),g);
 const q=S.cast(g);
 a.ok(!S.recordCast(g,{...q,id:(q.id+1)%4}));a.ok(!S.recordCast(g,{...q,day:g.day+1}));
 g.strand.x=712;a.ok(!S.recordCast(g,q));
 for(const rod of [{},{turn:2},{bait:1,turn:100},{bait:-1,turn:2},{bait:3,turn:0},{bait:0,turn:1.5},{bait:0,turn:0,x:1},null]){
  a.throws(()=>P.readProgress({...g,strand:{...g.strand,rod}}))
 }
});
test('深海 · 32 种鱼各有挣脱模式，移动收网区和指针始终在轨道内',()=>{
 a.equal(D.deepStyle.length,32);a.equal(new Set(D.deepStyle).size,4);
 for(const [id,style] of D.deepStyle.entries())for(const fps of [15,30,60,120]){
  const q={style,f:{id},w:.095,speed:.89,origin:.69,swing:.051,age:0,distance:0};
  let hit=0,perfect=0;
  for(let n=0;n<fps*5;n++){
   D.aim(q,1/fps);
   a.ok(q.center+q.w<1&&q.center-q.w>0&&q.cursor>=0&&q.cursor<=1);
   if(Math.abs(q.center-q.cursor)<=q.w)hit++;if(Math.abs(q.center-q.cursor)<=q.w*.43)perfect++
  }
  a.ok(hit>=fps*.35&&perfect>0)
 }
});

test('潮汐之心 · 刚被水流带离泳道的鱼不会在蓄力时一帧跳回原处',()=>{
 global.window={};require('../dive');
 for(const fps of [15,30,60,120]){
  const d=window.createDive({elite:true,rescued:true,chest:true,hasLamp:true,capacity:4,xp:30,ultimate:true});
  const s=d.state,p=d.survey().fish;
  for(const [i,f] of p.entries()){
   if(i>=5){f.caught=true;continue}
   Object.assign(f,{id:[0,1,1,2,3][i],x:s.x+[115,280,300,312,327][i],y:s.worldY,homeY:s.worldY+90})
  }
  d.mark(0,p[0]);d.unmark();a.ok(d.startCharge());d.advanceCharge(.47);d.update(1/fps);
  a.equal(d.inspectAim().take,4);
  a.ok(Math.abs(p[3].y-s.worldY)<9)
 }
});

test('竿 · 连冲逐拍记对错，发力时间条和鱼身位移在转向时同步',()=>{
 const turn=Array.from({length:100},(_,i)=>i).find(i=>D.fishAt(g0,2,i)===3);
 const q=D.cast(g0,false,turn,2);
 const tick=()=>{
  const was=q.kick;D.play(q,1/120);a.ok(Math.abs(q.kick-was)<15);
  a.ok(D.signal(q)>=0&&D.signal(q)<=1)
 };
 const until=f=>{for(let n=0;n<600&&!f();n++)tick();a.ok(f())};
 until(()=>q.stage==='bite');D.take(q,true);
 until(()=>q.beat==='tell');a.equal(D.steps(q),'松 › 按 › 松');
 D.take(q,false);until(()=>q.beat==='attack');
 a.equal(D.signal(q),1);
 until(()=>q.part===1);a.equal(D.steps(q),'✓ › 按 › 松');a.ok(q.kick>0&&q.force<0);
 until(()=>q.part===2);a.equal(D.steps(q),'✓ › × › 松');a.ok(q.miss>0);a.equal(q.chain,0);
 until(()=>q.beat==='recover');a.equal(D.steps(q),'✓ › × › ✓');
 a.equal(q.defended,2);a.equal(q.best,1);a.equal(q.miss,0);
 until(()=>q.beat==='tell');a.equal(D.steps(q),'松 › 按 › 松')
});

test('竿 · 只跟随按钮，延迟 200 毫秒仍能收线，出招时留出换手时间，过紧过松先保线',()=>{
 const state={beat:'rest',tension:50,held:true};
 a.equal(D.reelHint(state),1);state.held=false;a.equal(D.reelHint(state),-1);
 state.beat='attack';state.force=-49;state.tension=88;a.equal(D.reelHint(state),-1);
 state.force=64;state.tension=11;a.equal(D.reelHint(state),1);
 const seen=new Set();
 for(const fps of [15,30,60,120])for(let turn=0;turn<100;turn++){
  const q=D.cast(g0,false,turn,[0,1,2,2][turn%4]),dt=1/fps;
  const delay=Array(fps/5).fill(true);
  while(q.stage==='float')D.play(q,dt);
  D.take(q,true);seen.add(q.id);
  let switches=0;
  for(let frame=0;frame<fps*16&&q.stage==='reel';frame++){
   delay.push(D.reelHint(q)>0);
   const hold=delay.shift();
   if(hold!==q.held)switches++;
   D.take(q,hold);D.play(q,dt)
  }
  a.equal(q.stage,'land');a.ok(q.answered>0&&q.defended>0);
  a.ok(switches>0&&switches<18)
 }
 a.equal(seen.size,4)
});
