'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const H=require('../fishHunt'),R=require('../tideRun'),P=require('../model'),E=require('../coast'),D=require('../deepCatch'),S=require('./entry'),T=require('../castnet'),N=require('../navigation');
global.window={};require('../dive');
const old=()=>S.at('#play=H10',P).record;
function sea(seed=16,extra={}){
 const g=old();
 const d=window.createDive({zone:'D',expedition:g,coast:E.survey(g,'D'),xp:g.xp,capacity:16,chest:true,hasLamp:true,
  elite:true,rescued:true,waste:g.waste,seed,allowCastNet:true,...extra});
 return {d,s:d.state,g}
}
function targets(w,layout){
 const {d,s,g}=sea(12,{ultimate:w===4});
 // 单独测收鱼。临近的漂流物也会让出招返回命中，先隔离那一项反馈。
 for(const w of d.survey().waste)w.done=true;
 const pool=d.survey().fish,fish=layout.map(([id,x,rare,move='swim'],i)=>{
  const f=pool[i];Object.assign(f,{id,homeX:s.x+x,homeY:s.worldY,x:s.x+x,y:s.worldY,first:false,rare:!!rare});
  H.init(s.run,[f],false);Object.assign(f.ai,{move});f.window=['gather','turn','rest'].includes(move);f.surge=move==='dash';return f
 });
 pool.slice(layout.length).forEach(f=>f.caught=true);s.weapon=w;a.ok(d.mark(fish[0].id,fish[0]));
 return {s,d,fish,g}
}
test('四种鱼在不同帧率保持可读的蓄势、冲刺和换气。伏击冲向玩家，逃跑远离玩家',()=>{
 for(const fps of [15,30,60,120]){
  for(const id of [0,1,2,3]){
   const r=R.layout({seed:22}),f={id,x:390,y:164,homeX:390,homeY:164,dir:1,speed:18};
   H.init(r,[f],false);const moves=new Set(),p={x:340,y:162};let dir=0;
   for(let i=0;i<fps*7;i++){
    H.swim(f,p,r,i/fps,1/fps);moves.add(f.ai.move);
    if(f.ai.move==='dash'&&!dir)dir=f.dir;
    a.ok(Number.isFinite(f.x+f.y)&&Math.abs(f.y-164)<=72)
   }
   a.equal(f.ai.type,H.forms[id]);
   a.ok(moves.has(['gather','turn','warn','warn'][id]));
   if(id>=2){a.equal(dir,id===2?-1:1);a.ok(moves.has('rest')&&moves.has('dash'))}
  }
 }
 a.equal(new Set(Array.from({length:32},(_,i)=>H.deepType(i))).size,4)
});
test('异色鱼每趟有保底，数量、位置和鱼种随海图变化，不抢首网和回游编队',()=>{
 const seen=new Set();
 for(let seed=0;seed<120;seed++){
  const {d}=sea(seed),fish=d.survey().fish.filter(f=>f.rare);
  a.ok(fish.length>=1&&fish.length<=3);a.ok(fish.every(f=>f.ai&&!f.first&&f.migrant==null&&f.lampIndex==null));
  seen.add(fish.length)
 }
 a.equal(seen.size,3);a.equal(sea(0,{expedition:P.newGame()}).d.survey().fish.filter(f=>f.rare).length,0)
});
test('渔网合群时一网三尾，冲刺中的鱼与窗口外的异色鱼不虚报，巧捕在返港只记一次',()=>{
 const {d,s,g}=targets(1,[[0,20,false,'gather'],[0,33,false,'gather'],[1,45],[3,49,true],[2,28,false,'dash']]);
 a.equal(s.inSight,3);a.equal(d.inspectAim().take,3);a.ok(d.cast());a.deepEqual(s.bag,[2,1,0,0]);
 a.equal(s.strike.perfect,2);a.equal(R.value(s.run.earned),4);a.ok(!d.cast());
 const before=g.coins;P.settle(g,s);a.equal(g.coins,before+4);
 a.deepEqual(P.readProgress(g).drift,g.drift)
});
test('鱼叉错过绿区会惊鱼，按住精准释放穿过闪避，取消瞄准与换武器都不扣鱼',()=>{
 for(const fps of [15,30,60,90,120]){
  const {d,s,fish}=targets(2,[[3,80,true],[1,33]]);
  a.equal(s.inSight,0);a.equal(d.inspectAim().take,0);a.ok(d.startCharge());d.advanceCharge(.29);d.cancelCharge();
  a.equal(s.sighting,null);a.equal(P.total(s.bag),0);a.ok(d.startCharge());
  for(let i=0;i<Math.ceil(.53*fps);i++)d.advanceCharge(1/fps);
  a.ok(H.charged(s));a.equal(d.inspectAim().take,1);
  a.ok(d.cast());a.ok(fish[0].caught);a.ok(!fish[1].caught);
  a.equal(s.strike.perfect,1);a.equal(s.strike.rare,1);a.equal(s.cooldown,.24);
  a.equal(R.value(s.run.earned),16);
  const miss=targets(2,[[3,99,true]]);
  a.ok(!miss.d.cast());a.equal(miss.s.strike.evade,true);a.ok(miss.fish[0].spook>0);
  a.equal(P.total(miss.s.bag),0);a.equal(R.value(miss.s.run.earned),0)
 }
});
test('声波对异色目标先震停再补网，不把同一尾记两次，圈外的鱼不受影响',()=>{
 const {d,s,fish}=targets(3,[[3,26,true],[0,34],[2,147]]);
 a.equal(d.inspectAim().take,0);a.ok(d.cast());a.equal(s.strike.stun,2);
 a.equal(s.bag[3],0);a.equal(fish[2].stun,0);a.equal(d.switchWeapon(),1);
 d.update(.54);a.ok(fish[0].stun>0);a.equal(s.inSight,2);a.ok(d.cast());
 a.equal(s.bag[3],1);a.equal(s.bag[0],1);d.update(1.7);a.equal(fish[2].stun,0);
 a.equal(s.run.earned.rare[3],1)
});
test('手抛网张满才绕过异色闪避，潮汐之心蓄足也能捕获，均遵守鱼篓容量',()=>{
 const {s,d,fish}=targets(1,[[2,50,true]]);
 const hand=T.create(s,{target:fish[0]});a.equal(T.targets(hand,fish).length,0);
 hand.phase='open';hand.glow=true;
 a.equal(T.close(hand,fish).length,1);a.ok(hand.wideCatch);a.equal(T.close(hand,fish),null);
 const q=targets(4,[[2,44,true],[1,54]]);
 a.ok(q.d.startCharge());a.equal(q.d.inspectAim().take,0);
 a.ok(q.d.advanceCharge(1));a.equal(q.d.inspectAim().take,2);a.ok(q.d.cast());a.equal(q.s.bag[2],1);
 a.equal(q.s.chargedPulses,1);a.equal(q.s.run.earned.rare[2],1)
});
test('实际追踪异色鱼的自动航向能贴近目标。切换武器不随机换目标，绿环与入篓同步',()=>{
 for(let seed=0;seed<30;seed++){
  const {d,s}=sea(seed),f=d.survey().fish.find(o=>o.rare);
  a.ok(d.mark(f.id,f));a.equal(d.switchWeapon(),1);a.equal(d.switchWeapon(),2);
  for(let j=0;j<330&&!s.markReady;j++)d.update(.05,N.steering(s,N.tracking(s,P))||{});
  a.ok(s.markReady,'海图 '+seed);a.ok(d.startCharge());
  for(let i=0;i<11;i++){d.advanceCharge(.05);d.update(.05,N.steering(s,N.tracking(s,P))||{})}
  a.ok(d.inspectAim().take);a.ok(d.cast());a.ok(f.caught);a.equal(s.run.earned.rare[f.id],1)
 }
});
test('四层深潜三种武器，计时、距离、命中和鲜箱逐尾结算。未解锁、暂停、瞄准与离开均不可换',()=>{
 const solo=D.begin(P.newGame(),0);a.equal(solo.equip(3),false);
 for(const k of [0,1,2,3])for(const tool of [1,2,3])for(const fps of [15,60]){
  const g=old(),n=g.fishBook.casts,run=D.begin(g,k),s=run.s,base=run.reach();
  a.ok(run.equip(tool));a.equal(run.reach(),base+[0,0,67,29][tool]);
  run.pause();a.ok(!run.equip());run.pause(false);
  for(let i=0;i<fps*10&&!run.ready();i++)run.step(1/fps);
  const air=s.air;a.ok(run.prime());a.equal(s.air,air-(tool===3?2:0));a.ok(!run.equip());
  for(let i=0;i<fps*5&&Math.abs(s.aim.cursor-s.aim.center)>s.aim.w*.6;i++)run.step(1/fps);
  a.ok(run.release());a.equal(P.readProgress(g).fishBook.casts,n+1);
  run.stop();a.ok(!run.equip())
 }
});
test('手册可直接换渔具，追踪不中断。等级、手抛网与潮汐之心继续遵守原解锁',()=>{
 for(const [xp,max] of [[0,1],[10,2],[30,3]]){
  const {d,s}=sea(45,{xp});
  for(const n of [0,4,5,1.5,'1',null])a.equal(d.equipWeapon(n),false);
  for(const n of [1,2,3])a.equal(d.equipWeapon(n),n<=max);
  a.equal(s.weapon,max);a.equal(s.rank,max)
 }
 const {d,s}=sea(398,{ultimate:true});
 const fish=d.survey().fish.find(f=>f.rare);a.ok(fish);a.ok(d.mark(fish.id,fish));
 for(const tool of [3,2,1,4,2]){
  a.ok(d.equipWeapon(tool,false));a.equal(s.weapon,tool);a.equal(s.mark.ref,fish)
 }
 a.ok(d.beginNet());const prev=s.weapon;a.equal(d.equipWeapon(3),false);a.equal(s.weapon,prev)
});
test('直达海图和异色追踪只取验收档，连续重开不篡改正式旅程或改变现有入口',()=>{
 for(const id of ['hunt','drift']){
  const run=S.coast('#tune='+id,P);a.equal(run.open,'walk-'+id);a.deepEqual(run.record,old());
  run.record.coins=1;a.deepEqual(S.coast('#tune='+id,P).record,old());
  a.equal(S.coast('#walk='+id,P),null);a.equal(S.coast('#tune='+id+'&gift=1',P),null)
 }
});
