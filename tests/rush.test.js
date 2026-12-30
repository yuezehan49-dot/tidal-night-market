'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),R=require('../rush');
require('./checkpoints.js');
const stage=n=>TideReview.make(n,P);
const load=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
function fire(r,i,match=true){
 const s=r.state.stoves[i];assert.ok(s);
 if((s.order.fav==='spicy')===match)assert.ok(r.season(i));
 assert.equal(r.use(i).type,'started');
 assert.equal(r.use(i),null)
}
function all(r,relaxed=false){
 while(r.state.stoves.some(Boolean)){
  const ready=r.state.stoves.map((s,i)=>s?i:-1).filter(i=>i>=0);
  ready.forEach(i=>fire(r,i));
  const upper=Math.min(...ready.map(i=>r.state.stoves[i].order.seconds))*.76;
  const lower=Math.max(...ready.map(i=>r.state.stoves[i].order.seconds))*.54;
  assert.ok(upper>=lower,'同开火时三星区应有交集');
  r.update((upper+lower)*.5*(relaxed?1.5:1));
  for(const i of ready){
   const m=r.use(i);assert.ok(m?.good);assert.equal(m.quality,3)
  }
 }
}
test('原料分配覆盖 256 种库存、每种旧配方和新配方，预览不会动鱼，也不会误触怪味汤',()=>{
 for(let n=0;n<256;n++)for(const fixture of [3,16]){
  const g=stage(fixture);g.stock=[n%4,(n>>2)%4,(n>>4)%4,(n>>6)%4];
  const before=JSON.stringify(g),orders=R.plan(g,P,6),m=P.total(g.stock);
  assert.equal(orders.length,m<2?0:Math.min(m,6));
  assert.deepEqual(R.plan(g,P,3),orders.slice(0,3));
  assert.equal(JSON.stringify(g),before);
  const stock=g.stock.slice();
  for(const o of orders){
   assert.ok(P.recipes(g)[o.dish]);
   assert.ok(o.dish!==5||g.soup);assert.ok(--stock[o.fish]>=0);
   if([1,2,3].includes(o.dish))assert.equal(o.fish,o.dish)
  }
  if(m<2){assert.equal(R.create(g,P),null);continue}
  const r=R.create(g,P,{count:6});all(r);assert.deepEqual(g.stock,stock);
  assert.deepEqual(load(g).rush,g.rush)
 }
 assert.equal(R.create(stage(1),P),null)
});
test('两口锅独立操作，标准和舒缓均可用六尾鱼做三对完美出菜，每单只结算一次',()=>{
 for(const relaxed of [false,true]){
  const g=stage(16),revenue=g.revenue,coins=g.coins;
  const r=R.create(g,P,{count:6,relaxed});all(r,relaxed);
  assert.ok(r.state.ended);assert.equal(r.state.earned,466);
  assert.deepEqual(load(g).rush,{served:6,completed:1,gold:6,pairs:3,chain:6,tips:58,bonus:0});
  const done=JSON.stringify(g);assert.equal(P.total(g.stock),0);
  assert.equal(g.revenue-revenue,466);assert.equal(g.coins-coins,466);
  for(const k of [0,1]){assert.equal(r.use(k),null);assert.equal(r.season(k),false)}
  r.update(999);r.close();assert.equal(JSON.stringify(g),done)
 }
});
test('暂停和提前收摊保留已上桌收益，没上桌的不扣食材、葱花或钱',()=>{
 const g=stage(16);g.room.owned.push('green');g.room.herbs=2;
 const r=R.create(g,P);fire(r,0);fire(r,1);
 const original=JSON.stringify(g);
 r.update(.8);r.pause(true);const heat=r.state.stoves[0].heat;
 for(const dt of [10,-1,NaN,1e6])r.update(dt);
 assert.equal(r.use(1),null);assert.equal(r.season(0),false);assert.equal(r.state.stoves[0].heat,heat);
 assert.equal(JSON.stringify(g),original);
 r.pause(false);r.update(2.5);
 const first=r.use(0);assert.equal(first.herbs,5);assert.equal(g.room.herbs,1);
 r.close();assert.equal(r.use(1),null);r.update(20);
 const back=load(g);assert.equal(back.coins,205);assert.equal(back.rush.served,1);
 assert.equal(back.rush.completed,0);assert.equal(P.total(back.stock),5);assert.equal(back.room.herbs,1)
});
test('口味不符和错过火候中断连中，慢半拍不计双锅奖励，改单不会把一桌算成两对',()=>{
 const g=stage(16),r=R.create(g,P,{count:6});
 fire(r,0);fire(r,1,false);r.update(3.3);assert.equal(r.use(0).tip,2);
 assert.equal(r.use(1).tip,0);assert.equal(r.state.chain,0);
 fire(r,0);r.update(3.6);assert.ok(r.use(0).good);
 fire(r,1);r.update(3);assert.ok(r.use(1).good);assert.equal(r.state.pairs,0);
 fire(r,1);r.update(16);assert.equal(r.use(1).quality,1);
 assert.equal(r.state.chain,0);assert.equal(g.rush.chain,2);assert.equal(g.rush.gold,3)
});
test('旧档补空的双灶记录，超额、负数、伪造的连中和双锅数都拒绝',()=>{
 const g=stage(16);delete g.rush;const v=load(g);assert.deepEqual(v.rush,R.fresh());
 for(const invalid of [{served:-1},{served:500},{completed:1},{tips:1},{served:1,gold:1,pairs:1},{chain:7},{served:1,gold:2}]){
  assert.throws(()=>load({...g,rush:{...R.fresh(),...invalid}}))
 }
});

