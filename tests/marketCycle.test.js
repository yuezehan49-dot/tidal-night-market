'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),C=require('../marketCycle'),L=require('../ledger'),E=require('./entry');
const R=require('../rush'),W=require('../patience'),Y=require('../rushResume'),M=require('../passage'),B=require('../counter');
const Book=require('../mealReceipt'),Week=require('../harborWeek'),Sea=require('../coast'),Schools=require('../shoals');
function sample(){
 const g=E.at('#play=H10',P).record;a.ok(C.begin(g));return g
}
function main(g,day=g.day,rate=1,qty=3,dish=C.forecast(g,day).fish){
 const p={day,rate,qty,dish};a.ok(C.plan(g,P,day,p));return p
}
const read=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
function pay(game,k){
 const pan=game.state.stoves[k];
 if(pan.taste!==pan.order.fav)game.season(k);
 a.equal(game.use(k).type,'started');game.update(pan.order.seconds*.65*game.state.pace);
 return game.use(k)
}
test('预报 · 旧版不补造计划，首桌前不开经营项，中断双灶按原规则恢复',()=>{
 const old=P.newGame();a.ok(!C.begin(old));a.ok(!old.tide);a.deepEqual(read(old),old);
 for(const card of E.list(P)){
  const g=E.at(card.hash,P).record;
  const saved=structuredClone(g);a.ok(!g.tide);
  if(g.passage?.step==='doubleStove')a.ok(!C.begin(g));
  const first=read(g);a.deepEqual(first,saved);
  if(C.begin(first)){a.ok(!C.begin(first));a.deepEqual(read(first),first)}
 }
});
test('预报 · 七日页只推演副本，明日鱼情、客流和库存派送与过夜相同',()=>{
 const g=sample();main(g,g.day+1,0,4);
 const prior=structuredClone(g),pages=Week.forecast(g);a.deepEqual(g,prior);
 for(const page of pages){
  a.deepEqual(page.market,C.forecast(g));a.equal(W.seats(g),page.market.seats);
  a.equal(P.total(g.stock),page.stock);
  a.deepEqual(read(g),g);P.sleep(g)
 }
 a.ok(!C.intended(g));a.ok(!g.tide.next)
});
test('预报 · 旧街桥桩三尾增量出生在公布水层，其他海域与教程不改，未捕前不加库存',()=>{
 const g=sample(),old=structuredClone(g);delete old.tide;
 const kinds=new Set();
 for(let i=0;i<25;i++){
  const {fish,layer}=C.forecast(g),[lo,hi]=layer.match(/\d+/g).map(Number);kinds.add(fish);
  const guide=C.shoals(g),rows=Sea.survey(g,'D');
  a.deepEqual(rows.shoals.slice(-3),guide);
  for(const [id,,y] of guide){a.equal(id,fish);a.ok(Schools.depth(y)>=lo&&Schools.depth(y)<=hi)}
  a.equal(Schools.stock('D',rows).length-Schools.stock('D',Sea.survey(old,'D')).length,3);
  for(const key of ['B','C'])a.deepEqual(Sea.survey(g,key),Sea.survey(old,key));
  a.deepEqual(g.stock,old.stock);P.sleep(g);P.sleep(old)
 }
 a.equal(kinds.size,4)
});
test('预报 · 未留给订单的鱼才算可用，明晚主打可以撤回，点单不花钱不扣鱼',()=>{
 const g=sample(),before=structuredClone(g);let p=main(g,g.day+1,1,6,1);
 const t=C.prep(g,p,B.pantry(g).extra);
 a.equal(t.free,g.stock[1]-1);a.equal(t.needs,1);a.equal(t.target,5);
 p=main(g,g.day+1,1,5,2);const next=C.prep(g,p,B.pantry(g).extra);
 a.equal(next.missing,4);a.equal(next.free,1);
 a.ok(C.plan(g,P,g.day+1,null));a.deepEqual(g,before)
});
test('预报 · 三种价位作用到真实报价、自动排队桌数和散客首菜，备货不足不占预留',()=>{
 const g=sample();P.sleep(g);
 const base=P.menuPrice(g,1),seats=[],prices=[];
 for(const rate of [0,1,2]){
  main(g,g.day,rate,3,1);
  const count=W.seats(g),plan=R.plan(g,P,6,B.pantry(g).extra);
  seats.push(count);prices.push(P.menuPrice(g,1)-base);
  a.equal(plan.length,count);a.equal(R.create(g,P).state.orders.length,count);
  for(const o of plan.slice(0,3)){a.equal(o.dish,1);a.equal(o.fish,1)}
  a.ok(W.offers(g,6).every(n=>n<=count));a.deepEqual(W.offers(g,1),[]);
  a.equal(R.plan(g,P,6,[4,0,0,0]).some(o=>o.dish===1),false)
 }
 a.deepEqual(seats,[6,5,3]);a.deepEqual(prices,[-4,0,12])
});
test('预报 · 同一道主打限量，未入账前可改，卖过一盘锁当天，过夜重置',()=>{
 const g=sample(),base=P.menuPrice(g,0);
 main(g,g.day,0,2,0);const p=main(g,g.day+1,2,4,3);
 a.equal(P.menuPrice(g,0),base-4);
 const plan=R.compose(g,P,[0,0,0]);a.equal(plan.price,base*3-8);
 for(const i of [0,1,2]){
  const price=P.menuPrice(g,0);
  const meal=P.serve(g,0,0,3,'spicy','spicy');
  a.equal(meal.quote.base,price);a.equal(price,base-(i===2?0:4));
  const slip=Book.single(meal,{dish:0,fish:0});a.equal(slip.summary.amount,meal.earned);a.equal(slip.summary.money.tide,i===2?0:-4);
  a.ok(!C.plan(g,P,g.day,null));a.deepEqual(read(g),g)
 }
 P.sleep(g);a.deepEqual(C.intended(g),p);a.ok(!C.locked(g));a.equal(C.left(g,3),3);
 P.sleep(g);a.equal(C.intended(g),null)
});
test('预报 · 当季菜奖励与精选叠加，练手不收钱，中途重开双灶不重复结账',()=>{
 let g=sample();main(g,g.day,2,3);
 const first=g.coins;
 let game=R.create(g,P),anchor=Y.start(g,game.state,true);
 const preview=R.practice(P,game.state.orders);pay(preview,0);a.equal(first,g.coins);
 for(let j=0;j<4;j++){
  const item=pay(game,j%2);
  if(j<3)a.equal(item.quote.pricing.tide,18);
  if(game.state.ended)break;
  const mark={...M.at('doubleStove'),spot:{zone:'market',x:g.x,floor:''},shift:Y.capture(anchor,game.state)};
  const next=read({...g,passage:mark});a.equal(next.coins,g.coins);
  game=Y.resume(next.passage.shift,next,P).game;game.pause(false);
  anchor=mark.shift;next.passage=null;g=next
 }
 const slip=Book.shift(game.state);
 a.equal(slip.summary.money.tide,54);a.equal(slip.summary.amount,g.coins-first);
 a.equal(L.report(g)[0].money.meal,slip.summary.ledger.meal)
});
test('预报 · 只有今明两晚可排，拒绝越界餐量、错日、非法价位与夹带余额',()=>{
 const g=sample(),p=main(g);
 a.ok(!C.plan(g,P,g.day+2,{...p,day:g.day+2}));
 for(const bad of [{dish:-1},{qty:0},{qty:7},{rate:1.2},{rate:3},{dish:6},{day:g.day+1},{cash:4}]){
  a.throws(()=>read({...g,tide:{...g.tide,today:{...p,...bad}}}),TypeError)
 }
 for(const bad of [{start:g.day+1},{seed:2**32},{next:p},{balance:3}])a.throws(()=>read({...g,tide:{...g.tide,...bad}}),TypeError)
});
test('预报 · 旧街鱼群注明来源并依实际出航日切换，外海不承接旧街提示',()=>{
 const g=sample(),note=(v,zone='D')=>Sea.fishNote(v,Sea.forecast(v,zone),P.fish);
 const tide=day=>'潮汐 '+P.fish[C.forecast(g,day).fish]+' +3';
 a.equal(note(g),tide(g.day));
 g.neighbors.choices['4A']={pick:0,day:g.day-1};
 a.equal(note(g),tide(g.day)+' · 街坊指点鱼群');
 const legacy={...g};delete legacy.tide;
 a.equal(note(legacy),'街坊指点鱼群');
 a.equal(note(g,'B'),'');
 const next={...g,heart:false,period:'night',waste:[],lampsAt:g.day-1};
 a.equal(note(next),'浅层银鳞减少 · '+tide(g.day+1));
 a.equal(Sea.forecast(next,'D').water.shoals.length,3)
});
