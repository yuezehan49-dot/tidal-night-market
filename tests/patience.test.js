'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),W=require('../patience'),Q=require('../rush'),T=require('../rushResume'),S=require('../stovetop');
const O=require('../singleOrder'),M=require('../passage'),Slip=require('../mealReceipt'),Coach=require('../rushCoach');
require('./checkpoints');
const read=g=>P.readProgress(JSON.parse(JSON.stringify(g))),base=()=>read(TideReview.make(10,P));
function cook(game,k,hold=0,burn=false){
 const s=game.state.stoves[k];
 if(s.taste!==s.order.fav)game.season(k);
 if(hold)game.update(hold);
 game.use(k);game.update((burn?s.order.seconds+1.1:s.order.seconds*.65)*game.state.pace);
 return game.use(k)
}
test('一至五星耐心 120 至 60 秒，归零降一星，首单、剧情和舒缓不计时',()=>{
 const g=base();
 for(let level=1;level<=5;level++){
  g.revival.level=level;
  const limit=135-15*level;
  a.equal(W.limit(g),limit);
  a.equal(W.assess(g,3,limit-.001).quality,3);
  a.equal(W.assess(g,3,limit).quality,2);
  a.equal(W.assess(g,1,limit).quality,1)
 }
 for(const kind of ['regular','stall','daily','job','gift','roof']){
  a.equal(W.active(g,{kind}),['regular','stall'].includes(kind));
  a.equal(W.active(g,{kind,relaxed:true}),false);
  a.equal(W.active({...g,served:0},{kind}),false)
 }
});
test('单灶已等待时长跟着断点，不能给舒缓订单塞计时',()=>{
 const g=base(),order=O.make(g,P,0,0,{}),mark={...M.at('singleStove'),order,practice:S.practice(0,0),spot:{zone:'market',x:g.x,floor:''},waitMs:120000};
 const load=p=>read({...g,passage:{...mark,...p}});
 a.deepEqual(load({}).passage,mark);
 for(const waitMs of [-1,120001,655.5,'999'])a.throws(()=>load({waitMs}));
 a.throws(()=>load({order:{...order,relaxed:true}}))
});
test('双灶分别计时，火候三星但晚到只收二星，实收与小票、复盘和续档相符',()=>{
 const g=base(),r=Q.create(g,P),s=r.state,begin=T.start(g,s,true),before=g.stars,coins=g.coins;
 r.pause(true);r.update(121);r.pause(false);a.equal(s.time,0);
 const bill=cook(r,0,120);
 a.equal(bill.quality,3);a.equal(Q.rating(bill),2);a.equal(g.stars-before,2);
 a.equal(g.coins-coins,bill.earned);a.equal(bill.tip,0);
 const slip=Slip.shift(s);a.equal(slip.items[0].quality,2);a.match(W.note(slip.items[0].wait),/超时 −1 星/);
 a.equal(slip.summary.amount,g.coins-coins);
 a.equal(Coach.analyze(s).rows[0].stars,2);
 const mark={...M.at('doubleStove'),spot:{zone:'market',x:g.x,floor:''},shift:T.capture(begin,s)};
 const v=read({...g,passage:mark}),game=T.resume(v.passage.shift,v,P).game;
 a.equal(v.rush.incidents,1);a.deepEqual(game.state.receipts,s.receipts);game.pause(false);
 a.equal(cook(game,0).wait.reason,'ok');a.equal(cook(game,1).wait.reason,'late');a.equal(v.rush.incidents,2)
});
test('糊锅不收口味赏，与超时合计每日三次，次日清零，伪造计次拒读',()=>{
 const g=base(),r=Q.create(g,P,{count:6});
 for(let k=0;k<3;k++){
  const b=cook(r,0,120,true);
  a.equal(b.wait.reason,'burnt');a.equal(b.quote.flavor,0);a.equal(b.matched,false);
  a.equal(read(g).rush.incidents,k+1)
 }
 const next=cook(r,0,120);a.equal(next.wait.reason,'safe');a.equal(Q.rating(next),3);
 a.throws(()=>read({...g,rush:{...g.rush,incidents:4}}));
 a.equal(g.rush.incidents,3);P.sleep(g);a.equal(W.remaining(read(g)),3)
});
test('满月四桌变六桌，舒缓、旧断点和试做均不受超时或糊锅惩罚',()=>{
 const g=base();a.equal(Q.create(g,P).state.orders.length,4);
 g.day=14;a.equal(Q.create(g,P).state.orders.length,6);
 for(const r of [Q.create(g,P,{relaxed:true}),Q.create(g,P,{pressure:false}),Q.practice(P,Q.create(g,P).state.orders)]){
  a.equal(r.state.limit,0);const b=cook(r,0,125,true);
  a.ok(b.matched);a.equal(b.wait,undefined);a.equal(b.quote.flavor,8)
 }
 a.equal(g.rush.incidents,undefined)
});
test('默认开火桌数与真实排队一致，普通日仍能手选加桌，余鱼不足不显示重复场次',()=>{
 const g=base();
 for(const day of [6,7,13,14,21]){
  g.day=day;
  for(let n=0;n<=8;n++){
   g.stock=[n,0,0,0];const list=W.offers(g,n);
   a.equal(list.length,new Set(list).size);a.equal(list[0]||0,Q.plan(g,P).length);
   a.equal(list[0]||0,Q.create(g,P)?.state.orders.length||0);
   a.ok(list.every(c=>c>=2&&c<=n&&c<=6));
   if(n>=6)a.deepEqual(list,day%7?[4,3,6]:[6,3])
  }
 }
});