test('自排菜单先留指定鱼再给家常菜分配原料，核对两至六桌全部 55,980 种菜序',()=>{
 const g=stage(16);g.stock=[1,1,1,1];const pool=[6,6,6,6];
 const demo=R.compose(g,P,[0,2,1,3]);
 assert.deepEqual(demo.orders.map(o=>o.fish),[0,2,1,3]);
 g.stock=[0,1,1,1];assert.deepEqual(R.compose(g,P,[0,1,2]).orders.map(o=>o.fish),[3,1,2]);
 g.stock=pool.slice();const snapshot=structuredClone(g);
 let count=0;
 for(let size=2;size<=6;size++)for(let k=0;k<6**size;k++){
  const menu=Array.from({length:size},(_,i)=>Math.floor(k/6**i)%6);
  const result=R.compose(g,P,menu),used=pool.slice();let total=0;
  assert.ok(result.ready);
  for(let i=0;i<size;i++){
   const item=result.orders[i];assert.equal(item.id,i+1);assert.equal(item.dish,menu[i]);
   if(item.dish>=1&&item.dish<=3)assert.equal(item.fish,item.dish);
   assert.ok(--used[item.fish]>=0);
   total+=P.mealPrice[item.dish]
  }
  assert.equal(result.price,total);assert.deepEqual(result.left,used);count++
 }
 assert.equal(count,55980);assert.deepEqual(g,snapshot)
});
test('自排菜单六道菜全部上桌记住菜序，下一场重新配料，提前收摊不覆盖',()=>{
 let g=stage(16);
 const menu=[0,1,2,3,4,5],r=R.create(g,P,{dishes:menu});
 assert.equal(r.state.custom,true);all(r);assert.equal(r.state.earned,470);assert.equal(r.state.tips,58);
 assert.deepEqual(g.rush.menu,menu);assert.equal(P.total(g.stock),0);g=load(g);
 const shortage=R.compose(g,P,g.rush.menu);assert.equal(shortage.ready,false);
 assert.deepEqual(shortage.missing,[0,1,1,1]);assert.equal(shortage.other,3);
 assert.equal(R.create(g,P,{dishes:g.rush.menu}),null);
 g.stock=[4,4,4,4];const other=R.create(g,P,{dishes:[2,1,0]});fire(other,0);other.update(4);
 assert.equal(other.use(0).quality,3);other.close();g=load(g);
 assert.deepEqual(g.rush.menu,menu);assert.deepEqual(g.stock,[4,4,3,4]);assert.equal(g.rush.completed,1);
 const automatic=R.create(g,P,{count:3});all(automatic);assert.deepEqual(load(g).rush.menu,menu)
});
test('自排菜单禁用未会菜、未用单灶触发的怪味汤、伪造菜单和被预留的原料',()=>{
 const g=stage(3);
 for(const dishes of [[0],[1,2],[3,1],[0,4],[5,0],[1,1,1],[0,-1],['1',1],[[2],0],[0,6],[0,0,0,0,0,0,0],{},new Array(2)]){
  assert.equal(R.create(g,P,{dishes}),null)
 }
 assert.equal(R.create(g,P,{dishes:[1,0],pool:[2,0,0,0]}),null);
 for(const pool of [[],[2,2,0,0,0],[1,1,0,5],new Array(4)])assert.equal(R.compose(g,P,[0,0],pool),null);
 const r=R.create(g,P,{dishes:[0,1]});all(r);const sample=load(g);
 for(const menu of [[1,2],[1,4],[5,5],[1],null,{},new Array(2),[7,1],[0,0,0]]){
  assert.throws(()=>load({...sample,rush:{...sample.rush,menu}}))
 }
});

