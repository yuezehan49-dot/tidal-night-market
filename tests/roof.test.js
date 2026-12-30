'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),H=require('../loft'),A=require('../acts');
global.window={};require('../drama');require('./checkpoints.js');
const stage=n=>TideReview.make(n,P);
const copy=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
test('先开摊并接待食客才有折饭提议，安家和现金修屋保持原价',()=>{
 const g=stage(1);P.build(g,'shop');g.coins=100;
 assert.equal(P.canBarter(g),false);assert.equal(P.build(g,'home',true),false);
 P.serve(g,0,0,3,'light','light');assert.ok(P.canBarter(g));g.coins=15;
 assert.equal(P.build(g,'home',true),false);g.coins+=1;
 assert.equal(P.build(g,'crew',true),false);assert.ok(P.build(g,'home',true));
 assert.equal(g.coins,0);assert.equal(P.capacity(g),11);assert.ok(H.owned(g,'green'));
 assert.equal(P.build(g,'home',true),false);assert.ok(!P.canBarter(g));
 const other=stage(1);assert.ok(P.build(other,'home'));assert.equal(other.coins,12);
 assert.equal(P.canBarter(other),false);assert.equal(P.serveRoof(other,2,'light'),null);
 const cash=stage(3);assert.ok(P.build(cash,'home'));assert.equal(cash.coins,104);
 assert.equal(P.roofOrder(cash),null);assert.ok(!P.canBarter(cash));
 assert.match(JSON.stringify(window.TideDrama['2.1-先开摊']),/十顿葱香煎鱼/);
 assert.match(JSON.stringify(window.TideDrama['2.1-折饭']),/成交/);
 assert.deepEqual(A.resumeList(g,window.TideDrama,['2.1-折饭','2.1-修齐']),['2.1-折饭','2.1-修齐'])
});
test('十顿都由客人带鱼，每日一次，断档和重读不影响盖章，未付清也能看三个归宿',()=>{
 let g=stage(9);assert.ok(P.build(g,'home',true));
 g.stock.fill(0);H.cut(g);const {coins,revenue,served}=g;
 for(let n=0;n<10;n++){
  const before=copy(g),o=P.roofOrder(g);
  assert.deepEqual([o.ready,o.n,o.complete],[true,n,false]);
  assert.equal(P.serveRoof(g,0,'light'),null);assert.equal(P.serveRoof(g,3,'wrong'),null);
  assert.deepEqual(g,before);
  const res=P.serveRoof(g,1+n%3,'light');
  assert.equal(res.n,n+1);assert.equal(res.matched,o.fav==='light');
  for(const id of ['A','B','C'])assert.ok(P.finish(g,id));
  assert.equal(P.serveRoof(g,3,'light'),null);
  g=copy(g);assert.equal(P.serveRoof(g,3,'spicy'),null);
  assert.equal(g.served,served+n+1);
  assert.deepEqual([g.coins,g.revenue,g.room.herbs,P.total(g.stock)],[coins,revenue,1,0]);
  P.sleep(g);if(n===2)P.sleep(g)
 }
 assert.equal(P.serveRoof(g,1,'light'),null);assert.ok(P.roofOrder(g).complete);
 assert.deepEqual(g.endings,['A','B','C']);assert.deepEqual(g.roof.stamps,[1,2,-3,-1,2,-3,1,2,-3,1])
});
test('旧档不会凭空多出折饭约定，畸形折饭券、未来日期和重复盖章会被拒绝',()=>{
 const g=stage(2);delete g.roof;assert.equal(copy(g).roof,null);assert.ok(P.canBarter(g));
 assert.ok(P.build(g,'home',true));P.serveRoof(g,2,'spicy');
 const r=copy(g).roof;r.stamps[0]=1;assert.equal(g.roof.stamps[0],-2);
 for(const patch of [{started:0},{last:g.day+1},{started:g.day+1},{last:0},{stamps:[1,1]},{stamps:[0]},{stamps:[42]},{stamps:[3.3]},{stamps:null},{stamps:Array(11).fill(1)}]){
   assert.throws(()=>copy({...g,roof:{...g.roof,...patch}}))
 }
 for(const patch of [{shop:false},{home:false},{firstBuild:'home'},{served:0}])assert.throws(()=>copy({...g,...patch}))
});
