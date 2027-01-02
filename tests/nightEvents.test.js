'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),N=require('../nightEvents'),C=require('../marketCycle'),E=require('./entry');
const R=require('../rush'),B=require('../mealReceipt'),Y=require('../rushResume'),M=require('../passage'),L=require('../ledger');
const Neighbors=require('../neighbors'),Wait=require('../patience');
const read=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
const scene=id=>E.coast('#tune='+id,P).record;
test('临时事件 · 开张后三晚平静，随后每 3–5 晚一次，三种都会遇到',()=>{
 for(let seed=0;seed<93;seed++){
  const g={day:4,shop:true,served:3,tide:{start:4,seed}};
  let last=0,type;const names=new Set();
  for(let day=4;day<244;day++){
   const e=N.night(g,day);
   if(day<=6)a.equal(e,null);
   if(!e)continue;
   if(last){a.ok(day-last>=3&&day-last<=5);a.notEqual(type,e.id)}
   last=day;type=e.id;names.add(type)
  }
  a.equal(names.size,3)
 }
});
test('临时事件 · 预览、不回答与读档不改变选项和库存，过夜后清掉应对',()=>{
 for(const e of N.entries){
  const g=scene(e.id),before=structuredClone(g);
  const ticket=N.pending(g);a.equal(ticket.id,e.id);
  a.deepEqual(N.pending(read(g)),ticket);a.deepEqual(g,before);
  a.equal(N.respond(g,{...ticket,day:ticket.day+1},0),false);a.ok(!N.respond(g,ticket,2));
  a.ok(N.respond(g,ticket,1));a.equal(N.pending(g),null);a.ok(!N.respond(g,ticket,0));
  a.deepEqual(g.stock,before.stock);a.equal(g.coins,before.coins);
  const saved=read(g);a.deepEqual(saved,g);a.deepEqual(N.effect(saved),ticket.choices[1]);
  P.sleep(saved);a.ok(!N.effect(saved));a.ok(!N.respond(saved,ticket,1));a.deepEqual(read(saved),saved)
 }
});
test('临时事件 · 两个策略各自改变真实排队人数与实收，前 3 盘收费菜生效，试做和小票不重复发钱',()=>{
 for(const e of N.entries){
  const counts=[];
  for(let k=0;k<2;k++){
   const g=scene(e.id),base=C.forecast(g).base;
   const picked=e.choices[k];a.ok(N.respond(g,N.pending(g),k));
   const seats=Wait.seats(g);a.equal(seats,base+picked.traffic);
   counts.push(seats);a.equal(R.create(g,P).state.orders.length,seats);
   const start=g.coins,quotes=[];
   for(let i=0;i<5;i++){
    const v=P.dishQuote(g,0,3,true);
    a.equal(g.coins,start+quotes.reduce((x,y)=>x+y,0));
    const result=P.serve(g,0,0,3,'spicy','spicy');
    a.deepEqual(result.quote,v);
    a.equal(v.pricing.event||0,i<3?picked.price:0);
    const info=B.single(result,{fish:0,dish:0});a.equal(info.summary.money.event,i<3?picked.price:0);
    quotes.push(info.summary.amount)
   }
   a.equal(quotes.reduce((x,y)=>x+y,0),g.coins-start);
   a.equal(L.report(g)[0].money.meal,g.ledger[0].takings.reduce((n,m)=>n+m,0));
   a.ok(!N.pending(g));a.deepEqual(read(g),g)
  }
  a.notEqual(counts[0],counts[1])
 }
});
test('临时事件 · 美食家挑战看上桌后的星级与口味，普通菜、错味和糊锅没有额外奖励',()=>{
 const g=scene('critic');N.respond(g,N.pending(g),1);
 a.ok(!P.dishQuote(g,0,2,true).pricing.event);a.ok(!P.dishQuote(g,0,3,false).pricing.event);
 a.equal(P.dishQuote(g,0,3,true).pricing.event,12);
 a.equal(P.serve(g,0,0,3,'spicy','spicy',false,false,true).quote.pricing.event,undefined);
 a.equal(P.serve(g,0,0,3,'spicy','spicy').quote.pricing.event,12)
});
test('临时事件 · 下雨只在黄昏或夜晚可见，晴天预报不把次日改为雨天',()=>{
 const g=scene('weather');a.ok(N.respond(g,N.pending(g),0));
 a.ok(!N.rain(g));P.evening(g);a.equal(Neighbors.weather(g),'小雨');
 P.evening(g,'night');a.equal(N.rain(g),true);P.sleep(g);a.equal(N.rain(g),false)
});
test('临时事件 · 折价与主打可叠加，灶台中断后重建前三盘与剩余份额',()=>{
 let g=scene('trouble');a.ok(N.respond(g,N.pending(g),1));
 a.ok(C.plan(g,P,g.day,{day:g.day,dish:1,rate:0,qty:2}));
 const coins=g.coins,start=R.create(g,P,{dishes:[1,1,1,1]});let game=start;
 const amount=R.compose(g,P,[1,1,1,1]).price;
 const base=Y.start(g,game.state,true);let sum=0;
 for(let k=0;k<4;k++){
  const side=k%2,p=game.state.stoves[side];
  if(p.taste!==p.order.fav)game.season(side);
  game.use(side);game.update(p.order.seconds*.65);
  const result=game.use(side);
  a.equal(result.quote.pricing.event||0,k<3?-5:0);
  a.equal(result.quote.pricing.tide||0,k<2?-4:0);sum+=result.quote.base;
  if(k===1){
   const stamp={...M.at('doubleStove'),spot:{zone:'market',x:g.x,floor:''},shift:Y.capture(base,game.state)};
   const before=g.coins;g=read({...g,passage:stamp});
   game=Y.resume(g.passage.shift,g,P).game;game.pause(false);g.passage=null;
   a.equal(before,g.coins);a.equal(N.paid(g),2);a.equal(N.pending(g),null)
  }
 }
 const slip=B.shift(game.state);a.equal(amount,sum);a.equal(slip.summary.money.event,-15);a.equal(slip.summary.money.tide,-8);
 a.equal(g.coins-coins,slip.summary.amount);a.deepEqual(read(g),g)
});
test('临时事件 · 不打断旧存档灶台，不允许非活动日回应、伪造选择或自行加价',()=>{
 const g=scene('weather');
 for(const reply of [-1,2,'0',null,{price:1e4}])a.throws(()=>read({...g,tide:{...g.tide,reply}}));
 a.equal(N.pending({...g,passage:{step:'doubleStove'}}),null);
 a.equal(N.pending({...g,passage:{step:'singleStove'}}),null);
 P.sleep(g);a.throws(()=>read({...g,tide:{...g.tide,reply:0}}));
 a.equal(N.pending(P.newGame()),null)
});
