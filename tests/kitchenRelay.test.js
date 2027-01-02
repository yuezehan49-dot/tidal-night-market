'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),C=require('../sousChef'),Y=require('../revival'),R=require('../rush'),Z=require('../rushResume');
const M=require('../passage'),H=require('./revivalFixture');
const open=(id='H10')=>{const g=H.get('#play='+id);P.evening(g,'night');return g};
function batch({g=open(),dishes=[0,0,1,0,1,0],relaxed=false}={}){
 const game=R.create(g,P,{dishes,relaxed});a.ok(game);
 const s=game.state,before=Z.start(g,s,true);
 const snapshot=()=>Z.capture(before,s);
 const reread=()=>{
  const passage={...M.at('doubleStove'),spot:{zone:'market',x:g.x,floor:''},shift:snapshot()};
  const reloaded=H.roundTrip({...g,passage}),restored=Z.resume(reloaded.passage.shift,reloaded,P);
  return {saved:reloaded,q:restored.game}
 };
 return {g,game,snapshot,reread,s}
}
test('分工报价按实单计算 · 自动与雇厨同鱼同味，未确认不动库存、金币、账本和熟练度',()=>{
 for(const i of [0,1,2,3,4,5])for(const mode of [0,1]){
  const g=open(),before=structuredClone(g),offer=C.compare(g,i,q=>P.dishQuote(g,i,q,true));
  a.equal(offer.faster,2.4);a.equal(offer.remaining,3);a.equal(offer.next.fee,7);
  a.deepEqual(g,before);
  const item=offer.options[mode],w=item.work;
  const bill=C.finish(g,w,()=>P.serve(g,i,i>0&&i<4?i:0,w.quality,'spicy','spicy'));
  a.equal(item.net,C.net(bill));a.equal(item.net,g.coins-before.coins);
  a.equal(P.total(g.stock),P.total(before.stock)-1)
 }
 const g=open('A04');
 a.equal(C.compare(g,2,q=>P.dishQuote(g,2,q,true)),null);
 a.equal(C.compare(g,1,()=>null),null)
});
test('招牌菜报价只取选中鲜鱼，价格含香料；晋升后改用三星计价，满级不再提示晋升',()=>{
 const g=open();
 H.serve(g,1,0);H.serve(g,1,0);
 const fish=H.chase(g,0),taste=Y.dishes[1].fav;
 for(const k of Y.dishes[1].need)if(!g.revival.stock[k])a.ok(Y.buy(g,k));
 const quote=()=>C.compare(g,7,q=>Y.quote(g,1,fish,q,taste));
 const first=quote();a.equal(first.options[1].work.fee,8);
 for(let i=0;i<8;i++){
  const w=C.start(g,0,'hire');C.finish(g,w,()=>P.serve(g,0,0,w.quality,'light','light'))
 }
 const max=quote(),hire=max.options[1];a.equal(max.remaining,0);a.equal(max.next,null);
 a.equal(hire.work.quality,3);a.equal(hire.work.fee,5);a.equal(max.faster,3.3);
 const ticket=Y.order(g,1,fish),bill=C.finish(g,hire.work,()=>Y.finish(g,P,ticket,3,taste));
 a.equal(hire.net,C.net(bill));a.equal(g.galley.hire[7],1)
});
test('连做须逐灶明示开启，两灶分别自动和雇厨，低帧率与逐帧出菜的顺序、升职、净收相同',()=>{
 for(const relaxed of [true,false]){
  const a1=batch({relaxed}),b=batch({relaxed}),coins=a1.g.coins,fish=P.total(a1.g.stock);
  for(const {game} of [a1,b]){
   a.ok(game.delegate(0,'hire',true));a.equal(game.delegate(1,'hire',true),null);a.equal(game.repeating(1),null);
   a.ok(game.delegate(1,'auto',true));a.equal(game.repeating(0),'hire');a.equal(game.repeating(1),'auto');
  }
  a.equal(a1.game.update(30).length,6);
  for(let i=0;i<1000&&!b.s.ended;i++)b.game.update(1/30);
  a.deepEqual(b.s,a1.s);a.deepEqual(b.g,a1.g);
  a.equal(a1.s.fees,31);a.equal(C.chef(a1.g).level,2);
  a.equal(a1.g.coins,coins+C.shiftNet(a1.s));a.equal(P.total(a1.g.stock),fish-6);
  a.equal(C.shiftNote(a1.s),'自动 2 份　雇厨 4 份　升为熟手');
  a.equal(a1.game.repeating(0),null);a.equal(a1.game.repeating(1),null);
  a.equal(a1.reread().saved.coins,a1.g.coins)
 }
});
test('同一时刻两份上桌，两边接新桌各一次，断点可复算，继续旅程不默许后续花费',()=>{
 for(const mode of ['hire','auto']){
  const {s,game,reread,g}=batch();
  game.delegate(0,mode,true);game.delegate(1,'auto',true);
  game.update(4.21);const {saved,q}=reread();
  if(mode==='auto')a.deepEqual(s.receipts.map(b=>b.pot),[0,1]);
  a.ok(s.stoves.every(p=>p.assist));a.ok(q.state.paused);a.equal(saved.coins,g.coins);
  a.equal(q.repeating(0),null);a.equal(q.repeating(1),null);q.pause(false);
  a.deepEqual(q.state,s);const done=s.receipts.length;
  q.update(15);a.equal(q.state.receipts.length,done+2);
  game.update(15);a.equal(s.receipts.length,6);a.equal(reread().saved.coins,g.coins)
 }
});
test('连做可随时停后续，暂停不扣费，提前收摊只算上桌的菜，单份默认不连做',()=>{
 const {g,s,game,reread}=batch(),coins=g.coins,n=P.total(g.stock);
 game.delegate(0,'hire',true);game.delegate(1,'auto');
 a.equal(game.repeating(1),null);game.pause(true);game.update(60);
 a.equal(g.coins,coins);a.equal(game.stopRepeat(0),false);game.pause(false);
 a.equal(game.stopRepeat(0),true);a.equal(game.stopRepeat(0),false);
 game.update(12);a.equal(s.receipts.length,2);a.equal(s.fees,8);
 game.delegate(0,'hire',true);game.update(.8);a.equal(reread().saved.coins,g.coins);
 game.close();game.update(9);a.equal(g.coins,coins+C.shiftNet(s));a.equal(P.total(g.stock),n-2);
 a.equal(C.chef(g).n,1);a.equal(game.repeating(0),null)
});
test('下一桌碰到未熟练的菜停止连做，不绕过三份门槛、单人厨师或余额限制',()=>{
 const g=open('A04'),{game,s}=batch({g,dishes:[0,0,2,1]});
 a.ok(game.delegate(0,'hire',true));game.update(9);
 a.equal(s.stoves[0].order.dish,2);a.equal(s.stoves[0].stage,'cold');
 a.equal(game.offer(0),null);a.equal(game.repeating(0),null);a.equal(s.fees,8);a.equal(g.dishes[2],2);
 const low=open();low.coins=7;
 const t=batch({g:low});a.equal(t.game.delegate(0,'hire',true),null);a.equal(t.game.repeating(0),null);
 a.ok(t.game.delegate(0,'auto',true));t.game.update(24);a.equal(C.chef(low).n,0);a.equal(t.s.receipts.length,5)
});
