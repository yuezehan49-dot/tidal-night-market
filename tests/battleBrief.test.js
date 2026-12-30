'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const B=require('../boss'),D=require('../dodgeCoach'),Q=require('../battleBrief');
const Dr=require('../drills'),P=require('../model'),Pace=require('../pace');
require('./checkpoints');
function stagePlay(stage,{tank=false,elite=false,relaxed=false,fps=60,idle=0,run=null,onLastHit=null,onClear=null}={}){
 const b=B.createTideBattle({stage,tank,elite,relaxed,review:true,onLastHit,onClear}),s=b.state;
 for(let n=0;n<fps*38&&s.status!=='done';n++){
  const first=s.targets.find(t=>t.hp);
  const x=stage===0?(s.targets[0].hp?230:410):stage===1?(s.trapped?464:first?.x||320):(s.wave%2?413:320);
  const y=s.trapped?268:196;
  if(b.fire()&&run)Pace.watch(run.reel,s);
  b.update(1/fps,n<idle*fps?{}:{target:{x,y}});
  if(run&&run.phase==='fighting')Pace.watch(run.reel,s)
 }
 return b
}
test('只有通过的战斗能进入小结，未开战、战斗中和耗尽护甲不生成胜利数据',()=>{
 const b=B.createTideBattle({stage:0,review:true});
 a.equal(Q.cleared(null),null);a.equal(Q.cleared(b),null);
 b.update(2.13);a.equal(Q.cleared(b),null);b.update(60);a.equal(Q.cleared(b),null)
});
test('射程外与护板只记一类，冷却与网内不会算发射',()=>{
 const b=B.createTideBattle({stage:2});
 b.update(.82,{target:{x:558,y:274}});b.fire();b.fire();
 a.equal(b.state.blocked,1);a.equal(b.state.outOfRange,1);
 b.update(.5,{target:{x:344,y:180}});b.fire();b.fire();
 a.equal(b.state.blocked,2);a.equal(b.state.outOfRange,1);
 const cage=B.createTideBattle({stage:1});
 for(let i=0;i<30;i++){cage.fire();cage.update(.11)}
 a.equal(cage.state.blocked+cage.state.hits,0);a.equal(cage.state.firstHitAt,null)
});
test('三阶段过关数据可由每次发射和逐格扣甲独立核对，速度与配置无关',()=>{
 for(const stage of [0,1,2])for(const fps of [15,24,30,60,90,120])for(const tank of [false,true])
 for(const relaxed of [false,true])for(const elite of [false,true]){
  const b=stagePlay(stage,{fps,tank,relaxed,elite}),s=b.state,q=Q.cleared(b);
  a.ok(q);a.equal(q.stage,stage);a.equal(q.total,q.hits+q.outOfRange+q.closed);
  a.equal(q.hits,[14,15,18][stage]);a.equal(q.hp,s.hp);a.equal(q.maxHp,s.maxHp);
  a.equal(q.groups.reduce((sum,row)=>sum+row.loss,0),s.maxHp-s.hp);
  a.equal(q.groups.reduce((sum,row)=>sum+row.count,0),s.hitsTaken);
  a.equal(!!q.review,!!s.hitsTaken);
  if(stage===0)a.equal(q.extra.includes('刺豚'),elite);
  if(stage===1)a.ok(q.extra.includes('钻出网口'));
  if(stage===2){a.equal(s.openings,3);a.ok(q.closed>0);a.equal(q.extra,'散热 3 次 · 击穿 3 层')}
  else a.equal(q.closed,0)
 }
});
test('过关小结按来源归组，回练从同一来源首次受击开始',()=>{
 const b=stagePlay(0,{idle:8.1}),q=Q.cleared(b);
 a.equal(q.groups[0].name,'中闸黑水');a.ok(q.groups[0].count>=2);
 const snapshot=structuredClone(b.state);
 for(const group of q.groups){
  const w=D.open(q.review);w.select(group.index);
  a.equal(w.r.note.name,group.name);
  a.equal(group.index,b.impacts.findIndex(c=>D.describe(c).name===group.name));
  w.prepare();w.toggle();for(let i=0;i<840&&w.tick(1/60);i++){}
  a.equal(w.r.mode,'lost')
 }
 a.deepEqual(b.state,snapshot)
});
test('三阶段的片段、建议与小结均不入档，反复训练不会重新盖章或修改航迹',()=>{
 const game=TideReview.make(10,P),run=Dr.start(game,0),rows=[];
 let settled=0,result;
 for(const stage of [0,1,2]){
  a.equal(run.stage,stage);a.ok(Dr.launch(run));
  let b;
  // 从同一局收集航迹。结算时读取回调后的状态，不让回看参与任何结算。
  b=stagePlay(stage,{idle:[2.1,4,0][stage],run});
  result=Dr.settle(game,run,b.state);a.ok(result);
  settled++;rows.push(Q.cleared(b));
  if(!result.done)a.ok(Dr.next(run))
 }
 a.equal(settled,3);a.ok(result.done);a.equal(run.parts.length,3);a.ok(run.parts.every(Boolean));
 a.equal(rows[0].groups[0].name,'中闸黑水');a.equal(rows[1].groups[0].name,'下沉的废铁箱');
 a.equal(rows[2].review,null);
 const before=JSON.stringify(game);
 for(const i of [1,0,1,0]){
  const w=D.open(rows[i].review);a.equal(w.current().s.stage,i);w.prepare();
  const {point}=w.r;a.ok(w.aim(point.x,point.y));
  for(let j=0;j<720&&w.tick(1/60);j++){}
  a.equal(w.r.mode,'won');a.equal(Dr.settle(game,run,w.current().s),null)
 }
 a.equal(JSON.stringify(game),before);a.doesNotMatch(before,/"(impacts|groups|advice|clears|outOfRange|firstHitAt)"/);
 a.equal(P.readProgress(JSON.parse(before)).drills.standard[0].count,1);
 a.deepEqual(result.best.route,run.parts)
});
test('击穿一层后先等红灯锁定才横移，锁定倒计时与散热倒计时分开',()=>{
 const b=B.createTideBattle({stage:2,review:true}),s=b.state;
 b.update(2.23,{target:{x:415,y:190}});
 for(let i=0;i<6;i++){a.ok(b.fire());b.update(.3)}
 a.equal(s.hp,6);a.equal(s.remaining,12);a.match(s.hint,/等红灯亮再横移.*秒后锁定/);
 b.update(5.06-s.time);
 a.equal(s.wave,2);a.match(s.alert,/黑水还有/);a.doesNotMatch(s.hint,/秒后锁定/);
 b.update(2.2,{target:{x:320,y:190}});
 a.equal(s.hp,6);a.ok(s.open);a.match(s.hint,/已瞄准/);a.ok(b.fire())
});

