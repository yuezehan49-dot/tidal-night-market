'use strict';
const test=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const P=require('../model'),C=require('../marketCycle'),N=require('../nightEvents'),E=require('./entry');
const G=require('../guidebook'),B=require('../counter'),R=require('../rush'),Book=require('../mealReceipt');
const read=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
test('经营联检 · 90 个旧起点逐菜预订，跨日读回和承诺的鱼群、桌数、价格一致',()=>{
 const recipes=new Set(),all=E.list(P);
 for(const card of all){
  const g=E.at(card.hash,P).record;
  if(!C.begin(g))continue;
  const wallet=g.coins,food=g.stock.slice();
  for(const dish of C.candidates(g,P)){
   recipes.add(dish);
   const p={day:g.day+1,dish,rate:dish%3,qty:dish+1};
   a.ok(C.plan(g,P,p.day,p));
   const expected=C.forecast(g,p.day),night=read(g);
   a.deepEqual(g.stock,food);a.equal(g.coins,wallet);a.equal(C.intended(g,p.day).dish,dish);
   P.sleep(night);
   const next=read(night);
   a.deepEqual(C.intended(next),p,card.code);a.deepEqual(C.forecast(next),expected,card.code);
   a.equal(C.left(next,dish),expected.target)
  }
 }
 a.equal(recipes.size,6);a.equal(all.length,90)
});
test('经营联检 · 六种事件选择 × 三档价 × 六道菜 × 六档份数，实际收费、折扣上限、预留鱼逐项对账',()=>{
 for(const entry of N.entries)for(const k of [0,1]){
  const start=E.coast('#tune='+entry.id,P).record;
  a.ok(N.respond(start,N.pending(start),k));
  const option=entry.choices[k];
  for(const [rate,r] of C.rates.entries())for(let dish=0;dish<6;dish++)for(let qty=1;qty<=6;qty++){
   const g=structuredClone(start),p={day:g.day,dish,qty,rate};
   a.ok(C.plan(g,P,g.day,p));
   const pre=g.coins,stock=g.stock.slice(),shipment=P.crewManifest(g),{held,extra}=B.pantry(g);
   const f=C.forecast(g),n=Math.min(6,Math.max(2,f.base+option.traffic+r.traffic));
   const num=Math.min(qty,n,dish>=1&&dish<=3?extra[dish]:P.total(extra));
   a.equal(f.seats,n);
   const game=R.create(g,P,{pool:extra});a.equal(game.state.orders.length,n);
   for(let i=0;i<n;i++){
    const side=i%2,pan=game.state.stoves[side];
    if(i<num)a.equal(pan.order.dish,dish);
    if(pan.taste!==pan.order.fav)game.season(side);
    a.equal(game.use(side).type,'started');
    game.update(pan.order.seconds*.65*game.state.pace);
    const plate=game.use(side);a.equal(plate.quality,3);a.ok(plate.matched)
   }
   const check=Book.shift(game.state).summary;
   a.equal(check.money.event,Math.min(3,n)*option.price);
   a.equal(check.money.tide,num*(r.coins+(dish===f.fish?6:0)));
   const bill=P.stockBill(game.state.receipts);
   a.equal(check.amount,g.coins-pre);a.equal(P.total(bill.used),n);
   a.equal(bill.received,P.total(shipment));a.equal(bill.after,P.total(g.stock));
   a.deepEqual(g.stock,stock.map((amt,i)=>amt+shipment[i]-bill.used[i]));
   a.ok(held.every((v,i)=>g.stock[i]>=v));
   a.equal(read(g).coins,g.coins)
  }
 }
});
function planner(g,offset=0,departDay=g.day){
 const win={},state={saves:0},ops=new Map();
 vm.runInNewContext(fs.readFileSync(require.resolve('../marketCycleUI.js'),'utf8'),{
  window:win,Port:P,TideCoast:require('../coast'),TideMarketCycle:C,TideNight:N,TideRevival:require('../revival'),TideCounter:B
 });
 const node={focus(){},setAttribute(){}};
 const ctx={
  overlay:{querySelectorAll(){return []},querySelector(){return node}},
  panel(name,id,html){state.body=html},
  action(text,run,cls,disabled){
   if(!disabled)ops.set(text,run);else ops.delete(text);return '<button>'+text+'</button>'
  },
  icon(){return ''},back(){state.left=true},sound(){},save(){state.saves++},
  departDay,study(id,close){state.target=id;state.close=close},
  sleep(cancel){state.rest=cancel},stove(){state.open=true}
 };
 win.TideCycleUI.open(g,ctx,offset);
 state.has=text=>ops.has(text);
 state.press=text=>{const run=ops.get(text);a.ok(run,text);ops.clear();run()};
 return state
}
test('经营联检 · 试算不预订，快捷确认先记菜单，再进入双灶或睡前确认',()=>{
 const g=E.coast('#tune=calendar',P).record;C.begin(g);
 const original=structuredClone(g),first=planner(g);
 first.press('进双灶');a.ok(first.open);a.deepEqual(g,original);
 const next=planner(g,1);next.press('＋');next.press('定好并过夜');
 a.equal(C.intended(g,g.day+1).qty,4);a.equal(next.saves,1);
 next.rest();a.match(next.body,/主打已记下/);a.equal(g.day,original.day);
 const today=planner(g);today.press('−');today.press('定好并进双灶');
 a.equal(C.intended(g).qty,2);a.equal(today.saves,1);a.ok(today.open);
 a.deepEqual(g.stock,original.stock);a.equal(g.coins,original.coins);
 const revise=planner(g);revise.press('＋');revise.press('更新主打');a.equal(C.intended(g).qty,3);
 revise.press('撤下主打');revise.press('进双灶');a.equal(C.intended(g),null);
 P.sleep(g);a.equal(C.intended(g).qty,4)
});
test('经营联检 · 可选海岸验收入口不借用正式进度，手册能搜到玩法和地点',()=>{
 for(const id of ['rod','calendar','weather','critic','trouble','home','score']){
  const tag='#tune='+id,g=E.coast(tag,P).record;g.coins=0;
  a.notEqual(E.coast(tag,P).record.coins,0);a.equal(E.at(tag,P),null)
 }
 for(const invalid of ['#tune=','?tune=home','#tune=rod/','#tune=weather&coins=1000','#walk=trouble','#tune=__proto__'])a.equal(E.coast(invalid,P),null);
 for(const [q,id] of [['鱼饵','rodDuel'],['提竿','rodDuel'],['客满','dinnerMusic'],['明日鱼情','tideBusiness'],['主打菜','tideBusiness'],['美食家暗访','incident'],['天气突变','incident'],['醉汉闹事','incident'],['住处','houseWalk']])a.equal(G.find(q)[0]?.id,id,q)
});

