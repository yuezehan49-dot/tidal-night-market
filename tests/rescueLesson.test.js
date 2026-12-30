'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
require('../dive');
const R=require('../rescueLesson'),P=require('../model');
require('./checkpoints');
const play=(q,dt,delay)=>{
 let acted=0;
 for(let i=0;i<90/dt&&!q.result;i++){
  if(q.m.phase==='warn'&&q.m.timer>=delay&&q.m.round!==acted){
   assert.ok(q.follow());acted=q.m.round
  }
  q.tick(dt,{held:true})
 }
 return q.result
};
test('刺豚和巨鱼练习共用实战窗口，128 种速度、帧率和反应延迟均能零碰撞通关',()=>{
 for(const id of R.valid)for(const slow of [false,true])for(const relaxed of [false,true])
 for(const dt of [.075,1/30,1/60,1/144])for(const delay of [0,.10,.25,.42]){
  const q=R.create(id,{slow,relaxed}),big=id==='giant';
  assert.equal(q.s.depth,big?44:35);assert.equal(q.s.beacons.length,1);
  assert.equal(q.s.weapon,big?3:2);assert.equal(q.canFire(),false);
  const r=play(q,dt,delay);
  assert.ok(r.win);assert.equal(r.bumps,0);assert.equal(r.missed,0);assert.equal(r.hits,3);
  assert.equal(r.shots,3);assert.equal(r.rounds,big?3:1);assert.ok(r.air>80);
  assert.equal(q.fire(),false);assert.equal(q.follow(),false)
 }
});
test('暂停、半速和错用渔具不会推进击破。练习触摸也走正常游动',()=>{
 const q=R.create('giant');q.speed();q.tick(1);
 assert.equal(q.m.phase,'warn');assert.ok(Math.abs(q.time-.5)<.00001);
 const p=q.waypoint();
 assert.ok(R.gap(p,q.m)>70);assert.ok(q.point(p.x,p.y-q.s.camera));
 q.change();q.change();assert.equal(q.s.weapon,2);
 q.tick(4);assert.equal(q.s.weapon,2);assert.equal(q.m.phase,'rest');assert.equal(q.fire(),false);
 assert.match(q.hint(),/声波炮/);assert.equal(q.change(),3);assert.equal(q.fire(),true);assert.equal(q.s.winding,true);
 q.tick(.34);q.pause(true);const before=JSON.stringify(q.s);
 q.tick(7,{held:true,dx:1,dy:-1});q.point(310,199);q.change();assert.equal(q.fire(),false);
 assert.equal(before,JSON.stringify(q.s));
 q.pause(false);q.tick(1);assert.equal(q.m.broken,1);assert.equal(q.m.bumps,0)
});
test('在正式潜水暂停时单独练习，训练的得分、失误和经验不回写',()=>{
 const g=TideReview.make(5,P),d=createDive({xp:g.xp,chest:g.chest,hasLamp:g.lamp,capacity:P.capacity(g)});
 d.update(2.1,{dy:1});
 const before=JSON.stringify([g,d.state,d.survey()]);
 const q=R.create('puffer');q.coach();q.tick(2.75);assert.equal(q.assisted,false);assert.equal(q.follow(),false);
 assert.equal(q.m.bumps,1);assert.ok(q.s.oxygen<95);
 q.tick(3.4);assert.ok(q.m.round>=2);
 q.tick(100);assert.equal(q.result.win,false);assert.equal(q.result.air,0);assert.ok(q.result.missed>0);
 assert.equal(JSON.stringify([g,d.state,d.survey()]),before);
 assert.equal(R.create('boss'),null);assert.equal(R.create('giant',{make:null}),null)
});
const N=require('../navigation');
function sim(id,x,y,dt=1/30,delay=.31,relaxed=false){
 const giant=id==='giant';
 const d=createDive({zone:'D',level:0,xp:giant?32:14,elite:giant,rescued:!giant,chest:true,hasLamp:true,relaxed});
 const s=d.state,m=s.beacons[0];s.x=x;s.worldY=y;
 let course='',acted=0,late=false,marker;
 for(let t=0;t<33&&m.hp;t+=dt){
  const p=R.live(s,course,true);
  if(p&&p.round>acted&&m.timer>=delay){course='dodge';marker=p;acted=m.round}
  const moving=!m.round?N.steering(s,{x:m.x,y:m.y,range:79}):course==='dodge'&&p&&N.steering(s,p);if(!moving)course='';
  if(m.opened&&!s.winding&&!s.cooldown&&s.guard===m)d.cast();
  d.update(dt,{stop:true,...(moving||{})});
  if(m.bumps||m.round>(giant?3:1)){late=true;break}
 }
 return {ok:!late&&m.hp===0,round:m.round,bumps:m.bumps,hit:m.broken,marker,x:s.x,y:s.worldY}
}

test('正式下潜启用光圈，近身与从各个方向接近都能安全游开并保留出招距离',()=>{
 let count=0;
 for(const id of ['puffer','giant'])for(const r of [0,76,131,216])for(let i=0;i<(r?24:1);i++){
  const a=i*Math.PI/12,g=id==='giant',x=Math.min(612,(g?308:524)+r*Math.cos(a)),y=Math.min(1056,(g?984:795)+r*Math.sin(a));
  for(const [dt,delay,relaxed] of [[.075,.47,false],[.0167,.31,true]]){
   const trial=sim(id,x,y,dt,delay,relaxed);count++;
   assert.ok(trial.ok,JSON.stringify({id,x,y,dt,delay,trial}));
   assert.equal(trial.round,g?3:1);assert.equal(trial.hit,3)
  }
 }
 assert.equal(count,292)
});
test('实战光圈默认关闭，不抢渔具、追踪和其他潜点，单轮落点固定，触摸点跟随镜头',()=>{
 const q=R.create('giant');q.tick(.7);const {s,m}=q;
 assert.equal(R.live(s),null);assert.equal(R.live(s,'giant'),null);
 assert.equal(R.live(s,'puffer',true),null);assert.equal(R.live(s,'pier',true),null);
 for(const changes of [{zone:'C'},{hand:{}},{mark:{}},{winding:true},{charging:true},{entering:1},{guard:null}]){
  assert.equal(R.live({...s,...changes},'',true),null)
 }
 const p=R.live(s,'giant',true);assert.ok(p);
 assert.ok(R.gap(p,m)>=78);
 const pos=R.screen(s,p);assert.ok(R.onRing(s,p,pos.x,pos.y));
 assert.ok(!R.onRing(s,p,pos.x+26,pos.y));assert.ok(!R.onRing(s,null,pos.x,pos.y));
 q.tick(.76,{dx:0,dy:-1});assert.equal(R.live(s,'dodge',true),p);
 const later=R.screen(s,p);assert.ok(R.onRing(s,p,later.x,later.y));assert.notEqual(pos.y,later.y);
 q.tick(1.65);assert.equal(R.live(s,'',true),null)
});
