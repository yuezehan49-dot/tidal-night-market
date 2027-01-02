'use strict';
// 用固定种子重现混合操作、同帧结账及慢速模式下的读档。
const test=require('node:test');
const a=require('node:assert/strict'),P=require('../model'),E=require('./entry'),R=require('../rush');
const Z=require('../rushResume'),C=require('../sousChef'),M=require('../passage'),Slip=require('../mealReceipt'),V=require('../visitors');
const base=E.at('#play=H10',P).record;
const steps=[.22,.77,.15,1.2,1.8,2,.12,4.2];
const totals={shifts:0,checks:0,manual:0,auto:0,hire:0};
function menu(g,i){
 switch(i){
  case 0:return {count:6};
  case 1:return {dishes:Array(6).fill(0)};
  case 2:return {dishes:[1,2,0,4,5,3]};
  case 3:return {tour:V.plan(g,P).ticket};
  case 4:{
   const queue=R.plan(g,P,6,g.stock).map(({dish,fish})=>({dish,fish})).reverse();
   a.ok(R.reserve(g,P,queue));
   return {scheduled:true}
  }
 }
}
function play(seed){
 let n=seed+78;
 const rand=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
 const g=structuredClone(base);
 P.evening(g,'night');
 const game=R.create(g,P,{...menu(g,seed%5),relaxed:seed%3===0});
 a.equal(game.state.orders.length,6);
 const start=Z.start(g,game.state,true),before=g.coins,stock=P.total(g.stock);
 function audit(){
  const shift=Z.capture(start,game.state);
  const passage={...M.at('doubleStove'),spot:{zone:'market',x:g.x,floor:''},shift};
  const saved=P.readProgress(JSON.parse(JSON.stringify({...g,passage})));
  const restored=Z.resume(saved.passage.shift,saved,P).game;
  restored.pause(false);
  a.deepEqual(restored.state,game.state);
  a.equal(g.coins,before+C.shiftNet(game.state));
  a.equal(stock-P.total(g.stock),game.state.receipts.length);
  if(game.state.receipts.length){
   const {summary}=Slip.shift(game.state);
   a.equal(summary.net??summary.amount,C.shiftNet(game.state))
  }
  totals.checks++
 }
 for(let step=0;step<230&&!game.state.ended;step++){
  let change=false;
  for(const k of rand()>.5?[0,1]:[1,0]){
   const pan=game.state.stoves[k];
   if(!pan)continue;
   if(pan.stage==='cold'){
    const t=rand();
    if(t<.045)continue;
    if(t<.4&&game.delegate(k,'hire'))totals.hire++;
    else if(t<.77&&game.delegate(k,'auto'))totals.auto++;
    else{if(rand()<.49)game.season(k);a.ok(game.use(k));totals.manual++}
    change=true
   }else if(!pan.assist&&pan.heat>=.53&&rand()<.49){
    if(rand()<.15)game.season(k);
    a.ok(game.use(k));change=true
   }
  }
  if(change)audit();
  if(game.update(steps[Math.floor(rand()*steps.length)]))audit()
 }
 a.ok(game.state.ended);
 a.equal(game.state.receipts.length,6);
 totals.shifts++
}
test('五种排单混合掌勺 600 场，任一操作或上菜后读档，核对存鱼、工钱、小票及两口锅',t=>{
 for(let seed=0;seed<600;seed++){
  try{play(seed)}catch(e){t.diagnostic('复现种子 '+seed);throw e}
 }
 a.equal(totals.manual+totals.auto+totals.hire,totals.shifts*6);
 a.ok(totals.checks>totals.shifts*6);
 t.diagnostic(JSON.stringify(totals))
});
