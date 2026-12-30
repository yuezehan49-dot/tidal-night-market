'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const Store=require('../archives'),Y=require('../revival'),H=require('./revivalFixture');
const P=require('../model'),Q=require('../rush'),T=require('../rushResume'),C=require('../counter'),M=require('../passage'),R=require('../regulars'),V=require('../visitors');
require('./checkpoints');
const base=i=>P.readProgress(TideReview.make(i,P)),read=g=>P.readProgress(JSON.parse(JSON.stringify(g)));

function begin(g,opts={}){
 const game=Q.create(g,P,opts);a.ok(game);
 return {g,game,anchor:T.start(g,game.state,!opts.pool||opts.pool===g.stock)}
}
function mark({g,game,anchor}){
 return {...M.at('doubleStove'),spot:{zone:'market',x:g.x,floor:''},shift:T.capture(anchor,game.state)}
}
function reopen(play){
 const before=structuredClone(play.g),old=structuredClone(play.game.state),p=mark(play);
 const v=read({...play.g,passage:p});a.deepEqual(v.passage,p);
 a.ok(Store.describe(v).includes(T.label(p.shift)));
 const {game}=T.resume(v.passage.shift,v,P);
 if(!old.ended){
  a.ok(game.state.paused);const frozen=structuredClone(game.state);
  game.update(90);a.equal(game.use(0),null);a.equal(game.season(1),false);
  a.deepEqual(game.state,frozen);game.pause(false)
 }
 a.deepEqual(game.state,{...old,paused:false});
 v.passage=null;a.deepEqual(v,read(before));a.deepEqual(play.g,before);
 Object.assign(play,{g:v,game,anchor:p.shift})
}
function light(play,i,match=true){
 const s=play.game.state.stoves[i];a.ok(s);
 if((s.order.fav===s.taste)!==match)a.ok(play.game.season(i));
 a.equal(play.game.use(i).type,'started')
}
function queued(n=3){
 const g=base(10);a.ok(Q.reserve(g,P,Array.from({length:n},(_,i)=>({dish:i,fish:i}))));
 return g
}
test('备货单右锅先出，左锅等火，连桌、小票和余单经多次关页后次序仍对',()=>{
 for(const relaxed of [false,true]){
  const play=begin(queued(),{scheduled:true,relaxed}),pace=play.game.state.pace;
  reopen(play);light(play,0);light(play,1);reopen(play);play.game.update(2.81*pace);
  const first=play.game.use(1);a.equal(first.earned+first.tip,60);play.game.pause(true);reopen(play);
  a.deepEqual(play.g.rush.queue.map(e=>e.guest),[0,4]);
  a.equal(play.game.state.stoves[1].order.id,3);
  a.ok(Math.abs(Q.signals(play.game.state,0).pair-1.6*pace)<1e-8);
  play.game.update(.21*pace);reopen(play);a.ok(play.game.use(0).pair);a.equal(play.game.state.earned,119);
  reopen(play);a.deepEqual(play.g.rush.queue.map(e=>e.guest),[4]);
  light(play,1);play.game.update(4*pace);reopen(play);a.ok(play.game.use(1).good);
  a.equal(T.label(mark(play).shift),'按单开火 · 收摊');
  reopen(play);reopen(play);a.equal(play.g.rush.queue,undefined);
  a.deepEqual(play.game.state.receipts.map(b=>b.order.id),[2,1,3]);
  a.equal(play.game.state.earned,203);a.equal(play.g.coins,343);
  a.deepEqual(play.g.stock,[7,5,3,2]);a.equal(play.g.rush.completed,1);
  a.deepEqual(play.g.rush.menu,[0,1,2]);a.equal(play.game.use(1),null)
 }
});
test('备货单只剩一桌也能续，同一灶在收钱瞬间开下一锅不会串客',()=>{
 const p=begin(queued(1),{scheduled:true});light(p,0);reopen(p);p.game.update(3);p.game.use(0);
 reopen(p);a.ok(p.game.state.ended);a.equal(p.g.rush.completed,0);a.equal(p.g.rush.queue,undefined);
 const q=begin(queued(),{scheduled:true});
 light(q,1);q.game.update(3);q.game.use(1);light(q,1);reopen(q);q.game.update(4);q.game.use(1);
 reopen(q);a.deepEqual(q.g.rush.queue,[{guest:0,dish:0,fish:0}]);a.equal(q.game.state.pairs,0)
});
test('自排余鱼、普通余鱼、全部可用分别保留，开火前换味或错过绿区不会重算',()=>{
 for(const all of [false,true])for(const custom of [false,true]){
  const g=queued();g.stock=[2,2,1,1];
  const pool=all?g.stock:C.pantry(g).extra;
  const p=begin(g,custom?{pool,dishes:[0,3,1]}:{pool,count:3});
  const {stock,rush}=structuredClone(g);
  p.game.season(1);reopen(p);a.equal(p.anchor.menu.all,all);a.equal(p.game.state.stoves[1].taste,'spicy');
  light(p,0,false);p.game.update(p.game.state.stoves[0].order.seconds*.78);reopen(p);
  a.deepEqual(p.g.stock,stock);a.deepEqual(p.g.rush,rush);a.equal(Q.signals(p.game.state,0).stage,'late');
  const b=p.game.use(0);a.equal(b.quality,2);a.equal(b.matched,false);a.equal(b.tip,0);reopen(p);
  a.deepEqual(p.g.rush.queue,rush.queue);a.equal(p.g.rush.menu,undefined);
  const prev=structuredClone(p.g);p.game.close();p.game.update(10);a.deepEqual(p.g,prev)
 }
});
// 与不中断的一班逐单比较，读回后继续在新实例上做下一锅。
function playAll(g,opts,reload){
 const p=begin(g,opts),before=g.coins;
 if(reload)reopen(p);
 while(!p.game.state.ended){
  const {stoves,pace}=p.game.state,ids=[1,0].filter(k=>stoves[k]);
  a.ok(ids.length);const seconds=ids.map(k=>stoves[k].order.seconds);
  ids.forEach(k=>light(p,k));if(reload)reopen(p);
  p.game.update((Math.max(...seconds)*.54+Math.min(...seconds)*.76)/2*pace);
  if(reload)reopen(p);
  for(const k of ids){
   a.ok(p.game.use(k)?.good);if(reload)reopen(p)
  }
 }
 a.equal(p.g.coins-before,p.game.state.earned);
 return {v:read(p.g),s:p.game.state}
}
test('熟客预约、赏钱、双锅小费、阿涛卸鱼与不中断的同一班逐项相同',()=>{
 const g=base(10);g.stock=[7,1,1,1];g.soup='spicy';g.ginger=true;
 for(let i=0;i<5;i++)a.ok(R.serve(g,P,i,0,0,3,R.patrons[i].fav));
 P.sleep(g);g.crew=true;P.dispatchCrew(g);a.ok(g.crewAway);
 for(const relaxed of [true,false]){
  const opts={seats:[4,0,2,1,3],relaxed};
  const x=playAll(read(g),opts,true);a.deepEqual(x,playAll(read(g),opts,false));
  a.equal(x.s.loyal,50);a.equal(x.s.pairs,2);a.equal(x.s.tips,42);
  a.equal(x.s.receipts.filter(b=>b.stock.delivered).length,1);
  a.equal(x.v.crewCount,g.crewCount+3)
 }
});
test('满月两班游客逐桌存读、补菜和船票加价与整班操作一致',()=>{
 const g=H.get();Y.join(g);Y.festival(g);g.stock=[38,20,0,14];
 for(const wave of [0,1]){
  const tour=V.recommend(g,P,wave).ticket;a.equal(tour.swap.length,1);
  const opts={tour,relaxed:!!wave};
  const x=playAll(read(g),opts,true);a.deepEqual(x,playAll(read(g),opts,false));
  a.equal(x.s.orders.find(o=>o.slot===tour.swap[0]).dish,0);
  a.equal(x.v.visitors.today.length,6);a.equal(x.v.visitors.bonus,x.s.receipts.reduce((m,b)=>m+b.bonus,0));
  a.equal(x.s.pairs,3);a.equal(x.v.visitors.waves,1)
 }
});
test('两档火力五道评分边界，真实间隔超过一天后继续也不损失压线星数',()=>{
 for(const relaxed of [true,false])for(const heat of [.12,.34,.54,.76,.92]){
  const p=begin(base(10),{dishes:[0,1],relaxed});p.game.update(86401.125);light(p,0);
  p.game.update(heat*5.5*p.game.state.pace);reopen(p);
  a.equal(p.game.use(0).quality,Q.quality(heat));reopen(p)
 }
});
test('伪造收入、改动鱼数、换菜单、丢锅、无效时间、冲突对白和火候单练不能塞入营业存档',()=>{
 const p=begin(queued(),{scheduled:true});light(p,0);light(p,1);p.game.update(2.91);a.ok(p.game.use(1));
 const data={...p.g,passage:mark(p)},before=structuredClone(data);read(data);
 for(const damage of [
  (b,g)=>g.coins++,(b,g)=>g.stock[2]++,(b,g)=>g.rush.tips++,b=>b.base.period='closed',
  b=>b.base.day++,b=>b.base.rush.queue[1].dish=0,b=>b.base.coins++,b=>b.menu.kind='trial',
  b=>b.paid[0].at=9,b=>b.paid[0].opened=2.9,b=>b.paid[0].pot=0,b=>b.paid[0].earned=100,
  b=>b.paid.push(b.paid[0]),b=>b.pans[1]=null,b=>b.pans[1].taste='salt',b=>b.pans[0].opened=-4,
  b=>b.time=-1,b=>b.time='3',b=>b.base.ledger={day:0},b=>b.paid=[],
  (b,g)=>g.pending=['3.4'],(b,g)=>delete g.passage.spot,(b,g)=>g.passage.spot.floor='up',
  (b,g)=>g.passage.page=2,(b,g)=>g.passage.step='opening'
 ]){
  const v=structuredClone(data);damage(v.passage.shift,v);a.throws(()=>read(v),TypeError,String(damage))
 }
 a.deepEqual(data,before);
 const trial=Q.practice(P,p.game.state.orders);a.ok(trial);a.throws(()=>T.start(p.g,trial.state),TypeError)
});
