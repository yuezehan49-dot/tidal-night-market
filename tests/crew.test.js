'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model');require('./checkpoints.js');
const start=()=>TideReview.make(4,P);
const save=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
test('每天第一趟返港、卖鱼或掌勺交付一次，交货不挤占鱼篓，不计入玩家亲自捕获',()=>{
 let g=start();assert.ok(P.build(g,'crew'));assert.ok(P.crewSchedule(g,true));
 const plain=g.caught.slice(),first=g.day;
 for(let j=1;j<=18;j++){
  const n=P.total(g.stock);assert.ok(g.crewAway);assert.equal(g.day,first+j-1);
  const i=j%3;
  if(i===0)P.serve(g,0,0,3,'light','light');
  else if(i===1)assert.ok(P.evening(g));
  g=save(g);
  if(i!==2){
   assert.equal(P.evening(g),false);assert.equal(P.dispatchCrew(g),false);
   assert.equal(g.crewLast,g.day);assert.equal(g.crewAway,false)
  }
  P.sleep(g);assert.equal(g.crewCount,j*3);assert.equal(P.total(g.stock),n+(i===0?2:3));assert.deepEqual(g.caught,plain);
  assert.equal(P.capacity(g),8);
  g=save(g)
 }
});
test('改排班不丢在途渔获，来回切换和当天重复派遣不能刷鱼',()=>{
 const g=start();assert.equal(P.crewSchedule(g,true),false);assert.equal(P.dispatchCrew(g),false);
 P.build(g,'crew');P.crewSchedule(g,true);assert.ok(P.crewSchedule(g,false));
 assert.equal(g.crewAway,true);assert.equal(P.dispatchCrew(g),false);P.sleep(g);assert.equal(g.crewCount,3);
 assert.equal(g.crewAway,false);P.sleep(g);assert.equal(g.crewCount,3);
 assert.ok(P.dispatchCrew(g));P.evening(g);
 for(let i=0;i<20;i++){
  P.crewSchedule(g,false);P.crewSchedule(g,true);assert.equal(P.dispatchCrew(g),false);
  assert.equal(P.evening(g),false);assert.equal(g.crewAway,false);assert.equal(g.crewCount,6)
 }
 P.sleep(g);assert.equal(g.crewCount,6);assert.equal(g.crewAway,true)
});
test('旧存档保留手动派遣，未雇工、重复出海和未来日期的异常排班无法导入',()=>{
 const g=start();P.build(g,'crew');delete g.crewLast;delete g.crewAuto;
 const h=save(g);assert.equal(h.crewAuto,false);assert.equal(h.crewLast,0);
 P.sleep(h);assert.equal(h.crewCount,3);P.sleep(h);assert.equal(h.crewCount,3);
 for(const bad of [{crew:false},{crewLast:h.day+1},{crewLast:h.day,crewAway:true},{crewAuto:'on'},{crewLast:-1}])assert.throws(()=>save({...h,...bad}))
});
test('上菜小票按实际原料、伙计送达与结余分别记账，折饭和送饭各有自己的用料规则',()=>{
 const g=start();
 g.gift='';g.family='挪碗';g.ginger=true;
 P.build(g,'crew');P.crewSchedule(g,true);P.build(g,'home',true);
 const before=P.total(g.stock);
 const parcel=P.serve(g,4,0,2,'light','light',true);
 assert.deepEqual(P.stockBill([parcel]),{before,used:[1,0,0,0],received:0,after:before-1});
 const stamp=P.serveRoof(g,3,'light');
 assert.deepEqual(P.stockBill([stamp]),{before:before-1,used:[0,0,0,0],received:3,after:before+2});
 assert.equal(P.total(g.stock),before+2);
 const dish=P.serve(g,1,1,3,'light','light');
 assert.equal(P.stockBill([dish]).received,0);
 P.sleep(g);g.stock=[15,8,3,0];g.chest=true;
 const ink=P.serve(g,2,2,3,'spicy','spicy');
 assert.deepEqual(P.stockBill([ink]),{before:26,used:[0,0,1,0],received:3,after:28});
 assert.equal(ink.earned,78);assert.equal(P.total(g.stock),28);
});
test('双灶半途收摊时只列已出菜的消耗，送鱼只出现一次',()=>{
 const g=start(),R=require('../rush');
 P.build(g,'crew');const service=R.create(g,P,{count:6});
 assert.equal(P.stockBill(service.state.receipts),null);
 service.use(0);service.use(1);service.update(3.35);
 service.use(1);service.use(0);service.close();
 const count=P.stockBill(service.state.receipts);
 assert.equal(count.received,3);assert.equal(count.before,6);
 assert.equal(P.total(count.used),2);assert.equal(count.after,7);assert.equal(P.total(g.stock),7)
});