test('墨汁面和姜汁鱼饭开火后分别起锅，首轮先右后左，新桌口味换边仍能拿三对',()=>{
 for(const relaxed of [false,true]){
  const g=stage(16);g.day=6;g.served=7;g.rush.completed=1;
  const r=R.create(g,P,{relaxed,dishes:[2,4,1,5,3,0]}),s=r.state,clock=relaxed?1.5:1;
  assert.equal(s.pace,clock);
  for(let n=0;n<3;n++){
   const cold=[R.signals(s,0),R.signals(s,1)];
   assert.equal(cold[0].matched,n===0);assert.equal(cold[1].matched,n!==0);
   for(let k=0;k<2;k++){
    assert.equal(cold[k].stage,'cold');
    if(!cold[k].matched)r.season(k);
    assert(R.signals(s,k).matched);r.use(k)
   }
   const first=cold[0].untilGreen<cold[1].untilGreen?0:1,other=1-first;
   r.update(cold[first].untilGreen+.03);
   assert.equal(R.signals(s,first).stage,'ready');assert(r.use(first).good);
   const open=R.signals(s,other);
   assert(Math.abs(open.pair-R.pairTime*clock)<1e-5);
   r.pause(true);r.update(12);assert.deepEqual(R.signals(s,other),open);r.pause(false);
   r.update(open.untilGreen+.1);
   assert(r.use(other).pair);
  }
  assert.equal(s.pairs,3);assert.equal(s.chain,6);assert.equal(s.tips,58);assert.equal(R.signals(s,1),null)
 }
});
test('非三星、口味错误、已过火或来不及起锅时不提示双锅小费',()=>{
 for(const desc of ['over','wrong','early','cold']){
  const g=stage(16),r=R.create(g,P,{dishes:[0,0]});
  fire(r,0,desc!=='wrong');if(desc!=='cold')fire(r,1);
  r.update(desc==='early'?1.9:3.4);r.use(0);
  if(desc==='over')r.update(.9);
  assert.equal(R.signals(r.state,1).pair,0,desc)
 }
})

