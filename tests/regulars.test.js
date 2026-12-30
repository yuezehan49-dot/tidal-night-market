'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../regulars'),P=require('../model'),V=require('../voyages');
require('./checkpoints');
const stage=n=>TideReview.make(n,P);
const save=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
const light='light',hot='spicy';
const finish=(g,id,q=3,t=R.patrons[id].fav)=>{
 const o=R.get(g,id);return R.serve(g,P,id,o.dish,o.fish,q,t,o.day)
};
test('第一位客人次日订清淡晚霞鲷，次日之前、缺货、原料错误均不能出菜',()=>{
 let g=stage(1);P.build(g,'shop');g.stock=[1,0,0,0];
 const plate=R.serve(g,P,0,0,0,3,light);
 assert.deepEqual(g.regulars[0].order,{day:3,dish:1,fish:1});
 assert.equal(plate.earned,49);assert.equal(plate.booked.due,false);
 g.stock[1]++;assert.equal(finish(g,0),null);g.stock[1]--;
 P.sleep(g);assert.equal(finish(g,0),null);
 g.stock[1]++;g=save(g);
 const before=JSON.stringify(g);
 assert.equal(R.serve(g,P,0,0,1,3,light,3),null);
 assert.equal(R.serve(g,P,0,1,0,3,light,3),null);
 assert.equal(R.serve(g,P,0,1,1,0,light,3),null);
 assert.equal(JSON.stringify(g),before);
 const result=finish(g,0);assert.equal(result.tip,10);assert.equal(result.earned,68);
 assert.equal(P.total(g.stock),0);assert.equal(g.coins,117);assert.equal(g.regulars[0].repeats,1);
 const record=JSON.stringify(g);assert.equal(R.serve(g,P,0,1,1,3,light,3),null);assert.equal(JSON.stringify(g),record);
 assert.equal(save(g).regulars[0].order.day,4)
});
test('不同客人的同种鱼互不透支，过期可补，另点单不覆盖原来那张',()=>{
 let g=stage(4);g.stock=[6,0,0,0];
 R.serve(g,P,1,0,0,3,hot);R.serve(g,P,4,5,0,3,hot);
 assert.deepEqual(R.demand(g),[2,0,0,0]);const date=R.get(g,1).day;
 for(let j=0;j<12;j++)P.sleep(g);
 R.serve(g,P,1,0,0,3,hot);g=save(g);
 assert.equal(R.get(g,1).day,date);g.stock[0]=1;
 assert.equal(finish(g,4,2,light).tip,0);assert.equal(R.get(g,4),null);
 assert.equal(finish(g,1),null);assert.equal(R.get(g,1).stocked,false);
 g.stock[0]=1;assert.equal(finish(g,1,1).tip,4);assert.equal(R.get(g,1),null);
 assert.equal(P.total(g.stock),0)
});
test('完整和低级鱼篓循环 40 天，预约总能亲手捕获，口味不串，已选归宿不变',()=>{
 for(const xp of [0,10,30,150]){
  let g=stage(10);g.xp=xp;g.stock.fill(250);g.king=xp>=30;g.chest=xp>30;
  for(let i=0;i<5;i++)R.serve(g,P,i,0,0,3,R.patrons[i].fav);
  for(let j=0;j<40;j++){
   P.sleep(g);g=save(g);
   assert.equal(R.list(g).length,5);
   for(const task of R.list(g)){
    assert.equal(task.due,true);assert.equal(P.recipes(g)[task.dish],true);assert.ok(task.fish<=P.rank(xp));
    const before=g.coins,earned=finish(g,task.id);
    assert.ok(earned.tip>=10&&earned.tip<=14);assert.equal(g.coins-before,earned.earned)
   }
   assert.equal(P.chapter(g),6);assert.equal(g.route,'A');assert.deepEqual(g.endings,['A','B','C'])
  }
  assert.ok(save(g).regulars.every(c=>c.repeats===40&&c.visits===41&&c.liked===41))
 }
});
test('夜市委托、送饭与折饭不改熟客记录，早期档不推测客人口味',()=>{
 const g=stage(4);delete g.regulars;
 const h=save(g);assert.deepEqual(h.regulars,R.fresh());assert.equal(R.list(h).length,0);
 h.gift='';h.ginger=true;assert.ok(P.serve(h,4,0,3,light,light,true));
 assert.ok(P.build(h,'home',true));assert.ok(P.serveRoof(h,3,light));
 assert.ok(V.take(h,'D2',0));assert.ok(P.serve(h,0,0,3,hot,hot));assert.ok(V.mark(h,'D2','kitchen',0));
 assert.deepEqual(save(h).regulars,R.fresh())
});
test('损坏的熟客预订单、假赏钱、未知来客和未学配方都不能导入',()=>{
 const g=stage(4);R.serve(g,P,0,0,0,2,light);
 const q=g.regulars[0];
 for(const bad of [{order:[]},{order:{fish:1,day:7,dish:1}},{order:{fish:3,day:5,dish:3}},{order:{fish:2,day:5,dish:1}},{order:{fish:2,day:5,dish:2}},{visits:999},{liked:30},{tips:1},{lastDay:6},{repeats:1},{order:'掌勺'}]){
  assert.throws(()=>save({...g,regulars:[{...q,...bad},...g.regulars.slice(1)]}))
 }
 assert.equal(R.get(g,'__proto__'),null);
 assert.throws(()=>save({...g,regulars:[...g.regulars,q]}));
 assert.throws(()=>save({...g,regulars:null}))
});
