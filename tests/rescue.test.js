'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),N=require('../navigation'),R=require('../rescue');
global.window={};require('../dive');require('./checkpoints');
const stage=n=>TideReview.make(n,P);
function dive(g,opts={}){
 const d=window.createDive({xp:g.xp,zone:'D',elite:g.elite,rescued:g.rescued,hasLamp:g.lamp,chest:g.chest,...opts});
 Object.assign(d.state,{zone:'D',cargo:[]});return d
}
function swim(g,d,key,hz){
 const s=d.state;
 for(let i=0;i<14*hz;i++){
  const p=N.points(g,s).find(p=>p.key===key);
  assert.ok(p,key);const move=N.steering(s,p);
  if(!move)return;
  d.update(1/hz,move)
 }
 assert.fail('迟迟未到达 '+key)
}
test('警示阶段提前开炮、瞄错武器、同次连射都不能提前震开网扣，每回合只开一枚',()=>{
 const m=R.giant(),p={x:295,worldY:892,camera:714};
 for(let i=1;i<=3;i++){
  while(m.phase!=='warn')R.tick(m,p,1,.02,{});
  const aim=[m.toX,m.toY];p.x=365;R.tick(m,p,2,.3,{});
  assert.deepEqual([m.toX,m.toY],aim);assert.equal(R.release(m,3),false);
  for(let k=0;k<200&&!m.opened;k++)R.tick(m,p,3,.02,{});
  assert.equal(m.phase,'rest');assert.equal(R.release(m,1),false);assert.equal(R.release(m,2),false);
  assert.ok(R.release(m,3));assert.equal(R.release(m,3),false);assert.equal(m.hp,3-i);
  p.x=295
 }
 assert.equal(m.phase,'free');assert.equal(m.broken,3);assert.equal(m.round,3)
});
test('避开冲刺比停在原地少扣 21% 氧气，不同帧率均能完成三次震扣',()=>{
 for(const hz of [14,30,60,144]){
  const oxygen=[];
  for(const dodge of [false,true]){
   const g=stage(5),locks=[];
   const d=dive(g,{onBuckle:n=>locks.push(n)}),s=d.state,m=s.beacons.find(o=>o.big);
   swim(g,d,'giant',hz);
   for(let i=0;i<18*hz&&!s.boss;i++){
    const input=dodge&&m.phase==='warn'?{dx:m.round===2?-1:1}:{};
    if(s.guard)d.cast();d.update(1/hz,input)
   }
   assert.equal(s.boss,1);assert.equal(P.total(s.bag),0);assert.equal(s.xp,g.xp+30);assert.deepEqual(locks,[1,2,3]);
   assert.equal(m.bumps,dodge?0:3);assert.ok(s.oxygen>60);oxygen.push(s.oxygen)
  }
  assert.ok(Math.abs(oxygen[1]-oxygen[0]-21)<.1)
 }
});
test('未赶上出招时段会再出现预警，舒缓模式允许更长的闪避与瞄准',()=>{
 for(const relaxed of [false,true]){
  const m=R.giant(),p={x:306,worldY:901,camera:724};
  const counts={warn:0,rest:0},events={relaxed};
  let prev=0;
  for(let i=0;i<700;i++){
   R.tick(m,p,i/60,1/60,events);
   if(m.round>1)break;
   if(m.round===1&&m.phase!=='drift')counts[m.phase]=(counts[m.phase]||0)+1;
   prev=m.phase
  }
  assert.equal(m.hp,3);assert.equal(m.round,2);assert.equal(prev,'drift');
  assert.ok(counts.warn>=(relaxed?116:82));assert.ok(counts.rest>=(relaxed?193:121));
  assert.equal(m.bumps,1)
 }
});
test('鱼灯是独立拾取物，35 米刺豚可选，重访巨鱼不会再获得经验或再次触发冲刺',()=>{
 const g=stage(4),d=dive(g);swim(g,d,'lamp',60);assert.ok(d.state.lampNear);d.cast();
 assert.equal(d.state.found,true);assert.equal(d.state.elite,0);assert.ok(d.state.beacons.every(m=>m.hp===3));
 swim(g,d,'puffer',60);assert.equal(d.state.guard.name,'刺豚');
 const after=stage(8),again=dive(after,{ultimate:true}),m=again.state.beacons.find(o=>o.big);
 again.update(6.3,{dy:1});again.update(4);
 assert.equal(m.hp,0);assert.equal(m.phase,'free');assert.equal(again.state.boss,0);
 assert.equal(again.state.xp,after.xp);assert.equal(m.round,0);assert.ok(!N.points(after,again.state).some(p=>p.key==='giant'))
});
test('刺豚鼓胀只判一次尖刺，退至提示圈外可无伤避开，舒缓延长收刺时间',()=>{
 for(const relaxed of [false,true])for(const dodge of [false,true]){
  const m=R.puffer(),s={x:497,worldY:789,camera:611,rank:2,weapon:2},damage=[];
  const scene={relaxed,impact:(enemy,n)=>damage.push(n)};
  let length=0;
  for(let i=0;i<700;i++){
   if(m.phase==='warn'&&dodge){s.worldY=682;assert.match(R.pufferGuide(m,s),/圈外/)}
   if(m.opened)length++;
   R.pufferTick(m,s,i/60,1/60,scene);
   if(m.round===2)break
  }
  assert.equal(m.round,2);assert.equal(m.bumps,Number(!dodge));
  assert.deepEqual(damage,dodge?[]:[relaxed?2:4]);
  assert.ok(length>=(relaxed?250:166));assert.ok(length<=(relaxed?254:170))
 }
});
test('刺豚只能用鱼叉断链，漏打的尾链留到下一轮，潮汐之心不能越过救援',()=>{
 const m=R.puffer(),s={x:465,worldY:674,camera:500,rank:3,weapon:3};
 let t=0;
 const tick=()=>R.pufferTick(m,s,t+=.02,.02,{});
 for(let i=0;i<12;i++){tick();assert.equal(R.pufferRelease(m,2),false)}
 for(let i=0;i<160&&!m.opened;i++)tick();
 assert.equal(m.opened,true);assert.match(R.pufferGuide(m,s),/鱼叉/);
 for(const w of [1,3,4])assert.equal(R.pufferRelease(m,w),false);
 assert.ok(R.pufferRelease(m,2));assert.equal(R.pufferRelease(m,2),false);
 for(let i=0;i<340&&(!m.opened||m.round===1);i++)tick();
 assert.equal(m.round,2);assert.equal(m.broken,1);
 for(let j=0;j<2;j++){
  for(let i=0;i<20;i++)tick();
  assert.equal(R.pufferRelease(m,2),true)
 }
 assert.equal(m.hp,0);assert.equal(m.broken,3);assert.equal(m.phase,'free');
 assert.equal(R.pufferRelease(m,2),false);assert.equal(R.release(m,2),false)
});
test('实潜 35 米的尾链与升级、救援和再访分开，空鱼篓也能返港',()=>{
 for(const hz of [20,30,60,90,120])for(const xp of [10,18,33,83])for(const relaxed of [true,false]){
  const g=stage(4),chains=[],released=[];g.xp=xp;
  const d=dive(g,{relaxed,onChain:n=>chains.push(n),onRelease:m=>released.push(m.name)});
  const s=d.state;swim(g,d,'puffer',hz);
  const m=s.beacons.find(m=>!m.big);
  if(s.weapon===3){assert.equal(d.cast(),false);d.switchWeapon();assert.equal(d.cast(),false);d.switchWeapon()}
  assert.equal(s.weapon,2);
  for(let i=0;i<hz*9&&!s.elite;i++){d.cast();d.update(1/hz)}
  assert.equal(m.hp,0);assert.deepEqual(chains,[1,2,3]);assert.deepEqual(released,['刺豚']);
  assert.equal(s.elite,1);assert.equal(s.xp,xp+14);assert.equal(s.boss,0);assert.equal(P.total(s.bag),0);
  P.settle(g,s);assert.equal(g.elite,true);assert.equal(g.rescued,false);
  assert.equal(dive(g).state.beacons.some(m=>!m.big),false)
 }
});
test('巨鱼在场时鱼叉和渔网不误收鱼，声波只在蓄力到点后震开一枚扣',()=>{
 for(const hz of [14,30,60,120]){
  const g=stage(5),hits=[],d=dive(g,{onBuckle:k=>hits.push(k)}),s=d.state;
  d.switchWeapon();d.switchWeapon();assert.equal(s.weapon,2);
  swim(g,d,'giant',hz);assert.match(s.rescueTip,/换声波炮/);
  for(let i=0;i<hz*4&&!s.guard?.opened;i++){d.cast();d.update(1/hz)}
  assert.equal(s.guard.opened,true);assert.equal(d.cast(),false);assert.equal(s.winding,false);
  assert.equal(P.total(s.bag),0);assert.equal(s.guard.broken,0);
  assert.equal(d.switchWeapon(),3);assert.ok(d.cast());assert.equal(s.winding,true);
  assert.equal(d.cast(),false);
  d.update(.56);assert.equal(s.guard.broken,0);assert.equal(s.winding,true);
  d.update(.03);assert.equal(s.guard.broken,1);assert.equal(s.winding,false);
  assert.equal(s.sonic,0);assert.equal(s.guard.opened,false);assert.deepEqual(hits,[1])
 }
});
test('蓄力时暂停、切换渔具、改追鱼或游离射程都会撤掉瞄准',()=>{
 for(const mode of ['pause','switch','mark','distance']){
  const g=stage(5),d=dive(g),s=d.state;
  swim(g,d,'giant',60);
  for(let i=0;i<240&&!s.guard?.opened;i++)d.update(1/60);
  assert.equal(s.guard.opened,true);
  const m=s.guard;
  if(mode==='distance')d.update(1.74,{dx:1});
  assert.equal(d.cast(),true);d.update(.12,{dx:mode==='distance'?1:0});
  assert.ok(s.winding,mode);
  if(mode==='switch')d.switchWeapon();
  if(mode==='mark')d.mark(1);
  if(mode==='pause')d.cancelCharge();
  d.update(.65,{dx:mode==='distance'?1:0});
  assert.equal(s.winding,false);assert.equal(m.broken,0,mode);
  assert.equal(P.total(s.bag),0);assert.equal(s.sonic,0)
 }
});