const Loyal=require('../regulars'),Cash=require('../ledger');
function five(total=2){
 const g=stage(10);
 g.stock=[total+5,1,1,1];g.soup='spicy';g.ginger=true;
 for(let i=0;i<5;i++)assert.ok(Loyal.serve(g,P,i,0,0,3,Loyal.patrons[i].fav));
 P.sleep(g);return load(g)
}
test('熟客双灶按到店顺序分鱼，指定排桌可交换同种鱼，未来预约、无鱼与重复客人不可强开',()=>{
 const g=five(1),copy=structuredClone(g),plan=R.reservations(g,P);
 assert.deepEqual(plan.seats,[0,1,2,3]);assert.deepEqual(plan.left,[0,0,0,0]);
 assert.equal(plan.cards[4].canAdd,false);
 const other=R.reservations(g,P,[4,0]);
 assert.deepEqual(other.used,[1,1,0,0]);assert.equal(other.cards[1].canAdd,false);
 assert.deepEqual(other.orders.map(o=>o.regular),[4,0]);
 assert.equal(other.orders[0].client,'守灯人');assert.equal(other.orders[0].fav,'spicy');
 for(const seats of [[],[1],[0,0],[1,4],[1,2,3,4,0],[0,7],[0,'1'],{},[NaN,0],[0,1,2,3,4,0],Array(3)]){
  assert.equal(R.create(g,P,{seats}),null)
 }
 assert.equal(R.create(g,P,{seats:[0,1],dishes:[0,1]}),null);
 assert.deepEqual(g,copy);
 g.regulars[0].order.day=g.day+1;g.regulars[0].lastDay=g.day;
 const tomorrow=load(g);
 assert.equal(R.create(tomorrow,P,{seats:[0,1]}),null);
 assert.equal(R.reservations(tomorrow,P).later,1);
 assert.equal(R.reservations(tomorrow,P).cards.some(q=>q.id===0),false)
});
test('五位熟客 120 种排桌顺序各试普通和舒缓。履约与单灶一致，菜钱、赏钱、双锅小费独立入账',()=>{
 const permutations=ids=>ids.length?ids.flatMap(id=>permutations(ids.filter(i=>i!==id)).map(row=>[id,...row])):[[]];
 const rows=permutations([0,1,2,3,4]);assert.equal(rows.length,120);
 const template=five();
 for(const seats of rows)for(const relaxed of [false,true]){
  const g=structuredClone(template),single=structuredClone(template),base=g.coins;
  const r=R.create(g,P,{seats,relaxed});
  assert.ok(r.state.regular);assert.equal(r.state.custom,false);
  for(const id of seats){
   const q=Loyal.get(single,id);
   assert.ok(Loyal.serve(single,P,id,q.dish,q.fish,3,q.client.fav,q.day))
  }
  all(r,relaxed);
  const s=r.state;
  assert.equal(s.ended,true);assert.equal(s.tips,42);assert.equal(s.loyal,50);assert.equal(s.pairs,2);
  assert.deepEqual(s.receipts.map(m=>m.order.regular),seats);
  assert.equal(g.coins,single.coins+s.tips);assert.equal(g.coins-base,s.earned);
  assert.deepEqual(g.regulars,single.regulars);assert.deepEqual(g.stock,single.stock);
  assert.deepEqual(g.dishes,single.dishes);assert.equal(g.served,single.served);
  assert.equal(g.rush.tips,42);assert.equal(g.rush.completed,1);
  const {money,fish}=Cash.open(g);
  assert.equal(money.loyal,50);assert.equal(money.rush,42);
  assert.equal(money.meal+money.loyal+money.rush,s.earned);
  assert.deepEqual(fish.cook,[2,1,1,1]);assert.deepEqual(s.receipts.map(m=>m.booked.day),Array(5).fill(g.day+1));
  assert.deepEqual(load(g),g);
  assert.equal(R.create(g,P,{seats}),null)
 }
});
test('中途关火只收上桌的菜，另一灶可以留单。伙计卸货与每日自动存档均不重发',()=>{
 const g=five(1);g.crew=true;P.dispatchCrew(g);
 const seats=[4,0,3,2],before=g.coins,backup=structuredClone(g.regulars);
 const r=R.create(g,P,{seats});
 fire(r,0);fire(r,1);
 assert.equal(r.pause(true),true);r.update(25);assert.equal(r.use(0),null);
 assert.deepEqual(g.regulars,backup);assert.equal(g.coins,before);assert.equal(g.crewAway,true);
 r.pause(false);r.update(3.3);
 const bill=r.use(0);assert.ok(bill.good&&bill.stock.delivered);
 assert.equal(bill.loyal,10);assert.equal(bill.tip,2);assert.equal(g.coins,before+bill.earned+2);
 const received=load(g);assert.deepEqual(received.stock,[2,2,1,1]);
 assert.equal(received.crewLast,g.day);assert.equal(received.crewCount,3);
 assert.ok(!Loyal.get(g,4).due);assert.ok(Loyal.get(g,1).due);
 assert.equal(r.pause(true),true);r.close();r.update(42);assert.equal(r.use(1),null);
 assert.deepEqual(g,received);assert.deepEqual(g.regulars.slice(0,4),backup.slice(0,4));
 assert.equal(g.rush.completed,0);assert.equal(g.rush.served,1);
 assert.deepEqual(R.reservations(received,P).seats,[0,1,2,3]);
 const finish=R.create(received,P,{seats:[1,3,2,0]});all(finish);
 assert.equal(received.crewCount,3);assert.deepEqual(received.stock,[1,1,0,0]);
 assert.equal(received.rush.served,5);assert.equal(received.rush.completed,1);
 assert.deepEqual(load(received),received)
});
test('起锅时再对预约和日期。误调味不会预约下一桌，也不花掉别人的原料',()=>{
 const g=five(),r=R.create(g,P,{seats:[0,1]});
 fire(r,0,false);fire(r,1,true);r.update(3.21);
 const m=r.use(0);
 assert.equal(m.matched,false);assert.equal(m.loyal,0);assert.equal(m.tip,0);assert.equal(Loyal.get(g,0),null);
 const old=Loyal.get(g,1);assert.ok(Loyal.serve(g,P,1,old.dish,old.fish,3,old.client.fav,old.day));
 const seen=structuredClone(g);assert.equal(r.use(1),null);assert.deepEqual(g,seen);
 assert.equal(r.state.receipts.length,1);assert.deepEqual(load(g),g)
});