test('经营联检 · 美食家奖励只算最高预估，主打和临时事件不会改掉次日的长期定价',()=>{
 const Cookbook=require('../cookbook'),Buzz=require('../marketBuzz');
 const g=E.coast('#tune=critic',P).record;
 const prices=()=>Buzz.board(g).map(row=>row.base),regular=prices(),plain=P.menuPrice(g,0);
 a.ok(N.respond(g,N.pending(g),1));a.equal(N.remaining(g),3);
 a.ok(C.plan(g,P,g.day,{day:g.day,dish:0,qty:3,rate:2}));
 a.deepEqual(prices(),regular);
 for(let i=0;i<3;i++){
  const card=Cookbook.card(g,0);
  a.equal(card.low.base,plain+18);a.equal(card.top.base,card.low.base+12);
  a.equal(card.low.base,P.menuPrice(g,0));
  a.equal(N.remaining(g),3-i);
  const result=P.serve(g,0,0,i===1?3:1,'light','light');
  a.equal(result.quote.base,card.low.base+(i===1?12:0))
 }
 a.equal(N.remaining(read(g)),0);
 const v=Cookbook.card(g,0);
 a.equal(v.top.base,v.low.base);a.equal(v.low.base,plain);
 P.sleep(g);a.equal(P.menuPrice(g,0),plain);a.deepEqual(prices(),regular)
});

test('经营联检 · 备料缺口直达对应鱼群，出航日错开或已补齐时不误导玩家',()=>{
 const g=E.coast('#tune=calendar',P).record;C.begin(g);
 const p={day:g.day,dish:2,rate:1,qty:3};
 a.ok(C.plan(g,P,p.day,p));const before=structuredClone(g);
 const page=planner(g);page.press('找月光鱿');
 a.equal(page.target,2);page.close();a.ok(page.has('找月光鱿'));
 a.deepEqual(g,before);a.equal(page.saves,0);
 a.ok(!planner(g,0,g.day+1).has('找月光鱿'));
 a.ok(C.plan(g,P,p.day+1,{...p,day:p.day+1}));
 a.ok(planner(g,1,g.day+1).has('找月光鱿'));
 g.stock[2]+=3;a.ok(!planner(g).has('找月光鱿'))
});
