'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),Y=require('../revival'),V=require('../visitors'),F=require('../bonds'),S=require('../street');
const G=require('../guidebook'),DR=require('../uiDrawer'),D=require('../deepCatch'),U=require('../recovery'),L=require('../ledger');
const H=require('./revivalFixture'),J=require('./bondFixture'),E=require('./entry'),N=require('../neighbors');
const rt=g=>{const h=H.roundTrip(g);assert.deepEqual(h,g);return h};
function seek(g,id,check=()=>true){
 for(let i=0;i<240;i++){
  const d=S.schedule(g);
  if(!d.done&&d.id===id&&check(g))return g;
  P.sleep(g)
 }
 assert.fail('没等到 '+S.days[id].title)
}
function collect(g,p=0){
 const q=S.schedule(g),a=q.options[p];
 if(!q.ready)P.evening(g,'night');
 const row=S.complete(g,q.id,p,g.day,a.job);assert.ok(row,q.title);
 assert.ok(!S.complete(g,q.id,p,g.day,a.job));return row
}
test('港口小事与旧档兼容，三种归宿均可直达，首次散席前查找和抽屉不会提前开放',()=>{
 const row=G.find('周年宴')[0];assert.equal(row.id,'street');assert.equal(S.days.length,12);
 assert.equal(S.days.flatMap(x=>x.options).length,22);
 for(const {hash} of E.list(P,{legacy:true})){
  const g=H.get(hash);delete g.street;for(const r of g.ledger||[])delete r.money.streetGift;
  const h=H.roundTrip(g),orig=structuredClone(h);assert.deepEqual(h.street,S.fresh());
  const key=DR.shortcut(DR.harborGroups(h),{code:'KeyN',shiftKey:true});
  assert.equal(key,h.route?'street':'');
  assert.equal(!!S.offer(h),!!h.route);
  assert.equal(!!G.resolve(row,{g:h,mode:'harbor',available:new Map()}).to,!!h.route);
  assert.deepEqual(h,orig)
 }
});
test('三条归宿各经营 180 天，天气依日期，周年宴优先，每则都有实效且同日不重复付',()=>{
 for(const route of ['A','B','C']){
  let g=J.full();assert.ok(P.finish(g,route));const start=g.day;
  for(let i=0;i<180;i++){
   const q=S.schedule(g);
   assert.equal(q.id===11,g.day%30===0);
   if(q.id===9)assert.equal(N.weather({...g,period:'night'}),'海雾');
   if(q.id===4)assert.equal(N.weather({...g,day:g.day-1,period:'night'}),'小雨');
   const p=q.options.length>1&&g.street.tally[q.id][0]>g.street.tally[q.id][1]?1:0;
   if(!q.ready)assert.equal(S.complete(g,q.id,p,q.day,q.options[p].job),null);
   assert.equal(S.complete(g,q.id,p,q.day-1,q.options[p].job),null);
   assert.equal(S.complete(g,q.id,p,undefined,q.options[p].job),null);
   const row=collect(g,p);assert.equal(S.offer(g).done,row);
   assert.ok(P.finish(g,route));assert.equal(S.offer(g).done,row);
   const coins=g.coins;g=H.roundTrip(g);assert.equal(g.coins,coins);assert.deepEqual(S.offer(g).done,row);
   P.sleep(g);assert.equal(S.offer(g).done,null)
  }
  assert.equal(g.day,start+180);assert.equal(S.seen(g),12);assert.equal(S.all(g),180);
  assert.equal(g.street.tally.flat().filter(Boolean).length,22);assert.equal(g.street.tally[11][0],6);
  assert.deepEqual(g.street.history.map(row=>row.day),Array.from({length:30},(_,i)=>g.day-1-i));rt(g)
 }
});
test('未领养、未救刺豚、未开垦或未雇工就不冒用他们，读档和换归宿也不改今天的事件',()=>{
 const g=H.get('#play=R08');assert.equal(g.elite,false);assert.equal(g.crew,false);
 for(let i=0;i<52;i++){
  const q=S.schedule(g);
  assert.ok(![0,2,4,6,7,8,10].includes(q.id));assert.equal(S.eligible(g,10),false);
  assert.equal(S.eligible(g,2),false);
  for(const route of ['C','A','B']){assert.ok(P.finish(g,route));assert.equal(S.offer(g).id,q.id)}
  assert.equal(S.offer(rt(g)).id,q.id);P.sleep(g)
 }
 const a=S.schedule(g);Y.join(g);assert.equal(S.offer(g).id,a.id);
 assert.equal(S.eligible(g,4),false);rt(g)
});
test('海王外卖须深夜本人到礁石，小费只付一次，返航、失氧、换日都不会扣走食材',()=>{
 const g=seek(J.full(),1);assert.equal(g.period,'day');assert.equal(U.begin(g,'supper'),null);
 P.evening(g,'night');const before=structuredClone(g),old=Y.availableParts(g);
 const first=U.begin(g,'supper');assert.ok(first.guide());first.step(.04);first.close();assert.deepEqual(g,before);
 const timeout=U.begin(g,'supper');timeout.s.air=.02;timeout.step(.04);assert.equal(timeout.s.done,'氧气用完');
 const run=U.begin(g,'supper');run.guide();assert.equal(run.s.meal,true);assert.equal(run.raise(10),false);
 for(let i=0;i<400&&!run.s.near;i++)run.step(.02);
 assert.ok(run.s.near);assert.equal(run.s.stage,2);
 run.press(true);run.step(.08);run.pause();const air=run.s.air;run.step(.06);assert.equal(run.s.air,air);run.pause(false);
 for(let i=0;i<6;i++)run.raise(.21*1.18);
 assert.equal(run.s.done,'已送达');assert.ok(!run.raise(1));assert.equal(U.begin(g,'supper'),null);
 assert.equal(Y.availableParts(g),old+4);assert.deepEqual(g.stock,before.stock);assert.deepEqual(g.prep,before.prep);rt(g);
 const different=structuredClone(before),stale=U.begin(different,'supper');stale.guide();
 for(let i=0;i<400&&!stale.s.near;i++)stale.step(.02);
 P.sleep(different);assert.equal(stale.raise(2),false);assert.equal(stale.s.done,'任务已更新');assert.equal(Y.availableParts(different),old)
});
test('海龟代送保留当时的速度，事后打蜡不改旧评价，选海贝时只领零件',()=>{
 const g=seek(J.full(),1),slow=collect(g,1);
 assert.equal(slow.fast,false);seek(g,5);const n=Y.availableParts(g);collect(g);
 assert.ok(S.effects(g).wax);assert.equal(slow.fast,false);assert.equal(Y.availableParts(g),n);
 seek(g,1);assert.equal(collect(g,1).fast,true);seek(g,5);collect(g,1);assert.equal(Y.availableParts(g),n+2);rt(g)
});
test('特辣版按当天标价逐道加三成，口味、火候、原料与第二天都不受影响',()=>{
 const g=seek(J.full(),4),menu=()=>P.mealPrice.map((_,i)=>P.menuPrice(g,i)),label=menu(),base=Y.price(g,122),dish=P.dishQuote(g,2,3,true);
 collect(g,1);assert.deepEqual(menu(),label.map(n=>Math.round(1.3*n)));assert.equal(Y.price(g,122),Math.round(1.3*base));
 const alt=P.dishQuote(g,2,3,true);for(const key of ['flavor','heat','herbs'])assert.equal(alt[key],dish[key]);
 assert.equal(Y.price(rt(g),122),Y.price(g,122));P.sleep(g);assert.deepEqual(menu(),label);assert.equal(Y.price(g,122),base);rt(g)
});
test('剥虾加赛把整笔小费翻倍，和满月同晚也不超账；次日消退',()=>{
 for(const moon of [false,true]){
  const g=seek(J.full(),2,x=>!moon||x.day%7===0);
  if(moon)assert.ok(Y.festival(g));
  const compare=structuredClone(g);collect(g);
  const normal=H.six(compare),contest=H.six(g);assert.equal(contest.tips,normal.tips*2);
  assert.equal(contest.earned-normal.earned,normal.tips);
  assert.equal(g.coins-compare.coins,normal.tips);assert.equal(L.open(g).money.streetTip-L.open(compare).money.streetTip,normal.tips);
  assert.equal(rt(g).rush.bonus,g.rush.bonus);P.sleep(g);assert.equal(S.effects(g).tip,false);rt(g)
 }
});
test('荧光牌可在声望二级临时接十二桌，过夜恢复。后院稻草人永久留下，不算节日或升声望',()=>{
 const g=seek(H.start(),6,x=>x.day%7!==0);assert.equal(V.capacity(g),0);
 const h=structuredClone(g);collect(g,1);assert.equal(V.capacity(g),12);
 assert.equal(Y.eventOn(g),false);assert.ok(V.plan(g,P,1));assert.equal(V.capacity(rt(g)),12);
 P.sleep(g);assert.equal(V.capacity(g),0);assert.equal(S.effects(g).sign,false);
 collect(h);assert.equal(V.capacity(h),0);assert.equal(h.bonds.people[1].extras,2);
 P.sleep(h);assert.equal(S.effects(rt(h)).scare,true);assert.equal(h.revival.level,2)
});
test('投喂刺豚后跟随有速度上限，暂停冻结且不占捕获格；找表另一支给感谢礼与口碑',()=>{
 const g=seek(J.full(),7),h=structuredClone(g),money=g.coins,n=Y.score(g).praise;
 collect(h);assert.equal(h.coins,money+88);assert.equal(Y.score(h).praise,n+2);assert.equal(S.effects(h).puffer,false);
 collect(g,1);P.sleep(g);assert.equal(g.coins,money);assert.equal(S.effects(rt(g)).puffer,true);
 const size=g.fishBook.box.length,run=D.begin(g,0);assert.ok(run.s.puffer);
 const pet=run.s.puffer;assert.ok(!run.s.fish.includes(pet));
 for(let j=0;j<120;j++){
  const x=pet.x,y=pet.y;
  run.step(.025,{x:j<55?1:-1,y:j%33<17?1:-1});
  assert.ok(Math.hypot(x-pet.x,y-pet.y)<=.025*248+.001);assert.ok(pet.x>=24&&pet.x<=616)
 }
 run.pause(true);const snap=structuredClone(pet);run.step(.05,{x:1});assert.deepEqual(pet,snap);
 run.stop();assert.equal(g.fishBook.box.length,size);rt(g)
});
test('周年宴只请已相识且可送礼的街坊，席位与祝词随当日保存，不邀请钱万顺或奶奶',()=>{
 for(const g of [H.get('#play=R08'),J.full()]){
  const start=Y.availableParts(g),available=S.cast.filter(i=>F.met(g,i));
  seek(g,11);const row=collect(g),party=S.party(g,row);assert.equal(g.day,30);assert.deepEqual(party.map(v=>v.id),available);
  assert.ok(party.every(v=>v.words.length>8&&v.id!==7&&v.id!==11));assert.equal(Y.availableParts(g),start+10);
  for(const i of F.people.keys())assert.equal(g.bonds.people[i].extras,Number(available.includes(i)));
  for(const k of ['B','C','A']){P.finish(g,k);assert.deepEqual(S.party(g,row),party);assert.equal(Y.availableParts(rt(g)),start+10)}
  P.sleep(g);seek(g,11);assert.equal(g.day,60);collect(g);assert.equal(Y.availableParts(rt(g)),start+20)
 }
});
test('喜糖分红跨日、换归宿与整次读回仍只收一笔，和当天红包可在同一账页累计',()=>{
 const g=seek(J.full(),10),coins=g.coins;collect(g);assert.equal(g.coins,coins);assert.ok(P.finish(g,'A'));
 const h=rt(g);const out=P.sleep(h);assert.equal(S.morning(h),'');assert.ok(out.some(s=>s.includes('分红 52 枚')));assert.equal(h.coins,coins+52);
 assert.equal(L.open(h).money.streetGift,52);const doc=rt(h);
 assert.ok(P.finish(doc,'B'));assert.equal(doc.coins,coins+52);
 const o=S.offer(doc),cash=o.options[0].cash||0;collect(doc,0);assert.equal(L.open(doc).money.streetGift,52+cash);
 P.sleep(doc);assert.equal(L.open(doc).money.streetGift,0);rt(doc)
});
test('小事簿翻过三十则后仍能找到之前的猫咪与掌勺封面，记住最晚拍摄日',()=>{
 const g=seek(J.full(),8);collect(g);const first=g.day;seek(g,8);collect(g,1);const second=g.day;
 for(let i=0;i<51;i++){P.sleep(g);if(S.offer(g).id!==8)collect(g)}
 assert.deepEqual(rt(g).street.covers,[first,second]);assert.equal(g.street.history.length,30);assert.ok(g.street.history.every(row=>row.id!==8));
 seek(g,8);collect(g,1);assert.deepEqual(rt(g).street.covers,[first,g.day])
});
test('伪造日常奖励、重叠日期、未解锁来宾、无效路线、越界和缺失字段不能混入导入存档',()=>{
 const g=seek(J.full(),11);collect(g);rt(g);
 for(const mutate of [
  h=>h.street.history.push({...h.street.history[0]}),
  h=>h.street.tally[11][0]++,h=>h.street.history[0].mask|=128,h=>h.street.history[0].day=29,
  h=>h.street.history[0].pick=1,h=>h.street.history[0].route='Z',
  h=>h.street.tally[8][1]=2,h=>h.street.covers[0]=30,h=>h.street.last[3]=30,
  h=>h.street.last[9]=31,h=>h.street.allies[0]++,h=>h.bonds.people[9].extras++,
  h=>h.ledger[0].money.streetGift++,h=>delete h.street.history,h=>delete h.street
 ]){
  const h=structuredClone(g);mutate(h);
  assert.throws(()=>H.roundTrip(h),TypeError,mutate.toString())
 }
});
