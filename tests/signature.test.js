'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),Y=require('../revival'),M=require('../signature'),B=require('../fishBook'),F=require('../bonds'),X=require('../ledger'),E=require('./entry'),H=require('./revivalFixture');
const get=id=>E.at('#play='+id,P).record;
function setup(id='H02'){
 const g=get(id);
 if(!Y.started(g))assert.ok(Y.join(g));
 return g
}
const raw=(fish,stock)=>({shop:true,served:1,fishBook:{box:fish.map((id,n)=>({id,at:n,cm:10+n}))},revival:{start:1,stock,prep:[]}});
const all=[0,1,2,3,4,5];
test('备菜 1 至 6 份支持同菜重复、置顶和撤下。旧档缺省、跨天存读和非法值检查',()=>{
 for(const {code} of E.list(P)){
  const g=get(code);delete g.revival.prep;assert.deepEqual(H.roundTrip(g).revival.prep,[])
 }
 const g=setup();const copy=structuredClone(g);
 for(const i of [2,2,1,3,5,4])assert.ok(M.add(g,i));
 assert.equal(M.add(g,1),false);assert.equal(M.add(g,6),false);
 assert.ok(M.first(g,5));assert.deepEqual(g.revival.prep,[4,2,2,1,3,5]);
 assert.ok(M.remove(g,2));assert.deepEqual(g.revival.prep,[4,2,1,3,5]);
 const a=H.roundTrip(g);P.sleep(a);assert.deepEqual(H.roundTrip(a).revival.prep,g.revival.prep);
 for(const v of [null,7,{},'1',[0,0,0,0,0,0,0],[-1],[6],[.5],['1'],[false],[null],[NaN],Array(1)]){
  assert.ok(!M.change(g,v));assert.throws(()=>P.readProgress({...g,revival:{...g.revival,prep:v}}),TypeError)
 }
 const old=get('H02');assert.equal(M.add(old,2),false);old.revival.prep=[0];assert.throws(()=>P.readProgress(old),TypeError);
 assert.ok(M.change(g,[]));assert.deepEqual(g,copy)
});
test('金鲷优先留给海王诞，灯笼鱿留给捞面，共用的鱼不可同时入两单',()=>{
 const g=raw([15,22,13,16],[4,4,4]);M.change(g,[1,0,4,2]);
 const a=M.plan(g);
 assert.deepEqual(a.rows.map(q=>q.item?.id),[13,16,15,22]);
 assert.equal(a.ready,4);assert.equal(a.kept,4);assert.equal(a.loose.length,0);
 for(const row of a.rows)assert.equal(a.owner(row.item),row);
 M.change(g,[4,4,2,2,2,0]);
 const b=M.plan(g);assert.deepEqual(b.rows.map(q=>q.item?.id),[15,undefined,22,undefined,undefined,16]);
 assert.equal(b.fishGap,3);assert.equal(b.ready,3);
 assert.deepEqual(b.gap,[0,0,1]);assert.equal(b.cost,10)
});
test('姜和椒各只剩一份时优先凑足两道，数量相同按单上先后分配',()=>{
 const g=raw([15,16,11],[0,1,1]);
 for(const list of [[4,0,2],[4,2,0],[2,4,0]]){
  const p=M.plan(g,list);assert.equal(p.ready,2);
  assert.deepEqual(p.rows.filter(q=>q.ready).map(q=>q.i).sort(),[0,2]);assert.equal(p.kept,3);
  assert.deepEqual(p.rows.find(q=>q.i===4).missing,[1,2])
 }
 M.change(g,[4,0]);assert.ok(M.plan(g).rows[0].ready);assert.ok(M.first(g,1));assert.ok(M.plan(g).rows[0].ready);
 assert.ok(!M.plan(g).rows[1].ready)
});
test('模拟 1200 份混合菜单逐项穷举食材最大可做量，实际安排不重复用鱼也不漏记香料',()=>{
 let seq=142;
 const rand=n=>((seq=Math.imul(seq,1664525)+1013904223>>>0)>>>8)%n;
 const pool=[0,3,4,8,11,13,14,15,16,18,21,22,23,24,31];
 function best(list,fish,stock,k=0){
  if(k>=list.length)return 0;
  let result=best(list,fish,stock,k+1);
  const d=Y.dishes[list[k]];
  if(d.need.some(i=>!stock[i]))return result;
  const more=stock.slice();for(const i of d.need)more[i]--;
  for(const [i,id] of fish.entries())if(d.ids.includes(id)){
   result=Math.max(result,1+best(list,fish.filter((x,j)=>j!==i),more,k+1))
  }
  return result
 }
 for(let n=0;n<1200;n++){
  const list=Array.from({length:rand(6)+1},()=>rand(6)),fish=Array.from({length:rand(8)},()=>pool[rand(pool.length)]);
  const stock=[rand(4),rand(4),rand(4)],g=raw(fish,stock),copy=structuredClone(g);
  const p=M.plan(g,list);
  assert.equal(p.ready,best(list,fish,stock));assert.equal(p.ready,p.rows.filter(q=>q.ready).length);
  assert.equal(p.kept,best(list,fish,[6,6,6]));
  assert.deepEqual(g,copy);
  const supply=p.rows.map(q=>q.item).filter(Boolean).concat(p.loose);
  assert.equal(new Set(supply).size,fish.length);assert.equal(supply.length,fish.length);
  for(const row of p.rows){
   assert.ok(!row.item||row.d.ids.includes(row.item.id));
   assert.deepEqual([...row.held,...row.missing].sort(),row.d.need.slice().sort())
  }
  for(let j=0;j<3;j++){
   assert.equal(p.held[j]+p.free[j],stock[j]);assert.equal(p.held[j]+p.gap[j],p.needs[j]);
   assert.equal(p.held[j],p.rows.filter(q=>q.held.includes(j)).length)
  }
 }
});

