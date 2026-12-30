'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),H=require('./revivalFixture'),M=require('../meetings'),C=require('../counter');
const Landing=require('../landing'),E=require('../coast'),R=require('../regulars');
global.window={};require('../kitchen');require('../dive');require('../story');
function bench(family='圆场'){
 const g=H.get('#play=S03');g.family=family;g.neighbors.relay=g.day;g.ginger=true;P.sleep(g);
 return H.roundTrip(g)
}
function launch(g){
 const d=window.createDive({zone:'D',coast:E.survey(g,'D'),xp:g.xp,capacity:P.capacity(g),chest:g.chest,
   hasLamp:g.lamp,elite:g.elite,rescued:g.rescued,clean:g.clean,waste:g.waste,ultimate:g.heart});
 d.state.cargo=[];return d
}
function preview(g,d){
 const {next,unit,crewArrival}=Landing.prepare(g,d.state,false,window.TideStory,'','live');
 return {box:M.lunchBox(next,P),unit,crewArrival,next}
}
test('三种捎话都能选鱼，没捎话、已经道别或送完饭不能二次开启',()=>{
 a.equal(M.lunchBox(H.get('#play=S03'),P),null);
 for(const family of ['直说','圆场','挪碗']){
  const g=bench(family),old=structuredClone(g);
  a.ok(M.lunchBox(g,P));a.equal(M.lunchBox(g,P).overnight,false);
  for(const gift of ['skipped','sent'])a.equal(M.lunchBox({...g,gift},P),null);
  a.deepEqual(g,old);P.evening(g);a.equal(M.lunchBox(g,P).overnight,true);
 }
});
test('所有四种鱼各 0 到 2 尾，自动、手选、无效选项和正式下锅的预订判定相同',()=>{
 const g=bench();
 for(let n=0;n<81;n++){
  g.stock=g.stock.map((_,i)=>Math.floor(n/3**i)%3);
  const before=structuredClone(g);
  for(const id of [-1,0,1,2,3,4,1.2,'1',null]){
   const t=M.lunchBox(g,P,id),q=C.ingredient(g,4,id);
   a.equal(t.used,q.used);a.equal(t.risk,q.held);a.equal(t.enough,q.enough);
   a.equal(t.free,P.total(g.stock)-Math.min(g.stock[1],1));
   a.equal(t.chosen,id===q.used&&q.enough?id:-1);
   if(!q.enough){a.equal(t.used,-1);a.match(t.tip,/需要任意鱼/)}
   else{a.equal(t.left,g.stock[t.used]-1);a.ok(t.tip.includes(P.fish[t.used]))}
   if(t.risk)a.match(t.tip,/还差 1 尾/);
   if(t.free&&t.chosen===-1)a.equal(t.risk,false)
  }
  a.deepEqual(g,before)
 }
});
test('饭盒改选鱿鱼后只扣一尾，送饭不计营业额，次晨饭盒与网扣仅返还一次',()=>{
 const g=bench(),before=structuredClone(g);
 a.equal(M.lunchBox(g,P).used,1);a.equal(M.lunchBox(g,P,2).used,2);
 a.deepEqual(before,g);const result=P.serve(g,4,2,3,'light','light',true);
 a.equal(result.earned,0);g.gift='sent';g.giftDay=g.day;
 a.equal(P.serve(g,4,1,3,'light','light',true),null);
 const h=H.roundTrip(g);
 a.deepEqual(h.stock,[0,2,1,0]);a.equal(h.ledger[0].gifts,1);a.equal(h.served,before.served);
 a.equal(h.coins,before.coins);a.equal(h.revenue,before.revenue);a.deepEqual(h.regulars,before.regulars);
 a.equal(h.buckle,false);a.ok(P.sleep(h).some(x=>x.includes('饭盒')));
 a.ok(h.reunion&&h.buckle);a.equal(P.sleep(h).some(x=>x.includes('饭盒')),false);
 a.equal(H.roundTrip(h).ledger.reduce((v,x)=>v+x.gifts,0),1)
});
test('只剩预约鱼时确认动用会让原单缺鱼，补新鱼后仍能兑现',()=>{
 const g=bench('挪碗');P.sell(g,1);P.sell(g,2,true);
 const t=M.lunchBox(g,P);a.equal(t.risk,true);a.equal(t.free,0);
 const q=structuredClone(g.regulars[0].order);
 a.ok(P.serve(g,4,t.used,2,'light','light',true));g.gift='sent';g.giftDay=g.day;
 a.deepEqual(g.regulars[0].order,q);a.equal(C.pantry(g).held[1],0);
 const d=launch(g);d.state.bag[1]=1;d.state.xp+=3;
 const h=preview(g,d).next;
 a.equal(C.pantry(h).held[1],1);
 a.ok(R.serve(h,P,0,1,1,3,'light',q.day));a.equal(h.ledger[0].gifts,1);
 a.equal(H.roundTrip(h).stock[1],0)
});
test('返港前的饭盒预演算入本次鱼篓和阿涛送货，反复预看不会提前进账',()=>{
 const g=bench();P.sell(g,1,true);P.sell(g,2,true);
 const d=launch(g);a.equal(preview(g,d).box.enough,false);
 d.state.bag[1]=1;d.state.xp+=3;a.equal(preview(g,d).box.risk,true);
 a.ok(P.build(g,'crew'));const before=structuredClone(g);
 const h=preview(g,d);a.equal(h.unit,1);a.equal(h.crewArrival,true);a.equal(h.box.free,3);
 a.equal(h.box.used,0);a.deepEqual(h.next.stock,[2,2,0,0]);a.deepEqual(preview(g,d),h);a.deepEqual(g,before);
 a.equal(M.lunchTarget(h.box,d.state,d.survey().fish),null)
});
test('补鱼路线跳过捕不到、已捞出、占用预订的目标，所有种类都缺时按差额和距离找',()=>{
 const s={x:0,worldY:90,rank:1},box={free:0,need:[0,1,0,0],held:[0,0,0,0]};
 const fish=[{x:0,y:91,id:2},{x:0,y:92,id:1},{x:0,y:93,id:0,caught:true},{x:16,y:90,id:0},{x:7,y:90,id:0}];
 a.equal(M.lunchTarget(box,s,fish),fish[4]);s.rank=2;a.equal(M.lunchTarget(box,s,fish),fish[0]);
 box.need=[1,2,2,2];a.equal(M.lunchTarget(box,s,fish),fish[4]);
 box.held[1]=2;a.equal(M.lunchTarget(box,s,fish),fish[1]);a.equal(M.lunchTarget(box,s,[]),null);
 a.equal(M.lunchTarget(null,s,fish),null)
});
test('补鱼页给出真实的鱼群引用，追完预订鱼可换目标，手动取消无损',()=>{
 const g=bench();P.sell(g,1,true);P.sell(g,2,true);
 const d=launch(g),s=d.state,first=M.lunchTarget(preview(g,d).box,s,d.survey().fish);
 a.notEqual(first.id,1);a.ok(d.mark(first.id,first));a.equal(s.mark.ref,first);d.unmark();
 a.equal(P.total(s.bag),0);s.bag[1]=1;s.xp+=3;
 const next=M.lunchTarget(preview(g,d).box,s,d.survey().fish);
 a.ok(d.mark(next.id,next));a.equal(s.mark.ref,next);
 s.bag[next.id]++;s.xp+=2;a.equal(M.lunchTarget(preview(g,d).box,s,d.survey().fish),null)
});
test('食谱和厨房共用鱿鱼改刀提示，其他用料保留原菜谱',()=>{
 const t=window.TidePantryText;
 for(let i=0;i<6;i++)for(const id of [0,1,3])a.equal(t.prepFor(i,id),t.prep[i]);
 for(const i of [0,2,4,5])a.match(t.prepFor(i,2),/^鱿鱼/);
 a.match(t.prepFor(4,2),/姜汁/)
});
test('拍姜动作在第三刀后原有 0.9 秒内完成，减少动态模式去除飞溅',()=>{
 let count=0,flips=0,drops=0,balance=0;
 const c={save(){balance++},restore(){balance--},translate(){},scale(x,y){if(y<0)flips++},
  fillRect(x,y,w,h){a.ok([x,y,w,h].every(Number.isFinite));count++;if(this.fillStyle==='#ffd039')drops++}};
 const {ginger}=window.TideKitchenArt(c);ginger(.19,false);a.equal(count,0);
 for(let i=24;i<90;i+=2)ginger(i/100,false);
 a.ok(count&&flips&&drops);a.equal(balance,0);
 count=flips=drops=0;ginger(.62,true);a.ok(count);a.equal(flips+drops,0)
});
test('查玩法搜饭盒与长凳可直达当下阶段，船工离港后不再指向送饭',()=>{
 const G=require('../guidebook'),g=bench(),available=new Map();
 for(const q of ['饭盒','长凳','拍姜','给阿海送饭','送饭选鱼','目送船离港']){
  const row=G.find(q)[0];a.equal(row.id,'message');
  const open=(g,mode='harbor')=>G.resolve(row,{g,mode,available});
  a.equal(open(g).label,'去长凳看饭盒');a.equal(open(H.get('#play=S03')).label,'去长凳捎话');
  a.notEqual(open(g,'dive').to,'bench');a.notEqual(open({...g,gift:'sent'}).to,'bench');
 }
});
