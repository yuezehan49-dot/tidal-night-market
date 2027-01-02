'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),E=require('./entry'),M=require('../pastimes'),L=require('../ledger');
const R=require('../rush'),Z=require('../rushResume'),C=require('../sousChef');
const fresh=()=>E.coast('#tune=shore',P).record,copy=structuredClone,read=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
const next=s=>M.advance(s,(s.limit-s.age)*s.pace);
function pick(s,points){
 a.equal(s.phase,'shore');M.advance(s,(s.limit-.35)*s.pace);
 const items=s.plan[s.round].items;
 const choices=items.flatMap((q,i)=>q.type==='shell'?[i]:[]);
 if(points>=3){a.ok(M.play(s,items.findIndex(q=>q.type==='pearl')));points-=3}
 for(const i of choices.slice(0,points))a.ok(M.play(s,i));
 if(s.pot)a.ok(M.play(s,'main'));else next(s);
 a.equal(s.phase,'wash');next(s)
}
function relay(s,peek=false,miss=false){
 a.equal(s.phase,'study');a.equal(M.play(s,0),false);next(s);
 const {order}=s.plan[s.round];
 a.ok(M.play(s,miss?(order[0]+1)%3:order[0]));
 if(peek){
  M.advance(s,.31);const before=s.age;a.ok(M.play(s,'main'));a.equal(s.phase,'peek');
  a.equal(M.play(s,order[1]),false);next(s);
  a.equal(s.age,before);a.equal(M.play(s,'main'),false)
 }
 for(const n of order.slice(1))a.ok(M.play(s,n));
 a.equal(s.phase,'wash');next(s)
}
function finish(g,id,points=6,seed=g.day,relaxed=false){
 const s=M.begin(g,id,{seed,relaxed});
 for(let i=0;i<5;i++)if(id==='shore')pick(s,points);else relay(s);
 a.equal(s.phase,'done');return s
}
test('两项支线只按原有首航和首桌开放，临时试玩互相隔离且不改旧编号',()=>{
 const g=P.newGame();
 for(const id of ['shore','relay']){
  a.equal(M.begin(g,id),null);
  const route=E.coast('#tune='+id,P);
  a.equal(route.open,'walk-'+id);a.ok(M.unlocked(route.record,id));a.deepEqual(route.record,fresh());
  a.equal(E.coast('#walk='+id,P),null);a.equal(E.coast('#tune='+id+'&skip=1',P),null)
 }
 a.equal(M.begin(fresh(),'__proto__'),null);a.equal(M.begin(fresh(),'night'),null);
 a.equal(read(g).pastimes,undefined);a.ok(M.unlocked({...g,visits:1},'shore'));a.equal(M.unlocked({...g,visits:1},'relay'),false)
});
test('1024 组小赛每潮三贝一珠一蟹，最后留出收篓窗口，传菜顺序从三份逐步加到五份',()=>{
 const g=fresh(),layouts=new Set(),orders=new Set();
 for(let seed=0;seed<1024;seed++){
  const sea=M.begin(g,'shore',{seed}),tray=M.begin(g,'relay',{seed});
  a.deepEqual(tray.plan,M.begin(g,'relay',{seed,relaxed:true}).plan);
  for(const [n,{items,limit}] of sea.plan.entries()){
   const ids=items.map(item=>item.type);
   layouts.add(ids.join());a.deepEqual(ids.sort(),['crab','pearl','shell','shell','shell']);
   const timing=items.find(item=>item.type==='pearl').at;
   a.ok(limit-timing>=.95);a.ok(timing>Math.max(...items.filter(x=>x.type!=='pearl').map(x=>x.at)));
   const row=tray.plan[n];a.equal(row.order.length,[3,3,4,5,5][n]);a.equal(new Set(row.order).size,3);
   orders.add(row.order.join())
  }
 }
 a.equal(layouts.size,20);a.ok(orders.size>100)
});
test('赶海可保底收篓，也可抢最后的珍珠。连点同一窝、被蟹撞和回浪均不重复入袋',()=>{
 const g=fresh(),before=copy(g),s=M.begin(g,'shore');
 a.equal(M.play(s,'main'),false);a.equal(M.play(s,5),false);
 for(const [i,item] of s.plan[0].items.entries())if(item.at>0)a.equal(M.play(s,i),false);
 const j=s.plan[0].items.findIndex(x=>x.at===0);
 a.ok(M.play(s,j));a.equal(M.play(s,j),false);a.equal(M.pool(s,j),'empty');a.equal(s.pot,1);
 a.ok(M.play(s,'main'));a.equal(M.play(s,'main'),false);next(s);
 M.advance(s,2);a.ok(M.play(s,s.plan[1].items.findIndex(x=>x.type==='shell')));
 a.ok(M.play(s,s.plan[1].items.findIndex(x=>x.type==='crab')));a.equal(s.message,'crab');a.equal(s.score,1);
 next(s);M.advance(s,s.limit-.02);a.ok(M.play(s,s.plan[2].items.findIndex(x=>x.type==='pearl')));next(s);
 a.equal(s.message,'wave');a.equal(s.score,1);next(s);pick(s,3);pick(s,6);
 a.deepEqual(s.drops,[1,0,0,3,6]);a.equal(s.clean,1);a.equal(s.score,10);
 a.deepEqual(g,before);a.equal(M.settle(g,s).coins,2);a.equal(M.settle(g,s),null)
});
test('传菜提示每桌只用一次并保留剩余时间，错误只影响当前一份与本桌加分',()=>{
 const g=fresh(),s=M.begin(g,'relay',{relaxed:true});
 relay(s,true);relay(s,false,true);relay(s);relay(s,true,true);
 next(s);a.equal(s.phase,'serve');a.equal(M.play(s,3),false);next(s);next(s);
 a.deepEqual(s.drops,[3,2,6,4,0]);a.equal(s.score,15);a.equal(s.clean,1);
 a.equal(M.settle(g,s).coins,5);a.equal(M.today(read(g),'relay'),15)
});
test('暂停、放弃与低帧跨阶段都不动库存、鱼货、剧情、照片、关系或任务，慢速也能满分',()=>{
 for(const id of ['shore','relay']){
  const g=fresh(),before=copy(g),s=M.begin(g,id);
  M.pause(s,true);const stopped=copy(s);M.advance(s,300);a.equal(M.play(s,0),false);a.deepEqual(s,stopped);a.equal(M.settle(g,s),null);
  M.pause(s,false);for(const t of [NaN,Infinity,-1,0])M.advance(s,t);a.equal(s.age,0);
  M.advance(s,5000);a.equal(s.phase,'done');a.equal(s.score,0);a.deepEqual(g,before);
  const win=finish(g,id,6,82,true);a.equal(win.clean,5);a.equal(win.score,30);
  const paid=M.settle(g,win);a.equal(paid.coins,12);a.ok(paid.record);
  for(const key of Object.keys(before))if(!['coins','revenue','ledger'].includes(key))a.deepEqual(g[key],before[key],key);
  a.equal(L.report(g)[0].money.games,12);a.equal(read(g).coins,before.coins+12)
 }
});
test('每日按最高档补差额，反复领奖不多付，跨天和滚出七日账页后保留最佳成绩',()=>{
 const g=fresh(),coins=g.coins;
 for(const [n,pay] of [[1,0],[2,2],[3,3],[2,0],[4,3],[6,4],[5,0],[6,0]]){
  const b=M.settle(g,finish(g,'shore',n));a.equal(b.coins,pay);a.equal(read(g).day,g.day)
 }
 for(let j=0;j<4;j++)a.equal(M.settle(g,finish(g,'relay')).coins,j?0:12);
 a.equal(g.coins,coins+24);a.equal(read(g).ledger[0].money.games,24);
 const stale=finish(g,'shore');P.sleep(g);a.equal(M.settle(g,stale),null);
 a.equal(M.today(g,'shore'),0);a.equal(M.best(g,'relay'),30);
 a.equal(M.settle(g,finish(g,'shore',2)).coins,2);a.equal(M.best(read(g),'shore'),30);
 for(let i=0;i<9;i++){P.sleep(g);a.ok(read(g))}
 a.equal(M.today(g,'relay'),0);a.equal(M.best(g,'relay'),30);
 a.equal(M.settle(g,finish(g,'relay')).coins,12);a.equal(read(g).ledger[0].money.games,12)
});
test('小赛奖金只有一笔账，拒绝伪造日期、超满分、删纪录、挪用别日支出与旧存档异常',()=>{
 const g=fresh(),before=copy(g);
 for(const row of before.ledger)delete row.money.games;
 a.equal(read(before).pastimes,undefined);
 M.settle(g,finish(g,'shore'));a.equal(read(g).pastimes.shore.points,30);
 for(const f of [v=>v.pastimes.shore.day++,v=>v.pastimes.shore.points=31,v=>v.pastimes.shore.best=29,
  v=>delete v.pastimes,v=>v.pastimes.shore.extra=1,v=>v.pastimes.void=1,v=>v.pastimes=null,
  v=>v.ledger[0].money.games--,v=>v.ledger[0].money.games++,v=>v.ledger[1].money.games=20]){
  const v=copy(g);f(v);a.throws(()=>read(v),TypeError)
 }
 const cap=fresh();cap.revenue=999999999;const full=finish(cap,'relay'),snapshot=copy(cap);
 a.equal(M.settle(cap,full),null);a.deepEqual(cap,snapshot)
});
test('小赛之后进双灶可读断点，雇厨、自动做与比赛分别入账，前一日纪录不会污染开场账本',()=>{
 for(const later of [false,true]){
  const g=fresh();M.settle(g,finish(g,'shore'));if(later)P.sleep(g);P.evening(g,'night');
  const q=R.create(g,P,{dishes:[0,0,0,0]}),anchor=Z.start(g,q.state,true);
  q.delegate(0,'hire');q.delegate(1,'auto');q.update(2);
  const shift=Z.capture(anchor,q.state),v=read(g),restored=Z.resume(shift,v,P).game;
  restored.pause(false);restored.update(3);a.equal(C.chef(v).n,1);a.equal(v.galley.auto[0],1);
  a.equal(read(v).ledger[0].money.games,later?0:12);a.equal(M.best(v,'shore'),30)
 }
});