test('47 尾鲜箱留六卖余，保护整批和逐尾卖，跨页旧选择不能卖掉新库存',()=>{
 const g=setup(),box=g.fishBook.box.slice(),before=g.coins;
 assert.ok(M.change(g,all));
 const a=M.plan(g),cash=a.loose.reduce((s,x)=>s+B.price(g,x).total,0);
 assert.equal(a.kept,6);assert.equal(a.loose.length,41);
 const snapshot=structuredClone(g);
 for(const items of [box,[a.rows[0].item],[a.rows[1].item,a.loose[0]]])assert.equal(B.sell(g,items),false);
 assert.deepEqual(g,snapshot);assert.equal(B.sell(g,a.loose),cash);assert.equal(g.coins,before+cash);
 assert.equal(B.sell(g,a.loose),false);assert.equal(g.fishBook.box.length,6);
 const copy=H.roundTrip(g);assert.equal(M.plan(copy).kept,6);
 assert.equal(X.report(g)[0].deepSold,X.report(snapshot)[0].deepSold+41);
 const row=M.plan(copy).rows[4];assert.ok(M.remove(copy,row.slot));
 assert.equal(M.plan(copy).kept,5);assert.equal(M.plan(copy).loose.length,1);
 assert.ok(B.sell(copy,M.plan(copy).loose));assert.equal(H.roundTrip(copy).fishBook.box.length,5)
});
test('按缺口一次买齐 59 枚，临时改价或余额不足不扣钱。跨夜每做一份只销一张',()=>{
 const g=setup();M.change(g,all);const a=M.plan(g);const cash=g.coins;
 assert.equal(a.cost,59);assert.deepEqual(a.gap,[2,3,2]);
 const old=structuredClone(g);assert.equal(Y.restock(g,{...a,cost:58}),false);
 assert.equal(Y.restock(g,{...a,gap:[1,3,2]}),false);assert.deepEqual(g,old);
 const poor={...g,coins:58};assert.equal(Y.restock(poor,a),false);
 assert.equal(Y.restock(g,a),59);assert.equal(Y.restock(g,a),false);
 assert.equal(g.coins,cash-59);assert.equal(X.report(g)[0].money.spices,59);
 assert.deepEqual(g.revival.buys,[2,3,2]);assert.deepEqual(g.revival.harvest,[0,0,0]);
 assert.equal(M.plan(g).ready,6);assert.equal(Y.order(g,4,M.plan(g).rows[4].item),null);
 assert.ok(Y.festival(g));
 assert.equal(Y.order(g,5,M.plan(g).rows[5].item),null);
 const t=Y.order(g,4,M.plan(g).rows[4].item);assert.ok(t);assert.equal(t.slot,4);
 const bill=Y.finish(g,P,t,3,'spicy');assert.ok(bill.reserved&&bill.perfect);assert.equal(bill.reward,128);
 assert.equal(Y.finish(g,P,t,3,'spicy'),null);assert.deepEqual(g.revival.prep,[0,1,2,3,5]);
 assert.deepEqual(g.revival.stock,[2,2,1]);assert.equal(g.fishBook.box.length,46);assert.equal(g.revival.made[4],1);
 const h=H.roundTrip(g);P.sleep(h);const p=M.plan(h);
 assert.equal(p.ready,5);assert.equal(Y.order(h,3,p.rows[3].item),null);
 assert.ok(Y.finish(h,P,Y.order(h,2,p.rows[2].item),2,'spicy').reserved);assert.deepEqual(H.roundTrip(h).revival.prep,[0,1,3,5])
});
test('锁定一份料后，其他招牌、礼物和旧开火凭据都不会挪用。取消后照常可送',()=>{
 const g=setup();M.change(g,[4]);assert.ok(Y.restock(g,M.plan(g)));
 const fish=M.plan(g).rows[0].item;
 assert.equal(F.give(g,8,1,fish),false);assert.ok(!F.presents(g,8).includes(fish));
 assert.ok(!Y.usable(g,1).includes(fish));assert.equal(Y.order(g,1,fish),null);
 assert.equal(Y.order(g,0,Y.usable(g,0)[0]),null);
 assert.ok(!F.gifts(g,3)[1].enabled);assert.ok(!F.give(g,3,1));
 assert.ok(Y.festival(g));const old=Y.order(g,4,fish);assert.ok(old);
 assert.ok(M.add(g,1));assert.equal(Y.finish(g,P,old,3,'spicy'),null);
 assert.ok(M.change(g,[]));assert.ok(F.presents(g,8).includes(fish));
 assert.ok(F.give(g,8,1,fish));assert.ok(F.give(g,3,1));assert.equal(g.revival.stock[1],0);
 assert.equal(H.roundTrip(g).fishBook.box.length,46)
});
test('同款不同尺寸可自选，做一份只释放一席；未排的菜可以用余料，不动其他预留',()=>{
 const g=setup();M.change(g,[1,1,4]);Y.restock(g,M.plan(g));
 const extra=M.plan(g).loose.find(x=>x.id===13||x.id===15);assert.ok(extra);
 const ticket=Y.order(g,1,extra);assert.equal(ticket.slot,0);
 const bill=Y.finish(g,P,ticket,3,'light');assert.ok(bill.reserved);assert.equal(bill.item,extra);
 assert.deepEqual(g.revival.prep,[1,4]);assert.equal(M.plan(g).ready,2);
 assert.ok(Y.buy(g,1));const t=Y.order(g,0,Y.usable(g,0)[0]);assert.equal(t.slot,-1);
 assert.equal(Y.finish(g,P,t,3,'light').reserved,false);
 assert.deepEqual(g.revival.prep,[1,4]);assert.equal(M.plan(H.roundTrip(g)).ready,2)
});

