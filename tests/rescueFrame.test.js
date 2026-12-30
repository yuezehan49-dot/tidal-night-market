'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),N=require('../navigation'),R=require('../rescue');
global.window={};require('../dive');require('./checkpoints');
function start(options={}){
 const g=TideReview.make(5,P),d=window.createDive({xp:g.xp,zone:'D',elite:g.elite,rescued:g.rescued,
  hasLamp:g.lamp,chest:g.chest,padCamera:true,...options});
 const s=d.state;s.cargo=[];return {g,d,s}
}
function follow(key,hz,relaxed){
 const {g,d,s}=start({relaxed});
 const m=s.beacons.find(m=>m.big===(key==='giant'));let course=key;
 const phases=new Set();
 for(let i=0;i<14*hz;i++){
  const dest=course&&N.points(g,s).find(p=>p.key===course),move=dest&&N.steering(s,dest);
  if(!move)course='';
  d.update(1/hz,{...move,course});assert.ok(Number.isFinite(s.camera));
  if(!['warn','dash','burst','rest'].includes(m.phase))continue;
  phases.add(m.phase);
  const y=m.y-s.camera;
  assert.ok(s.y>=72&&s.y<=237,'潜水员落在可操作区');
  if(!m.big){
   assert.ok(y<=246,'尾链须高于右手按钮');
   if(m.phase==='burst'){
    assert.ok(y+m.radius<273,'尖刺生效时，红圈下缘在按键上方');
    assert.ok(y-m.radius>52,'红圈上缘在提示下方')
   }
  }else if(m.phase==='rest')assert.ok(y-45>53,'可震扣时，绿扣在提示下方');
 }
 assert.deepEqual([...phases],['warn',m.big?'dash':'burst','rest'])
}
for(const key of ['puffer','giant'])test('从木梯直达'+(key==='puffer'?'刺豚，鼓胀范围与尾链可见':'巨鱼，俯冲后锁扣可见')+'，30 至 120 帧及低帧模式',()=>{
 for(const hz of [14,20,30,60,120])for(const relaxed of [true,false])follow(key,hz,relaxed)
});
test('下潜中开关摇杆会改变取景，保持水深、氧气、站位与战况',()=>{
 const a=start({rescuePractice:'puffer'}),b=start({rescuePractice:'puffer',padCamera:false});
 for(const padCamera of [false,true,false]){
  for(let i=0;i<60;i++){a.d.update(1/60,{padCamera});b.d.update(1/60,{})}
  const stats=({s})=>[s.depth,s.oxygen,s.worldY,s.x,s.guard.phase,s.guard.bumps];
  assert.deepEqual(stats(a),stats(b));
  assert.equal(a.s.camera===b.s.camera,!padCamera)
 }
});
test('追鱼、抛网、打捞、其他海域、等级不足和已获救的巨鱼不抢镜',()=>{
 const p=R.puffer(),m=R.giant(),s={zone:'D',x:p.x,worldY:p.y,rank:3,guard:p},both=[p,m];
 const base=s.worldY-177;assert.notEqual(R.frame(s,both),base);
 for(const changed of [{mark:{}},{hand:{}},{chestNear:true},{lampNear:true},{zone:'B'},{zone:'C'},{rank:1}]){
  assert.equal(R.frame({...s,...changed},both,'puffer'),base)
 }
 p.hp=0;assert.equal(R.frame(s,both,'puffer'),base);
 m.phase='warn';assert.ok(Number.isFinite(R.frame({...s,x:m.x,worldY:m.y,guard:m},both)));
 m.hp=0;assert.equal(R.frame({...s,x:m.x,worldY:m.y,guard:m},both,'giant'),m.y-177)
});

test('潜点图和直接点刺豚都停在尖刺外，触屏四轮后仍能看清红圈和尾链',()=>{
 for(const tap of [false,true])for(const hz of [14,20,30,60,120])for(const stamp of [false,true]){
  for(let i=0;i<40;i++){
   const x=Math.min(612,524+228*Math.cos(i*Math.PI/20)),y=795+175*Math.sin(i*Math.PI/20);
   if(Math.hypot(x-524,y-795)<=R.pufferStop)continue;
   const {g,d,s}=start({xp:34,rescuePractice:'puffer',hasLamp:true,chest:true,stamp});
   Object.assign(s,{x,worldY:y,camera:y-177});
   const m=s.beacons.find(e=>!e.big);
   let course=!tap,rests=0;
   for(let frame=0;frame<26*hz;frame++){
    const p=course&&N.points(g,s).find(o=>o.key==='puffer');
    const move=p&&N.steering(s,p);
    if(!move)course=false;
    const target=tap&&frame===0?{x:m.x,y:m.y-s.camera}:null;
    d.update(1/hz,{...move,course:course?'puffer':'',target});
    if(m.phase==='burst'){
     const screen=m.y-s.camera;
     assert.ok(screen-m.radius>52&&screen+m.radius<273,'红圈在上下操作区之间')
    }
    if(m.phase!=='rest'||rests===m.round)continue;
    assert.equal(s.guard,m);assert.ok(m.opened);rests=m.round;
    if(rests===4)break
   }
   assert.equal(rests,4);assert.equal(m.bumps,0);assert.equal(m.hp,3);assert.equal(s.xp,34)
  }
 }
});
test('在刺豚身边点目标不会替人闪避，自己靠近仍会被刺中',()=>{
 const {g,d,s}=start({xp:34,rescuePractice:'puffer'});
 const m=s.beacons.find(o=>!o.big),p=N.points(g,s).find(o=>o.key==='puffer');
 assert.equal(R.approach(s,m),null);assert.equal(N.steering(s,p),null);
 d.update(2.72,{target:{x:m.x,y:m.y-s.camera}});
 assert.equal(m.bumps,1);assert.equal(m.hp,3)
});
