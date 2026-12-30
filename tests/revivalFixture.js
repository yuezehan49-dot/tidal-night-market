/* 测试专用。用实际追踪、收网、种植、做菜和双灶判定从 A09 构造进度，不写正式存档。 */
'use strict';
const assert=require('node:assert/strict');
const P=require('../model'),B=require('../fishBook'),D=require('../deepCatch'),Y=require('../revival'),R=require('../rush'),E=require('./entry');
const get=(hash='#play=A09')=>E.at(hash,P).record;
const roundTrip=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
function chase(g,id){
 assert.ok(B.visible(g,id),B.list[id].code);
 for(let i=0;i<3;i++){
  const run=D.begin(g,B.list[id].layer,{focus:id});assert.ok(run);
  if(run.s.target.id!==id){run.stop();continue}
  const to=fn=>{for(let k=0;!fn()&&k<720;k++)run.step(1/60);assert.ok(fn())};
  to(run.ready);assert.ok(run.prime());to(()=>Math.abs(run.s.aim.cursor-run.s.aim.center)<.01);
  assert.ok(run.release());run.stop();assert.equal(run.s.catch[0].id,id);return g.fishBook.box.at(-1)
 }
 assert.fail('三趟未遇到 '+B.list[id].name)
}
function serve(g,i,id,quality=3,taste=Y.dishes[i].fav){
 const item=chase(g,id);
 for(const k of Y.dishes[i].need)if(!g.revival.stock[k])assert.ok(Y.buy(g,k));
 const ticket=Y.order(g,i,item);assert.ok(ticket);const bill=Y.finish(g,P,ticket,quality,taste);assert.ok(bill);roundTrip(g);
 assert.ok(!Y.finish(g,P,ticket,quality,taste));return bill
}
function six(g){
 const service=R.create(g,P,{count:6});
 assert.ok(service);const {state}=service;
 for(let turn=0;turn<3;turn++){
  for(const i of [0,1]){
   const s=state.stoves[i];assert.ok(s);
   if(s.taste!==s.order.fav)assert.ok(service.season(i));
   assert.equal(service.use(i).type,'started')
  }
  const times=state.stoves.map(x=>x.order.seconds);
  service.update((Math.min(...times)*R.greenEnd+Math.max(...times)*R.greenAt)/2);
  for(const k of [0,1]){assert.ok(service.use(k).good);roundTrip(g)}
 }
 assert.equal(state.ended,true);assert.equal(state.best,6);assert.equal(state.pairs,3);return state
}
function start(){
 const g=get();assert.ok(Y.join(g));assert.ok(Y.sow(g,0,0));
 assert.ok(Y.promote(g,1));assert.ok(Y.sow(g,1,1));assert.ok(Y.craft(g,0));assert.ok(Y.sow(g,2,2));
 return roundTrip(g)
}
function fair(){
 const g=start();assert.ok(Y.festival(g));serve(g,4,15);serve(g,3,14);
 return roundTrip(g)
}
function full(withAtlas=false){
 const g=fair();
 if(withAtlas)for(const f of B.list)if(!B.record(g,f.id).n&&B.visible(g,f.id))chase(g,f.id);
 P.sleep(g);assert.ok(Y.harvest(g,0));assert.ok(Y.sow(g,0,0));P.sleep(g);
 for(const i of [0,1,2])assert.ok(Y.harvest(g,i));
 serve(g,0,16);serve(g,1,0);serve(g,2,11);
 six(g);assert.ok(Y.promote(g,2));assert.ok(Y.craft(g,1));assert.ok(Y.craft(g,2));
 return roundTrip(g)
}
module.exports={get,roundTrip,chase,serve,six,start,fair,full};