test('同一张招牌单在 O、明早安排和潮历同步，节庆条件随换日重算，撤整单归零',()=>{
 const A=require('../agenda'),Morn=require('../morningPlan'),W=require('../harborWeek');
 const g=setup();assert.equal(Y.prepNote(g),null);M.change(g,all);
 assert.equal(A.list(g,P).groups.now[0].kind,'signature');assert.equal(Y.prepNote(g).gap,7);
 assert.ok(Y.restock(g,M.plan(g)));assert.ok(Y.festival(g));
 const old=structuredClone(g),p=Y.prepNote(g),m=Morn.preview(g),days=W.forecast(g);
 assert.equal(p.soon,2);assert.equal(p.ready,5);assert.equal(days[0].prep.soon,2);
 assert.equal(A.list(g,P).groups.now[0].badge,'节庆菜');
 assert.equal(m.open.find(o=>o.id==='prep').urgent,true);
 assert.equal(m.early.find(o=>o.id==='prep').urgent,false);
 assert.equal(days[1].prep.ready,3);assert.ok(W.places(days[1]).some(o=>o.id==='prep'));
 assert.deepEqual(g,old);assert.ok(M.change(g,[]));
 assert.ok(!A.list(g,P).groups.now.some(o=>o.kind==='signature'));
 assert.ok(!Morn.preview(g).early.some(o=>o.id==='prep'))
});
test('补货核对菜单顺序，旧报价即使同价也不能付款',()=>{
 const g=setup();M.change(g,[0,1]);const old=M.plan(g);
 M.first(g,1);const now=M.plan(g);assert.equal(old.cost,now.cost);
 const copy=structuredClone(g);assert.equal(Y.restock(g,old),false);assert.deepEqual(g,copy)
});
