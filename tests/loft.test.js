'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../model.js'),R=require('../loft.js'),V=require('../voyages.js');
global.window={};require('../story.js');require('./checkpoints.js');
const home=()=>TideReview.make(15,P);
const copy=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
test('未修二楼不能添置；先安家能上楼，免费领养不耗铜板，购买只收一次',()=>{
 const g=TideReview.make(1,P);
 for(const k of R.ids)assert.equal(R.buy(g,k),false);
 assert.equal(R.mark(g,'upstairs'),false);assert.ok(P.build(g,'home'));assert.equal(g.shop,false);assert.equal(g.coins,12);
 assert.ok(R.mark(g,'upstairs'));assert.equal(R.mark(g,'upstairs'),false);
 assert.ok(R.buy(g,'cat'));assert.equal(R.buy(g,'cat'),false);
 assert.ok(R.buy(g,'frame'));assert.equal(g.coins,0);
 assert.equal(R.buy(g,'tank'),false);assert.equal(R.buy(g,'unknown'),false);
 assert.deepEqual(copy(g),g);assert.equal(P.chapter(g),1)
});
test('四种鱼可任意存取，暂养不参与卖鱼和委托结算，取回不复制库存',()=>{
 let g=home();g.stock=[1,1,1,1];assert.ok(R.buy(g,'tank'));assert.ok(V.take(g,'D1',0));
 for(let j=0;j<4;j++){assert.ok(R.fish(g,j,true));assert.equal(R.fish(g,j,true),false)}
 g=copy(g);assert.equal(P.total(g.stock),0);assert.equal(R.fish(g,4,true),false);assert.equal(P.sell(g,0,true),0);
 assert.equal(V.deliver(g,'D1'),null);assert.equal(P.serve(g,0,0,3,'light','light'),null);
 for(let i=3;i>=0;i--){assert.ok(R.fish(g,i,false));assert.equal(R.fish(g,i,false),false)}
 assert.ok(V.deliver(g,'D1'));assert.deepEqual(g.stock,[0,1,1,1]);assert.deepEqual(g.room.fish,[])
});
test('每天陪猫一次、剪葱一次，葱花最多三把。失败、取消或送饭不消耗调料',()=>{
 let g=home();R.buy(g,'cat');R.buy(g,'green');g.gift='';g.family='直说';
 for(let i=0;i<7;i++){
  assert.equal(R.pet(g),'pet'+(i%3+1));assert.equal(R.pet(g),'');
  assert.equal(R.cut(g),i<3);assert.equal(R.cut(g),false);P.sleep(g);g=copy(g)
 }
 assert.equal(g.room.herbs,3);assert.equal(P.serve(g,0,-1,1,'light','light'),null);
 assert.equal(P.serve(g,4,0,3,'light','light',true).earned,0);assert.equal(g.room.herbs,3);
 for(let j=0;j<4;j++){
  const old=g.coins,x=P.serve(g,0,0,3,'light','light');assert.equal(x.earned,j===3?49:54);
  assert.equal(x.earned,g.coins-old);assert.equal(g.room.herbs,Math.max(0,2-j))
 }
 assert.equal(g.room.petCount,7)
});
test('二楼旧档兼容，拒绝重复鱼种、越界计数和没有买过的陈设状态',()=>{
 const g=home();const old=structuredClone(g);delete old.room;assert.deepEqual(copy(old),g);
 for(const d of [{owned:['ship']},{herbs:2},{rug:1},{fish:[1]},{seen:['unknown']},{petDay:5},{cut:18},{owned:['tank'],fish:[0,0]}]){
  const bad=structuredClone(g);Object.assign(bad.room,d);assert.throws(()=>copy(bad))
 }
 R.buy(g,'rug');for(const n of [0,1,2]){assert.ok(R.change(g,n));assert.equal(copy(g).room.rug,n)}
 assert.equal(R.change(g,3),false)
});
test('宴席按捎话、送饭、怪味汤、雇人筛选，不出现相斥角色或留店独有台词',()=>{
 const W=window.TideStory;
 for(const family of ['直说','挪碗','圆场','skip'])for(const gift of ['sent','skipped'])for(const soup of ['spicy','light',''])for(const crew of [true,false]){
  const ids=P.feastDetails({family,gift,soup,crew,reunion:gift==='sent'});
  assert.equal(ids.length,3+Number(gift==='sent'));assert.equal(ids.includes('52sent'),gift==='sent');
  assert.ok(ids.includes(crew?'52hired':'52friends'));assert.ok(ids.includes(soup==='light'?'52light':soup==='spicy'?'52hot':'52none'));
  assert.ok(ids.includes(({直说:'52straight',挪碗:'52bowl',圆场:'52cover',skip:'52pass'})[family]));
  const lines=ids.flatMap(id=>W[id]);assert.ok(lines.every(line=>line?.length===2));
  if(!crew)assert.ok(lines.every(([who])=>who!=='伙计'));
  assert.doesNotMatch(JSON.stringify(lines),/一条鱼，你收吗|再摆一副碗筷/)
 }
 assert.equal(W['2.3'].at(-1)[1],require('../episodes.js').early[1])
});

test('修齐两层时，接雨的搪瓷盆免费种葱。先开店或先安家都可当天剪一把，重复读取不复制',()=>{
 for(const first of ['shop','home']){
  const g=P.newGame();Object.assign(g,{sold:2,coins:84});
  assert.ok(P.build(g,first));assert.ok(!R.owned(g,'green'));
  assert.ok(P.build(g,first==='shop'?'home':'shop'));assert.equal(g.coins,0);
  assert.ok(R.owned(g,'green'));assert.ok(R.cut(g));assert.equal(g.room.herbs,1);
  assert.equal(R.finishHome(g),false);assert.equal(R.cut(g),false);assert.deepEqual(copy(g),g)
 }
 const old=home();old.room.owned=[];const original=old.coins;
 assert.ok(R.finishHome(old));assert.deepEqual(old.room.owned,['green']);assert.equal(old.coins,original)
});
