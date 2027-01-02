'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),C=require('../sousChef'),Y=require('../revival'),R=require('../rush'),Z=require('../rushResume'),D=require('../rushCoach');
const S=require('../stovetop'),M=require('../passage'),O=require('../singleOrder'),Slip=require('../mealReceipt');
const H=require('./revivalFixture'),fresh=(id='H10')=>{const g=H.get('#play='+id);P.evening(g,'night');return g};
const copy=structuredClone,read=H.roundTrip;
function single(g,i=0,mode='hire'){
 const work=C.start(g,i,mode);a.ok(work);const fish=i>0&&i<4?i:0;
 return C.finish(g,work,()=>P.serve(g,i,fish,work.quality,'light','light'))
}
function double(g,n=4,relaxed=false){
 const game=R.create(g,P,{dishes:Array(n).fill(0),relaxed});a.ok(game);
 const anchor=Z.start(g,game.state,true);
 function mark(){
  return {...M.at('doubleStove'),spot:{zone:'market',x:g.x,floor:''},shift:Z.capture(anchor,game.state)}
 }
 function resume(){
  const saved=read({...g,passage:mark()}),before=copy(saved);
  const opened=Z.resume(saved.passage.shift,saved,P).game;
  a.deepEqual(saved,before);a.equal(opened.state.paused,!game.state.ended);
  opened.pause(false);
  a.deepEqual(opened.state,game.state);
  return {g:saved,game:opened}
 }
 return {g,game,mark,resume}
}
test('做足同一道菜的第三份才解锁，两类菜单各六种，老存档可用历史出菜数',()=>{
 const g=fresh('A04');a.equal(g.dishes[2],2);a.equal(C.start(g,2,'auto'),null);
 a.ok(P.serve(g,2,2,3,'spicy','spicy'));a.equal(read(g).dishes[2],3);
 a.ok(C.qualified(g,2));a.equal(C.chef(g).level,1);a.equal(g.galley,undefined);
 const h=fresh();for(let i=0;i<6;i++){
  a.ok(C.qualified(h,i));a.equal(C.qualified(h,i+6),false);
  const j=copy(h);a.ok(single(j,i,'auto'));a.equal(read(j).galley.auto[i],1)
 }
 for(const x of [null,-1,1.5,12,'3',NaN])a.equal(C.start(h,x,'auto'),null);
 a.equal(C.start(h,0,'fast'),null);a.equal(C.qualified(P.newGame(),0),false)
});
test('自动用同一份鱼和调料，不扣钱不练厨师，取消、材料失效和重复回调都不收工钱',()=>{
 const g=fresh(),h=copy(g),auto=C.quote(g,0,'auto');
 a.equal(auto.fee,0);a.equal(auto.seconds,4.2);a.equal(auto.quality,2);
 const bill=single(g,0,'auto');const ref=P.serve(h,0,0,2,'light','light');
 a.deepEqual(g.stock,h.stock);a.equal(g.coins,h.coins);a.equal(bill.earned,ref.earned);
 a.equal(C.chef(g).n,0);a.equal(C.finish(g,auto,()=>a.fail('重复上桌')),null);
 const job=C.start(g,0,'hire'),before=copy(g);
 a.equal(C.finish(g,job,()=>null),null);a.deepEqual(g,before);
 g.coins=7;a.equal(C.start(g,0,'hire'),null);a.ok(C.start(g,0,'auto'));a.equal(C.finish(g,job,()=>a.fail()),null)
});
test('厨师跨菜培养，3 份和 8 份晋升，菜钱、小票净收与七日账本一致',()=>{
 const g=fresh(),balance=g.coins,ledger=g.ledger?.[0]?.money.chef||0;
 let gross=0;
 for(let i=1;i<=9;i++){
  const dish=i%2,meal=single(g,dish),s=Slip.single(meal,{dish,fish:dish}).summary;
  gross+=meal.earned;
  a.equal(meal.assist.fee,i<=3?8:i<=8?7:5);
  a.equal(meal.assist.seconds,i<=3?1.8:i<=8?1.3:.9);
  a.equal(meal.quality,i<=3?2:3);a.equal(meal.assist.promoted,({3:'熟手',8:'主厨'})[i]);
  a.equal(C.chef(read(g)).n,i);a.equal(s.net,C.net(meal));a.equal(s.margin,s.net-P.price[dish])
 }
 a.equal(g.coins,balance+gross-64);a.equal(g.ledger[0].money.chef-ledger,64);a.equal(C.chef(g).level,3);
 for(let n=0;n<9;n++)P.sleep(g);
 a.equal(C.chef(read(g)).level,3)
});
test('鲜箱招牌菜单独计数，仍须有合适鲜鱼与香料，雇工经验与普通菜共用',()=>{
 const g=fresh();a.equal(g.revival.made[1],1);
 H.serve(g,1,0);a.equal(C.start(g,7,'hire'),null);H.serve(g,1,0);
 const item=H.chase(g,0);for(const k of Y.dishes[1].need)if(!g.revival.stock[k])a.ok(Y.buy(g,k));
 const ticket=Y.order(g,1,item),work=C.start(g,7,'hire'),coins=g.coins,n=g.fishBook.box.length;
 const serve=()=>Y.finish(g,P,ticket,work.quality,Y.dishes[1].fav);
 const bill=C.finish(g,work,serve);
 a.equal(g.coins,coins+bill.earned+bill.reward-8);a.equal(g.fishBook.box.length,n-1);
 a.equal(g.revival.made[1],4);a.equal(read(g).galley.hire[7],1);a.equal(C.finish(g,work,serve),null);
 single(g);single(g);a.equal(C.chef(read(g)).level,2)
});
test('单灶读档保留毫秒进度，拒绝伪工钱、回到手动中段、替换订单与超过时限',()=>{
 const g=fresh();
 const mark={...M.at('singleStove'),order:O.make(g,P,0,0,{}),practice:S.practice(0,0),spot:{zone:'market',x:g.x,floor:''},assist:{mode:'hire',ms:614}};
 a.deepEqual(read({...g,passage:mark}).passage,mark);
 for(const change of [{waitMs:0},{practice:S.practice(0,1)},{assist:{mode:'hire',ms:1800}},{assist:{mode:'auto',ms:-1}},{assist:{mode:'hire',ms:.5}},{assist:{mode:'hire',ms:0,fee:0}},{assist:{mode:'none',ms:0}}])
  a.throws(()=>read({...g,passage:{...mark,...change}}),TypeError);
 for(const kind of ['gift','roof','trial'])a.throws(()=>C.bookmark(g,{kind,dish:0},mark.assist),TypeError);
 single(g);
 for(const f of [p=>delete p.galley,p=>p.galley.hire[0]=0,p=>p.galley.auto[0]=40,p=>p.galley.hire[1]=1.5,p=>p.galley.hire.pop(),p=>p.galley.extra=[],p=>p.ledger[0].money.chef++]){const x=copy(g);f(x);a.throws(()=>read(x),TypeError)}
});
test('双灶可同时托管同菜，两个闹钟同时到点按左右结算，续档不多做一份',()=>{
 const g=fresh(),before=g.coins,n=g.stock[0],d=double(g),q=d.game;
 a.ok(q.delegate(1,'auto'));a.ok(q.delegate(0,'auto'));a.equal(q.offer(1),null);a.equal(q.season(0),false);
 q.update(4);a.equal(q.use(0),null);a.equal(R.signals(q.state,0).stage,'working');
 const back=d.resume();a.deepEqual(q.update(.21).map(r=>r.pot),[0,1]);back.game.update(.21);
 a.deepEqual(q.state,back.game.state);a.equal(g.coins,back.g.coins);a.equal(g.galley.auto[0],2);a.equal(g.stock[0],n-2);
 a.equal(g.coins,before+C.shiftNet(q.state));a.equal(q.offer(0).occupied,false);d.resume();
 const rows=D.analyze(q.state).rows;a.equal(rows[0].late,false);a.match(rows[0].mark,/自动/);
 a.match(D.cues(rows[0],true).timing,/免费/);a.doesNotMatch(D.frame(rows[0],3).label,/过火/);
 q.update(50);a.equal(g.galley.auto[0],2)
});
test('一名厨师只管一灶，另一灶可手操配锅，结账后即刻换边，收摊不付未做完的工钱',()=>{
 const g=fresh();single(g);single(g);single(g);
 const coins=g.coins,n=P.total(g.stock),d=double(g),q=d.game;
 a.ok(q.delegate(0,'hire'));a.equal(q.offer(1).occupied,true);a.equal(q.delegate(1,'hire'),null);
 q.pause(true);q.update(10);a.equal(q.state.time,0);q.pause(false);
 a.equal(q.update(1.3)[0].assist.name,'熟手');a.ok(q.delegate(1,'hire'));
 d.resume();q.update(1.3);a.equal(q.state.pairs,1);
 const pan=q.state.stoves[0];if(pan.taste!==pan.order.fav)q.season(0);
 a.ok(q.use(0));q.update(pan.order.seconds*.62);a.ok(q.use(0).good);
 a.ok(q.delegate(1,'hire'));q.update(.5);d.resume();
 const slip=Slip.shift(q.state);a.equal(slip.summary.net,C.shiftNet(q.state));
 a.equal(q.state.fees,14);a.equal(q.state.receipts.length,3);
 q.close();q.update(9);a.equal(g.coins,coins+slip.summary.net);a.equal(P.total(g.stock),n-3);a.equal(C.chef(read(g)).n,5)
});
test('双锅变速读档贯穿厨师升级，旧账本缺列按零处理，篡改出锅时间或占用同一厨师拒读',()=>{
 const g=fresh(),d=double(g,4,true),q=d.game;
 q.delegate(0,'hire');q.delegate(1,'auto');q.update(2.4);
 const before=d.mark();a.equal(before.shift.paid.length,0);
 const legacy=copy(before);for(const key of ['chef','seaFind'])delete legacy.shift.base.ledger.money[key];
 a.ok(read({...g,passage:legacy}));
 const conflict=copy(before);conflict.shift.pans[1].assist='hire';
 a.throws(()=>read({...g,passage:conflict}),TypeError);
 q.update(.3);a.equal(q.state.receipts.length,1);
 const wrong=d.mark();wrong.shift.paid[0].at-=.01;a.throws(()=>read({...g,passage:wrong}),TypeError);
 const back=d.resume();
 for(const s of [q,back.game]){
  a.ok(s.delegate(0,'hire'));s.update(2.7);a.ok(s.delegate(0,'hire'));s.update(14)
 }
 a.deepEqual(q.state,back.game.state);a.ok(q.state.ended);a.equal(C.chef(g).n,3);
 a.equal(C.chef(g).level,2);a.equal(q.state.fees,24);d.resume()
});
test('试做永远不能雇工，低余额可选自动做，已手动开火不能再改派',()=>{
 const g=fresh(),q=double(g).game,drill=R.practice(P,q.state.orders);
 a.equal(drill.offer(0),null);a.equal(drill.delegate(0,'auto'),null);
 g.coins=5;a.equal(q.offer(0).short,3);a.equal(q.delegate(0,'hire'),null);a.ok(q.delegate(0,'auto'));
 a.ok(q.use(1));a.equal(q.delegate(1,'auto'),null);q.update(4.21);a.equal(q.state.receipts.length,1);
 a.equal(q.state.fees,undefined)
});
test('同一帧派工和另一灶上菜保留先后，断点与收据还原开工时的历史份数',()=>{
 for(const mode of ['auto','hire'])for(const before of [true,false]){
  const g=fresh(),n=g.dishes[0],d=double(g),q=d.game;
  q.use(1);q.update(3.3);
  if(before)a.ok(q.delegate(0,mode));
  a.equal(q.use(1).type,'served');
  if(!before)a.ok(q.delegate(0,mode));
  a.equal(q.state.stoves[0].assist.number,n+(before?0:1));
  const mark=d.mark();
  a.equal(mark.shift.pans[0].before,before?0:undefined);
  d.resume();
  mark.shift.pans[0].before=20;a.throws(()=>read({...g,passage:mark}),TypeError);
  q.update(4.21);a.equal(d.mark().shift.paid[1].before,before?0:undefined);
  d.resume()
 }
});
