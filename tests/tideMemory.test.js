'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),M=require('../tideMemory'),B=require('../fishBook'),F=require('../bonds');
const Art=require('../prints'),DB=require('../archives'),Book=require('../saveBook'),E=require('./entry'),Y=require('../revival');
const read=g=>P.readProgress(JSON.parse(JSON.stringify(g))),old=()=>E.at('#play=H10',P).record;
const bookSettings=Object.fromEntries(Book.fields.map(k=>[k,false]));
function store(){
 const data=new Map(),deny=new Set();
 const backend=()=>({getItem:k=>data.get(k)??null,setItem(k,v){if(deny.has(k))throw Error('存储不足');data.set(k,v)},removeItem:k=>data.delete(k)});
 const db=DB.create({key:'game',backend,parse:P.readProgress});db.watch();return {db,data,deny}
}
test('五条任选一条继承，藏品可见，鱼篓、鲜箱、铜板、主线、地块和装备都从零开始',()=>{
 const g=old(),original=structuredClone(g);
 a.equal(M.restart(P.newGame(),'king',P),null);a.equal(M.restart(g,'missing',P),null);
 for(const branch of F.keys){
  const h=M.restart(g,branch,P);a.ok(M.matches(h,g,P));
  a.deepEqual(h,read(h));a.equal(F.done(h),1);a.equal(h.bonds[branch].step,3);a.equal(F.goal(h,branch).type,'done');
  a.deepEqual(F.tokens(h),F.keys);a.equal(B.count(h),B.count(g));a.ok(!B.claim(h));
  a.deepEqual(Art.collection(h,P).flat().map(v=>v.open),Art.collection(g,P).flat().map(v=>v.open));
  for(const f of B.list)a.deepEqual(B.record(h,f.id),B.record(g,f.id));
  for(const k of ['day','coins','revenue','ledger','stock','caught','dishes','shop','home','xp','tank','bag','crew','route','endings','revival','photos','portraits','heart','said','traced','room','served'])a.deepEqual(h[k],P.newGame()[k],k);
  a.deepEqual([h.fishBook.casts,h.fishBook.suit,h.fishBook.box.length],[0,0,0]);
  a.equal(Y.priceParts(h,100).memory,10);a.equal(Y.priceParts(h,100).total-Y.priceParts(h,100).medal-Y.priceParts({...h,memory:null},100).total,10);
  const same=M.carry(g,branch,P);h.memory.wall.pop();a.deepEqual(M.carry(g,branch,P),same);
  a.deepEqual(g,original)
 }
});
test('继承只接受白名单，不能注入鱼货、现金、章末状态，不能伪造第二条完成线',()=>{
 const h=M.restart(old(),'turtle',P);
 for(const edit of [g=>g.memory.coins=88,g=>g.memory.box=[],g=>g.memory.atlas[32]={n:1,best:1},g=>g.memory.wall.push('cat'),
  g=>g.memory.prints.push('html'),g=>g.memory.people.push(-1),g=>g.memory.branch='cat',g=>g.bonds.cat={...g.bonds.turtle},
  g=>g.bonds.turtle.found=1,g=>g.fishBook.reward=false]){
  const p=structuredClone(h);edit(p);a.throws(()=>read(p))
 }
});
test('换日和手动切换不挤掉通关副本，跨设备整簿恢复后可一键还原',()=>{
 const g=old(),p=M.restart(g,'cat',P),{db}=store();a.ok(db.auto(g));a.ok(db.beginCycle(g,p));
 P.sleep(p);a.ok(db.auto(p));a.ok(db.auto(P.newGame(),true));a.ok(db.auto(p,true));
 a.deepEqual(db.load('origin').value,g);
 const packed=Book.encode(Book.collect(db,null,bookSettings,false)),target=store().db;
 const {book}=Book.decode(packed,target);a.ok(book.pages.origin);a.ok(target.restore(book,target.vacant(book,true),true));
 const prior=target.load('origin').value;
 a.ok(M.matches(target.load().value,prior,P));a.ok(target.auto(prior,true));a.deepEqual(target.load().value,g);a.deepEqual(target.load('last').value,p)
});
test('备份页或自动页写入失败、双开冲突都不能带走原旅程',()=>{
 for(const key of ['game','game.last','game.origin','conflict']){
  const {db,data,deny}=store(),g=old(),p=M.restart(g,'case',P);db.auto(g);
  if(key==='conflict')data.set('game',JSON.stringify(P.newGame()));else deny.add(key);
  const raw=data.get('game');a.ok(!db.beginCycle(g,p));a.equal(data.get('game'),raw);a.equal(db.load('origin').state,'empty')
 }
});
test('二周目重新出海、交鱼、开摊后收入拆分一致，重读不会把记忆当作本轮渔获',()=>{
 const h=M.restart(old(),'case',P),meal=require('../mealReceipt');
 const start=E.at('#play=C02',P).record;
 for(const k of ['memory','bonds'])start[k]=h[k];start.fishBook.reward=true;
 const p=read(start);a.ok(P.build(p,'shop'));const sale=P.serve(p,0,0,3,'light','light');p.lampsAt=p.day;
 const slip=meal.single(sale,{dish:0,fish:0,client:'顾客'});
 a.equal(slip.items[0].money.memory,3);a.equal(slip.summary.amount,sale.earned);a.deepEqual(read(p).memory,h.memory)
});