test('最后一击立即写胜利，过场仍等爆破结束，三关与不同帧率都只触发一次',()=>{
 for(const fps of [24,60,120])for(const stage of [0,1,2]){
  const events=[],b=stagePlay(stage,{fps,onLastHit:k=>events.push(['last',k]),onClear:k=>events.push(['done',k])});
  b.fire();b.update(12);
  a.deepEqual(events,[['last',stage],['done',stage]]);
  a.ok(b.state.time-b.state.clearedAt>=.84-1e-7)
 }
 const broken=[];
 for(let stage=0;stage<3;stage++){
  const b=B.createTideBattle({stage,onLastHit:i=>broken.push(i)});
  b.update(30);a.deepEqual(broken,[])
 }
});
test('重读击破后的画面不会攻击、扣甲、生成演练奖牌或新的战斗小结',()=>{
 for(let stage=0;stage<3;stage++)for(const elite of [true,false]){
  const back=B.battleBackdrop(stage,elite),s=structuredClone(back.state);a.equal(s.status,'done');
  a.ok(s.targets.every(t=>!t.hp));a.equal(s.remaining,0);a.equal(s.trapped,false);
  a.equal(back.fire(),false);back.update(20);a.deepEqual(back.state,s);
  a.equal(Q.cleared(back),null)
 }
});
