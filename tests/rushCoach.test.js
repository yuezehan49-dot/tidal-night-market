'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),R=require('../rush'),C=require('../rushCoach');
const full=()=>Object.assign(P.newGame(),{shop:true,sold:2,served:1,chest:true,king:true,ginger:true,soup:'light'});
const tickets=(dishes,g=full())=>R.schedule(g,P,dishes.map(dish=>({dish,fish:dish<4?dish:0}))).orders;
const nearly=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' ≠ '+y);
function* permutations(xs){
 if(!xs.length){yield [];return}
 for(const x of xs)for(const rest of permutations(xs.filter(v=>v!==x)))yield [x,...rest]
}
function heat(c,k){
 if(c.state.stoves[k].order.fav==='spicy')assert.ok(c.season(k));
 assert.equal(c.use(k).type,'started')
}
test('六种菜的全部 720 种顺序，两档速度都用本场菜单做出六份三星、三次齐出，零库存不变',()=>{
 const g=full(),before=JSON.stringify(g);let count=0;
 for(const order of permutations([0,1,2,3,4,5])){
  const menu=tickets(order,g);
  for(const slow of [false,true]){
   const s=C.demo(P,menu,slow),book=C.analyze(s);
   assert.deepEqual(s.orders,menu);assert.equal(s.trial,true);assert.equal(s.ended,true);
   assert.equal(book.pairs,3);assert.equal(book.perfect,6);
   for(const [i,r] of book.rows.entries()){
    assert.equal(r.index,i);assert.equal(r.k,i%2);assert.equal(r.stars,3);assert.equal(r.paired,true);
    assert.match(r.link,/双锅齐出/);assert.equal(r.mark,'正好');
    nearly(r.heat,.65);nearly(r.elapsed,r.full*.65);nearly(r.full,menu[i].seconds*(slow?1.5:1));
    assert.equal(C.frame(r,r.opened-.2).stage,'waiting');
    assert.equal(C.frame(r,r.opened+.1).stage,'warm');
    assert.equal(C.frame(r,r.at-.1).stage,'ready');
    assert.equal(C.frame(r,r.at).stage,'done')
   }
   count++
  }
 }
 assert.equal(count,1440);assert.equal(JSON.stringify(g),before)
});
test('试做接受一至六桌，不依赖库存。拷贝订单，拒绝错误鱼种、伪造秒数、重号、空单',()=>{
 const orders=tickets([4,2,5,0,1,3]);
 for(let n=1;n<=6;n++){
  const demo=C.demo(P,orders.slice(0,n));
  assert.equal(demo.receipts.length,n);assert.equal(demo.pairs,Math.floor(n/2));
  assert.notEqual(demo.orders[0],orders[0])
 }
 const a=orders[1],bad=[null,[],[null],[a,a],[...orders,a],...[{fish:1},{fav:'x'},{seconds:1},{id:7}].map(o=>[{...a,...o}])];
 for(const list of bad)assert.equal(C.demo(P,list),null)
});
test('右锅抢先、早起、晚起、错味、灶上和未上灶的客人都按真实出菜序定位',()=>{
 const orders=tickets([0,1,2,4,5]),c=R.practice(P,orders,true);
 heat(c,0);c.use(1);c.update(1.5);
 const first=c.use(1);assert.equal(first.order.id,2);assert.equal(first.matched,false);
 heat(c,1);c.pause(true);c.update(300);c.pause(false);c.update(9);c.use(0);c.close();
 const [a,b,x,y,z]=C.analyze(c.state).rows;
 assert.equal(a.index,1);assert.equal(a.heat,1);assert.equal(a.late,true);nearly(a.elapsed,10.5);
 assert.match(a.mark,/晚了 4.23 秒/);assert.match(b.mark,/早了 2.55 秒/);assert.match(b.flavorMsg,/按 E/);
 assert.equal(b.index,0);assert.equal(b.k,1);assert.equal(b.matched,false);
 assert.equal(x.k,1);assert.equal(x.at,null);assert.equal(x.hot,true);nearly(x.elapsed,9);
 assert.equal(y.k,0);assert.equal(y.mark,'未开火');assert.equal(z.k,-1);assert.equal(z.mark,'还在排队')
});
test('压在火候边界或双锅时限的菜不会被浮点尾数误判，真正超时则指出相隔几秒',()=>{
 for(const slow of [true,false])for(const heatRatio of [R.greenAt,R.greenEnd])for(const gap of [1.6,1.61]){
  const c=R.practice(P,tickets([0,0]),slow),p=c.state.pace;
  c.update(113.777*p);heat(c,0);c.update(gap*p);heat(c,1);
  c.update((heatRatio*5.5-gap)*p);assert.ok(c.use(0).good);
  c.update(gap*p);assert.ok(c.use(1).good);
  const book=C.analyze(c.state);
  assert.equal(book.pairs,gap===1.6?1:0);assert.equal(book.rows[1].mark,'正好');
  assert.match(book.rows[1].link,gap===1.6?/双锅齐出/:/超出/)
 }
});
test('实际双灶只扣已上桌两尾，从回执进入示范、再试做或提前退出不会重新结账',()=>{
 const g=full();g.stock=[2,2,1,0];
 R.reserve(g,P,[{dish:0,fish:0},{dish:1,fish:1},{dish:2,fish:2}]);
 const live=R.create(g,P,{scheduled:true});heat(live,1);live.update(3);live.use(1);
 heat(live,1);live.update(4);live.use(1);live.close();
 const saved=JSON.stringify(g);assert.deepEqual(g.rush.queue.map(x=>x.dish),[0]);
 const receipt=C.analyze(live.state);assert.equal(receipt.trial,false);assert.match(receipt.rows[2].link,/同一口灶/);
 assert.equal(receipt.count,2);
 for(const pace of [false,true])assert.equal(C.analyze(C.demo(P,live.state.orders,pace)).perfect,3);
 const trial=R.practice(P,live.state.orders,true);heat(trial,0);trial.update(5);trial.use(0);trial.close();
 assert.equal(C.analyze(trial.state).count,1);assert.equal(JSON.stringify(g),saved);
 assert.deepEqual(g.stock,[2,1,0,0])
});
test('单桌、奇数末桌不要求等不存在的客人，建议时间两端都能稳定拿到三星',()=>{
 const one=C.analyze(C.demo(P,tickets([0]))).rows[0];
 assert.match(one.link,/无需配对/);
 assert.match(C.analyze(C.demo(P,tickets([2,0,3]))).rows.at(-1).link,/单独出菜/);
 for(const slow of [false,true])for(let d=0;d<6;d++){
  const orders=tickets([d]),[r]=C.analyze(C.demo(P,orders,slow)).rows;
  const times=r.timing.match(/\d+\.\d\d/g).map(Number);assert.equal(times.length,2);
  for(const t of times){
   const c=R.practice(P,orders,slow);heat(c,0);c.update(t);assert.ok(c.use(0).good)
  }
 }
});

test('触控火候复盘标明灶位和换味，不丢失标准或舒缓模式的起锅区间',()=>{
 for(const slow of [true,false])for(let d=0;d<6;d++){
  const orders=tickets([d,(d+1)%6,(d+2)%6]),run=R.practice(P,orders,slow);
  for(const k of [0,1]){
   if(run.state.stoves[k].order.fav==='light')run.season(k);
   run.use(k)
  }
  run.update(2.5);run.close();
  const r=C.analyze(run.state).rows;
  for(const [i,o] of r.entries()){
   const a=C.cues(o,false),b=C.cues(o,true);
   assert.doesNotMatch(JSON.stringify(b),/[ADEQ]/);
   assert.deepEqual(b.timing.match(/[0-9.]+/g),a.timing.match(/[0-9.]+/g));
   if(i<2){
    assert.ok(b.timing.startsWith(i?'右灶':'左灶'));assert.equal(b.fire,(i?'右灶':'左灶')+' 起锅');
    assert.ok(a.flavor.includes(i?'E':'Q'));assert.ok(b.flavor.includes('点调味换成'))
   }else {assert.equal(b.fire,'');assert.equal(b.timing,'先出菜的灶接下一桌')}
  }
 }
});
