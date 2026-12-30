'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),B=require('../fishBook'),D=require('../deepCatch'),X=require('../ledger'),R=require('../rush');
const DR=require('../uiDrawer'),G=require('../guidebook'),Store=require('../archives'),Entries=require('./entry');
const stage=i=>P.readProgress(TideReview.make(i,P));
const reload=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
function swim(run,until,seconds=12){
 for(let i=0;!until()&&i<60*seconds;i++)run.step(1/60);
 assert.ok(until())
}
function net(run){
 if(!run.s.follow)run.pick(run.s.target);
 swim(run,run.ready);
 assert.ok(run.prime());swim(run,()=>Math.abs(run.s.aim.cursor-run.s.aim.center)<.01);
 assert.ok(run.release());return run.s.catch.at(-1)
}
function seek(g,id){
 const f=B.list[id];
 assert.ok(B.visible(g,id),f.name);
 for(let i=0;i<3;i++){
  const preview=D.preview(g,f.layer);
  const run=D.begin(g,f.layer,{focus:id});
  assert.ok(run);assert.deepEqual(preview.group,run.s.fish);
  if(run.s.target.id!==id){run.stop();continue}
  const result=net(run);run.stop();assert.equal(result.id,id);
  return result
 }
 assert.fail('未遇上 '+f.name)
}
function all(){
 let g=Entries.at('#play=A09',P).record;
 for(const phase of ['day','night']){
  if(phase==='night')P.evening(g,'night');
  for(const f of B.list)if(!B.record(g,f.id).n&&B.visible(g,f.id)){
   const data=seek(g,f.id);
   assert.ok(data.isNew&&data.perfect);g=reload(g)
  }
 }
 assert.equal(B.count(g),32);return g
}
test('深潜每层八种，未解锁时不消耗次数或帧，特殊出没覆盖到所有鱼',()=>{
 const g=P.newGame(),old=structuredClone(g);
 for(const k of [-1,1,2,3,4,2.1,null,'0']){
  assert.equal(D.begin(g,k),null);assert.deepEqual(D.preview(g,k).here,[])
 }
 assert.deepEqual(old,g);assert.equal(B.list.length,32);
 assert.equal(new Set(B.list.map(f=>f.name)).size,32);
 for(const [k,l] of B.layers.entries()){
  assert.equal(B.list.filter(f=>f.layer===k).length,8);
  assert.equal(D.depth(k,0),l.from);assert.equal(D.depth(k,350),l.to)
 }
 for(const f of B.list){
  assert.ok(f.lo>0&&f.hi>=f.lo&&f.price>0&&f.habit&&f.note);
  assert.match(f.code,/^F\d\d$/);assert.ok(B.next(g,f.id))
 }
});
test('54 个旧起点可读，普通鱼沿用累计捕获，旧档缺尺寸不编造',()=>{
 for(const {hash} of Entries.list(P,{legacy:true})){
  const g=Entries.at(hash,P).record;delete g.fishBook;
  const h=reload(g);
  for(const [q,id] of B.regular.entries())assert.deepEqual(B.record(h,id),{n:g.caught[q],best:0});
  assert.deepEqual(h.fishBook,B.fresh());assert.deepEqual(reload(h),h)
 }
});
test('装备按顺序购买，10 XP、30 XP 和归宿也可直接开层，老路线不收钱',()=>{
 const g=stage(1);g.xp=0;g.coins=900;
 assert.equal(B.open(g,1),false);g.xp=10;assert.ok(B.open(g,1));assert.ok(!B.open(g,2));
 g.xp=30;assert.ok(B.open(g,2));assert.ok(!B.open(g,3));g.xp=0;
 assert.equal(B.upgrade(g,3),false);assert.equal(B.upgrade(g,-1),false);
 for(let n=1;n<=3;n++){assert.ok(B.upgrade(g,n));assert.ok(B.open(g,n));assert.ok(!B.upgrade(g,n));assert.deepEqual(reload(g),g)}
 assert.equal(X.report(g)[0].money.deepSuit,560);
 for(const route of ['A','B','C']){
  const h=stage(9);assert.ok(P.finish(h,route));assert.ok(B.open(h,3));assert.equal(h.fishBook.suit,0)
 }
});
test('满月和海王诞预报按游戏时间，两节同天都能到场，其他时段保持剪影',()=>{
 const g=stage(10);
 for(let day=1;day<=28;day++)for(const period of B.periods){
  Object.assign(g,{period,day});
  for(const id of [14,23,29]){
   const here=id===29?day%14===0:day%7===0&&period==='night';
   assert.equal(B.visible(g,id),here);assert.equal(D.preview(g,B.list[id].layer).here.includes(id),here);
   const f=B.next(g,id);assert.equal(f.day>=day,true);assert.ok(B.when({...g,...f},id))
  }
  for(let k=0;k<4;k++){
   const p=D.preview(g,k);assert.equal(p.group.length,8);assert.ok(p.here.every(id=>p.available.includes(id)));
   for(const x of p.group)assert.ok(B.sizeOK(x.id,x.cm))
  }
 }
});
test('按图鉴预报在第十四天用运动、瞄准和收网机制捕齐 32 种，每次返港都能读档',()=>{
 const g=all();
 assert.equal(g.fishBook.casts,30);
 assert.equal(g.fishBook.box.length,30);
 const a=B.record(g,0),b=B.record(g,4);
 assert.equal(a.best,0);assert.equal(b.best,0);
 const one=seek(g,0),two=seek(g,4);
 assert.deepEqual(B.record(g,0),{n:a.n+1,best:one.cm});
 assert.deepEqual(B.record(g,4),{n:b.n+1,best:two.cm});
 assert.equal(B.count(reload(g)),32);
 assert.ok(B.milestones(g).every(m=>m.unlocked))
});
test('暂停锁定绿区和氧气，点错收网不会发鱼，二次触发不会重复入箱',()=>{
 const g=stage(10),events=[],run=D.begin(g,0,{change:kind=>events.push(kind)}),s=run.s;
 swim(run,run.ready);assert.ok(run.toggle());assert.equal(run.prime(),false);
 assert.ok(run.pause());const old=structuredClone(s);
 run.step(.1,{x:1});assert.ok(!run.toggle());assert.ok(!run.cycle());assert.deepEqual(s,old);
 run.pause(false);
 assert.ok(!run.toggle());assert.equal(g.fishBook.casts,0);assert.equal(s.target.run,1.03);
 assert.equal(s.phase,'swim');assert.ok(s.follow);assert.ok(net(run).perfect);
 assert.ok(!run.release());assert.deepEqual(events,['miss','catch']);assert.equal(g.fishBook.casts,1);
 assert.ok(run.stop());assert.ok(!run.stop());assert.ok(!run.prime());
 assert.equal(g.fishBook.box.length,1);assert.deepEqual(reload(g),g)
});
test('水中点鱼、换目标、点水移动和键盘方向不会同时控制潜水员，氧气耗尽仍保留已入箱的鱼',()=>{
 const g=stage(10),run=D.begin(g,2,{relaxed:true}),s=run.s;
 const f=s.fish.at(-1);
 assert.ok(run.point(f.x,f.y));assert.equal(s.target,f);
 assert.ok(run.cycle());assert.equal(s.target,s.fish[0]);assert.ok(run.cycle(-1));assert.equal(s.target,f);
 assert.ok(!run.point(21,Infinity));assert.ok(!run.pick({...f}));
 assert.ok(run.point(0,0));assert.ok(!s.follow);assert.ok(s.point);
 run.step(1/20,{x:1,y:1});assert.ok(s.p.x>203&&s.p.y>162);assert.equal(s.point,null);
 assert.equal(run.reach(),94);net(run);
 swim(run,()=>!!s.done,140);assert.equal(s.done,'氧气用完');assert.ok(!run.toggle());assert.equal(reload(g).fishBook.box.length,1)
});
test('换日、开启另一次下潜都能使旧瞄准失效，不会跨时段补领',()=>{
 const g=stage(10);
 for(const action of [()=>P.sleep(g),()=>D.begin(g,0)]){
  const r=D.begin(g,0);swim(r,r.ready);r.prime();swim(r,()=>Math.abs(r.s.aim.cursor-r.s.aim.center)<.01);
  action();assert.ok(!r.release());assert.equal(g.fishBook.casts,0);r.stop()
 }
});
test('卖一尾、整箱交货与八种图鉴奖励皆一次入账，家中鱼、备菜、主线售鱼和历史记录不变',()=>{
 const g=all(),h=structuredClone(g),F=g.fishBook;
 assert.equal(B.claim(P.newGame()),false);
 assert.ok(B.claim(g));assert.ok(!B.claim(g));assert.ok(!B.claim(reload(g)));
 const one=F.box[0],q=F.box.reduce((n,x)=>n+B.price(g,x).total,0);
 for(const a of [[],[{...one}],[one,one],['junk'],null])assert.ok(!B.sell(g,a));
 const fresh=F.box.slice();
 assert.equal(B.sell(g,[one]),B.price(g,one).total);
 assert.equal(B.sell(g,fresh),false);
 assert.equal(B.sell(g,F.box.slice()),q-B.price(g,one).total);
 assert.equal(g.coins,h.coins+q+80);assert.equal(g.revenue,h.revenue+q+80);
 assert.deepEqual(g.stock,h.stock);assert.equal(g.sold,h.sold);assert.deepEqual(g.prep,h.prep);
 assert.equal(B.count(g),32);assert.deepEqual(g.fishBook.records,h.fishBook.records);
 assert.equal(X.weekly(g).money.freshFish,q);assert.equal(X.weekly(g).deepSold,30);
 assert.equal(X.weekly(g).deepIn,30);assert.equal(X.weekly(g).money.fishMedal,80);
 assert.deepEqual(reload(g),g)
});
test('图鉴达标次序与收益，16 种提高稀有鱼机会，24 种单灶双灶菜单同时提价，无偿送饭不受影响',()=>{
 const g=Entries.at('#play=A09',P).record,base=P.mealPrice.slice(),bonus=base.map(n=>Math.round(n*1.1));
 P.evening(g,'night');const old=D.chance(g,31);
 const check=()=>{
  const n=B.count(g),menu=n>=24?bonus:base;
  assert.equal(B.boxAge(g),n>=8?23:20);
  assert.ok(Math.abs(D.chance(g,31)-old-(n>=16?.1:0))<1e-7);
  assert.equal(B.milestones(g).filter(x=>x.unlocked).length,Math.floor(n/8));
  for(const [id,v] of menu.entries()){
   assert.equal(P.menuPrice(g,id),v);assert.equal(P.dishQuote(g,id,3,true,false,true).earned,v+20);
   assert.equal(P.dishQuote(g,id,3,true,true).earned,0)
  }
  assert.equal(R.compose(g,P,[0,1,2,3]).price,menu.slice(0,4).reduce((a,b)=>a+b))
 };
 check();
 for(const f of B.list)if(!B.record(g,f.id).n&&B.visible(g,f.id)){seek(g,f.id);check()}
 assert.equal(B.count(g),27)
});
test('鲜箱保鲜逐段消退，8 种后延长 15%，过期仍保底，跨日不复活',()=>{
 const g=all(),item=g.fishBook.box[0];const price=B.list[item.id].price;
 for(let i=0;i<=24;i++){
  const clock=item.at+i,h={...g,day:1+Math.floor(clock/3),period:B.periods[clock%3]};
  assert.equal(B.price(h,item).left,Math.max(0,23-i));
  assert.equal(B.price(h,item).total,price+(i<23?Math.round(price*.1):0));
  if(i>=23)assert.equal(B.price(h,item).bonus,0)
 }
 assert.equal(B.price(g,{...item,at:B.now(g)+1}),null)
});
test('满四十八尾不能再开启，余一格只带一尾，返航原因按实际箱量显示',()=>{
 const g=all(),start=g.fishBook.box[0],trips=[];
 while(g.fishBook.box.length<B.maxBox){
  const r=D.begin(g,1);trips.push(r.s.cap);
  while(!r.s.done)net(r);
  assert.equal(r.s.done,g.fishBook.box.length===B.maxBox?'鲜箱已满':'本趟装满')
 }
 assert.deepEqual(trips,[6,6,6]);assert.ok(!D.begin(g,0));
 assert.equal(D.capacity(g),0);assert.equal(reload(g).fishBook.box.length,48);
 assert.ok(B.sell(g,[start]));const r=D.begin(g,0);assert.equal(r.s.cap,1);net(r);
 assert.equal(r.s.done,'鲜箱已满');assert.equal(reload(g).fishBook.box.length,48);
 assert.equal(X.report(g)[0].deepSold,1);assert.equal(X.report(g)[0].deepIn,49)
});
test('星海皇冠可在老屋免费领取，装卸都保留原照片与余额，未集齐或未安家不发放',()=>{
 const partial=stage(10);assert.equal(B.frame(partial),false);
 const g=all(),coin=g.coins;
 assert.equal(B.frame({...g,home:false}),false);assert.equal(B.frame(g),true);
 assert.equal(g.room.owned.filter(x=>x==='frame').length,1);assert.equal(g.fishBook.wood,false);
 const pic=structuredClone(g.room);assert.ok(B.frame(g));assert.ok(reload(g).fishBook.wood);
 assert.ok(B.frame(g));assert.ok(!reload(g).fishBook.wood);
 assert.deepEqual(g.room,pic);assert.equal(g.coins,coin);assert.ok(B.crowned(g))
});
test('档案拒绝伪造尺寸、未来时段、不合潮汐的鲜鱼、超容、重复记录和错误奖励',()=>{
 const g=all();
 for(const fn of [
  f=>{f.casts++},f=>{f.trips=0},f=>{f.box.length=49},f=>{f.records['07']=f.records[7]},
  f=>{f.box[0].at=B.now(g)+1},f=>{f.box[0].cm=9999},f=>{f.box[0].id='7'},f=>{f.box[1]=f.box[0]},
  f=>{f.box.find(x=>x.id===29).at=0},f=>{f.box.find(x=>x.id===14).at--},
  f=>{f.wood=true},f=>{f.wood='on'},f=>{f.records[31].best=1},f=>{f.regular[0]=1000}
 ]){
  const h=structuredClone(g);fn(h.fishBook);assert.throws(()=>reload(h),TypeError,String(fn))
 }
 const h=stage(10);h.fishBook.reward=true;assert.throws(()=>reload(h),TypeError);
 const v=structuredClone(g);v.ledger[0].deepSold=1;assert.throws(()=>reload(v),TypeError)
});
test('码头与海里的 X 在快捷键、抽屉、手册均按场景解释',()=>{
 const g=stage(10),harbor=DR.harborGroups(g),dive=DR.diveGroups(g,{depth:4,bag:[0,0,0,0],rank:2,trash:0,capacity:10});
 assert.equal(DR.shortcut(harbor,{code:'KeyX'}),'deep');
 assert.equal(DR.shortcut(dive,{code:'KeyX'}),'salvage');
 assert.equal(G.find('X',0,'first','harbor')[0].id,'deep');
 assert.equal(G.find('X',0,'first','dive')[0].id,'clean');
 for(const q of ['满月','沉船区','SSR','鲜货','32种','深潜图鉴'])assert.ok(G.find(q).some(r=>r.id==='deep'))
});
test('自动存档、手动槽、换日回退与临时返航都保留深潜记录，不能夹带鲜箱变更',()=>{
 const L=require('../landing'),E=require('../coast'),A=require('../acts');
 global.window={};require('../dive.js');require('../story.js');require('../drama.js');
 const full=A.expanded(window.TideStory,window.TideDrama);
 const base=all(),data=new Map(),db={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const open=()=>Store.create({key:'deep',parse:P.readProgress,backend:()=>db});
 const a=open();assert.ok(a.auto(base));assert.ok(a.slot('two',base));
 const g=reload(base);P.sleep(g);assert.ok(a.auto(g));assert.deepEqual(open().load('dawn').value,base);
 const s=window.createDive({zone:'D',coast:E.survey(g,'D'),xp:g.xp,capacity:P.capacity(g),chest:g.chest,hasLamp:g.lamp,elite:g.elite,rescued:g.rescued,clean:g.clean,waste:g.waste,ultimate:g.heart}).state;
 s.cargo=[];s.bag=[10,6,0,0];s.xp+=38;const {next}=L.prepare(g,s,false,full);
 assert.deepEqual(next.fishBook.regular,B.measure(g,s.bag));
 assert.equal(B.record(next,0).n,B.record(g,0).n+10);assert.equal(B.record(next,4).n,B.record(g,4).n+6);
 assert.deepEqual(next.fishBook.box,g.fishBook.box);
 const bad=reload(next);bad.fishBook.box.pop();
 assert.ok(!a.reserve(g,bad,'D'));assert.ok(a.reserve(g,next,'D'));
 assert.deepEqual(open().pending(g).next,next);assert.deepEqual(a.load('two').value,base);
 assert.ok(a.auto(next));assert.ok(!a.pending(next));assert.deepEqual(open().load().value,next)
});
test('一层内相邻三次出海保证出现每种当期鱼，四层 28 天逐时刻检查',()=>{
 const g=stage(10);
 for(let day=1;day<=28;day++)for(const period of B.periods){
  Object.assign(g,{day,period});
  for(let k=0;k<4;k++){
   const seen=new Set();
   for(let i=0;i<3;i++){
    const p=D.preview(g,k);for(const id of p.here)seen.add(id);g.fishBook.trips++
   }
   for(const f of B.route(g,k))assert.ok(seen.has(f.id),f.name)
  }
 }
});
