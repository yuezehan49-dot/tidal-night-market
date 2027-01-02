'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),C=require('../marketCycle'),B=require('../counter'),R=require('../rush');
const K=require('../sousChef'),N=require('../nightEvents'),E=require('./entry'),Coast=require('../coast');
const fresh=(scene='calendar')=>{const g=E.coast('#tune='+scene,P).record;C.begin(g);return g};
const next=g=>{const v=structuredClone(g);P.sleep(v);return v};
const preset=(g,dish=2,rate=2,qty=3)=>({day:g.day,dish,rate,qty});
const compare=(g,p)=>C.compare(g,P,p,B.pantry(g),R.plan);
const load=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
function menu(g){
 const game=R.create(g,P,{count:6,pool:B.pantry(g).extra});
 const prior=[0,0,0,0,0,0],dish=C.intended(g).dish;
 return (game?.state.orders||[]).map((o,i)=>{
  const n=prior[o.dish]++;
  return {dish:o.dish,fish:o.fish,price:P.menuPrice(g,o.dish,n,i),main:o.dish===dish&&C.left(g,dish,n)>0}
 })
}
test('明晚三档同步试算，现货与补齐两份菜单分别进入真实双灶，查看不占库存或自动承诺',()=>{
 const g=fresh(),before=structuredClone(g),v=next(g),p=preset(v),base=structuredClone(v);
 const t=compare(v,p);
 a.deepEqual(t.choices.map(q=>q.seats),[6,5,3]);a.deepEqual(t.choices.map(q=>q.unit),[83,87,99]);
 a.deepEqual(t.choices.map(q=>q.current.base),[344,293,211]);
 a.deepEqual(t.choices.map(q=>q.filled.base),[83*3+41+53+55,355,297]);
 a.equal(t.fullQty,3);a.equal(t.stockQty,1);
 for(const q of t.choices){
  const live=structuredClone(g);
  a.ok(C.plan(live,P,p.day,{...p,rate:q.rate}));P.sleep(live);
  const saved=load(live);
  a.equal(C.forecast(saved).seats,q.seats);a.equal(P.menuPrice(saved,p.dish),q.unit);
  a.deepEqual(menu(saved),q.current.rows);saved.stock[q.targetFish]+=q.catchCount;
  a.deepEqual(menu(saved),q.filled.rows)
 }
 a.deepEqual(v,base);a.deepEqual(g,before)
});
test('六道菜、三档定价、三种份额连续推演四周，明日鱼情、客流、按现货排菜均与次日相符',()=>{
 let g=fresh();
 for(let day=0;day<28;day++){
  const v=next(g),report=C.forecast(g,g.day+1);
  a.equal(C.forecast(v).fish,report.fish);a.equal(C.forecast(v).base,report.base);
  a.deepEqual(Coast.survey(v,'D').shoals.slice(-3),C.shoals(v));
  for(const id of C.candidates(v,P))for(const qty of [1,3,6]){
   const draft=preset(v,id,0,qty),table=compare(v,draft);
   for(const t of table.choices){
    const day={...g,tide:{...g.tide}};
    a.ok(C.plan(day,P,v.day,{...draft,rate:t.rate}));
    const live=next(day);a.equal(C.forecast(live).seats,t.seats);
    a.deepEqual(menu(live),t.current.rows);a.equal(t.current.base,t.current.rows.reduce((n,row)=>n+row.price,0));
    a.ok(t.current.featured<=t.remaining);a.ok(t.current.count<=t.seats);
    live.stock[t.targetFish]+=t.catchCount;a.deepEqual(menu(live),t.filled.rows)
   }
  }
  g=v
 }
});
test('真实自动连做小票，补鱼前后两套底价均只比基础菜钱，火候与调味按上桌另计',()=>{
 for(const added of [false,true]){
  const g=next(fresh()),p=preset(g),q=compare(g,p).picked,plan=added?q.filled:q.current;
  a.ok(C.plan(g,P,g.day,p));if(added)g.stock[q.targetFish]+=q.catchCount;
  const game=R.create(g,P,{count:6,pool:B.pantry(g).extra}),coins=g.coins;
  a.ok(game.delegate(0,'auto',true));a.ok(game.delegate(1,'auto',true));game.update(33);
  a.ok(game.state.ended);a.equal(game.state.receipts.length,plan.count);
  const settled=game.state.receipts.reduce((n,b)=>n+b.quote.base,0);
  a.equal(settled,plan.base);a.equal(K.shiftNet(game.state),g.coins-coins);
  a.equal(settled,added?297:211);a.equal(K.shiftNet(game.state),settled+42)
 }
});
test('晚市三类事件的六种应对只改有效档位，三星加赏和过期调价都不虚增基础菜钱',()=>{
 for(const scene of ['weather','critic','trouble'])for(const answer of [0,1]){
  const g=fresh(scene);a.ok(N.respond(g,N.pending(g),answer));
  const p=preset(g,0,1,6),before=structuredClone(g);
  for(const offer of compare(g,p).choices){
   const v=structuredClone(g);
   a.ok(C.plan(v,P,v.day,{...p,rate:offer.rate}));
   a.deepEqual(menu(v),offer.current.rows);
   a.equal(offer.unit,P.dishQuote(v,p.dish,1,false).base);
   a.equal(offer.seats,C.forecast(v).seats);a.equal(N.effect(next(v)),null)
  }
  a.deepEqual(g,before)
 }
});
test('旧单欠鱼先补，主打只算可用数，指定鱼缺货不会挪用备菜单或偷加现货桌',()=>{
 const g=next(fresh()),p=preset(g);
 g.rush.queue=[{fish:2,dish:2,guest:0},{fish:2,dish:2,guest:1}];
 const before=structuredClone(g),t=compare(g,p),q=t.picked;
 a.equal(t.stockQty,0);a.equal(q.owed,1);a.equal(q.missing,3);a.equal(q.catchCount,4);
 a.equal(q.current.featured,0);a.equal(q.filled.featured,3);
 a.deepEqual(g,before);
 g.stock=[0,1,0,0];const empty=compare(g,p).picked;
 a.equal(empty.current.count,0);a.equal(empty.current.base,0);a.equal(empty.filled.count,3);
 g.stock[2]+=empty.catchCount;a.equal(B.pantry(g).held[2],2);a.equal(B.pantry(g).extra[2],3)
});
test('海图跟随当晚主打、实际鱼篓和当天派送，主打已满就停，明晚计划不提前接管',()=>{
 const g=fresh(),p={...preset(g),day:g.day+1};
 const s={xp:g.xp,rank:P.rank(g.xp),bag:[0,0,0,0]};
 a.ok(C.plan(g,P,p.day,p));a.equal(C.atSea(g,P,B.pantry,s),null);
 P.sleep(g);const start=structuredClone(g);
 for(let n=0;n<4;n++){
  s.bag[2]=n;const goal=C.atSea(g,P,B.pantry,s);
  a.equal(goal.missing,Math.max(0,2-n));a.equal(goal.id,2);a.equal(goal.locked,false)
 }
 a.deepEqual(g,start);
 s.bag[2]=0;g.crewAway=true;g.crewCatch=5;
 a.equal(C.atSea(g,P,B.pantry,s).missing,0);
 P.evening(g);a.equal(C.atSea(g,P,B.pantry,s).missing,0);
 for(let i=0;i<3;i++)a.ok(P.serve(g,2,2,2,'light','light'));
 a.equal(C.atSea(g,P,B.pantry,s),null)
});
test('灵活用料优先选可捕且旧单欠量最少的鱼，固定搭配不给未达等级的追踪入口',()=>{
 const g=next(fresh());g.xp=0;g.stock=[0,0,0,0];
 const p=preset(g,0,1,4),q=compare(g,p).picked;
 a.equal(q.canCatch,true);a.ok(q.targetFish<=1);
 a.ok(C.plan(g,P,g.day,preset(g,3)));
 const s={xp:0,rank:1,bag:[0,0,0,0]};
 a.equal(C.atSea(g,P,B.pantry,s).locked,true);s.xp=30;s.rank=3;
 a.equal(C.atSea(g,P,B.pantry,s).locked,false)
});
test('开席后日历只读已排计划，撤单、错日、越界份数和重复浏览都不会更改今天的价格',()=>{
 const g=next(fresh()),p=preset(g);a.ok(C.plan(g,P,g.day,p));
 a.ok(P.serve(g,2,2,3,'spicy','spicy'));a.equal(C.locked(g),true);
 const original=structuredClone(g),t=compare(g,p);
 a.equal(t.choices.filter(Boolean).length,1);a.equal(t.picked.remaining,2);
 for(const patch of [{qty:7},{dish:7},{rate:0},{qty:0},{day:g.day+1}])a.equal(compare(g,{...p,...patch}),null);
 a.equal(C.plan(g,P,g.day,null),false);a.deepEqual(g,original)
});
