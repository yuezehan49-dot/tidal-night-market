'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),Q=require('./entry'),runs=require('./runs'),B=require('../provision'),A=require('../cookbook');
const cards=Q.list(P);
test('导航起点按白名单还原各自的内存进度，每次试完重开都是独立副本',()=>{
 assert.equal(Q.list(P,{legacy:true}).length,54);assert.equal(cards.length,90);assert.equal(new Set(cards.map(r=>r.code)).size,cards.length);
 for(const c of cards){
  const {code,group,i,record}=Q.at(c.hash,P);
  assert.equal(code,c.code);assert.equal(group,c.group);assert.equal(record.day,c.day);
  assert.equal(record.coins,c.coins);assert.equal(P.total(record.stock),c.fish);
  assert.ok(c.label&&c.note);
  assert.deepEqual(P.readProgress(record),record);
  if(group==='R'||group==='A')assert.deepEqual(record,(group==='R'?runs:runs.after).load(i,P));
  record.coins=0;record.stock[0]=999;record.prep.D2={fish:3,dish:5};
  const fresh=Q.at(c.hash,P).record;
  assert.equal(fresh.coins,c.coins);assert.equal(P.total(fresh.stock),c.fish);
  assert.notEqual(fresh.prep.D2?.fish,3)
 }
});
test('导航不会接收网址里自带的存档、命令或越界编号',()=>{
 for(const hash of ['',null,'#play=R00','#play=A10','#play=C19','#play=T19','#play=H13','#play=D13','#play=S13','#play=S00','#play=S10&open=slot','#play=s08','#play=D00','#play=H-1','#play=H04&open=foo','#play=R1','#play=T01#play=R01',
 '#play=T01&money=90','#play=../','#play=__proto__','#play=constructor','#play=<img>','#play=A01\n','#play=t07',[],12]){
  assert.equal(Q.at(hash,P),null)
 }
});
test('专项起点能提供提示里标出的食材、预订、演练、相册和伙计状态',()=>{
 const t=i=>Q.at('#play=T'+String(i).padStart(2,'0'),P).record;
 assert.equal(t(1).served,0);assert.ok(t(1).chest);assert.equal(t(1).stock[2],1);
 assert.equal(t(2).openingPlate.dish,2);
 for(const i of [3,4])assert.equal(t(i).regulars.filter(q=>q.order).length,5);
 assert.equal(P.total(t(3).stock),4);assert.equal(P.total(t(4).stock),5);
 assert.equal(t(5).photos.length,9);assert.ok(t(6).drills.standard[0].route.length);
 assert.ok(t(6).drills.relaxed[0].route.length);assert.equal(P.total(t(7).stock),0);
 assert.equal(A.headline(t(8)).omitHerbs,true);assert.equal(t(8).room.herbs,1);
 assert.equal(B.sale(t(9),-1).alternative.income,318);assert.equal(t(10).coins,458);
 assert.deepEqual(t(10).stock,[1,1,1,0]);assert.equal(B.saved(t(10)).length,3);
 assert.deepEqual(P.crewManifest(t(11)),[2,1,0,0]);assert.equal(A.card(t(12),3).held,true)
});

test('T13 至 T18 直接提供回游、改约和双灶续单的专项起点',()=>{
 const E=require('../coast'),L=require('../lens'),C=require('../counter'),N=require('../neighbors');
 const t=i=>Q.at('#play=T'+i,P).record;
 assert.ok(E.zones.every(z=>E.restored(t(13),z)));
 assert.equal(t(13).photos.length,6);
 assert.deepEqual(L.collection(t(14).photos),{D:{i:6,mag:4},B:{i:7,mag:4},C:{i:8,mag:4}});
 assert.deepEqual(N.farewell(t(15),'rest'),['1A','1B']);
 assert.deepEqual(t(16).rush.queue.map(o=>o.dish),[0,1,2]);
 assert.deepEqual(t(17).rush.queue,t(16).rush.queue.filter(o=>o.dish!==1));
 assert.equal(t(17).coins-t(16).coins,60);
 assert.deepEqual(C.demand(t(18)),[2,2,2,0]);assert.deepEqual(t(18).stock,[1,1,1,0])
});

const jump=(k,n)=>Q.at('#play='+k+String(n).padStart(2,'0'),P);
test('十二个经营入口打开对应面板，深潜、收藏、后院与人物任务都在可操作节点',()=>{
 const B=require('../fishBook'),F=require('../bonds'),Y=require('../revival'),V=require('../visitors');
 const list=Array.from({length:12},(_,i)=>jump('H',i+1)),g=list.map(o=>o.record);
 assert.deepEqual(list.map(o=>o.open),['fish','box','medals','festival','garden','stories','cat','keeper','visitors','festival','tickets','album']);
 assert.ok(g.every(v=>v.route&&!v.pending.length&&!v.passage&&v.chapterShown===5&&P.chapter(v)===6));
 assert.equal(B.count(g[0]),31);assert.equal(B.record(g[0],23).n,0);assert.ok(B.visible(g[0],23));
 assert.equal(g[1].fishBook.box.length,47);assert.equal(B.count(g[2]),32);assert.equal(g[2].fishBook.reward,false);
 assert.equal(Y.holiday(g[3],14),true);assert.equal(Y.eventOn(g[3]),false);
 assert.ok(g[4].revival.plots.every(p=>p.water));assert.ok(Y.beds(g[4])===3);
 assert.equal(g[5].revival.level,3);assert.equal(g[5].rush.chain,6);
 assert.equal(F.goal(g[5],'king').type,'play');assert.equal(F.goal(g[6],'cat').type,'play');
 assert.equal(F.goal(g[7],'keeper').type,'play');assert.equal(g[7].period,'night');
 assert.equal(V.vacancy(g[8]),5);assert.equal(V.today(g[8])[0].slot,1);
 assert.ok(Y.festival(g[9]));assert.equal(V.vacancy(g[9]),12);assert.equal(V.today(g[10]).length,12);
 assert.equal(V.today(g[10]).reduce((t,row)=>t+row.earned,0),1564);
 assert.equal(g[11].street.tally.flat().filter(Boolean).length,22);assert.deepEqual(g[11].street.covers,[21,34])
});
test('D01 至 D12 每次进入当天都没有预选，换日自动收鱼和营业日条件一并成立',()=>{
 const S=require('../street');
 for(let i=0;i<12;i++){
  const {open,record:g}=jump('D',i+1);assert.equal(open,'daily');
  const q=S.offer(g);assert.equal(q.id,i);assert.equal(q.done,null);assert.equal(q.code,'E'+String(i+1).padStart(2,'0'));
  assert.deepEqual(g.street.history,[]);assert.equal(S.all(g),0);
  const a=q.options.at(-1);P.evening(g,'night');assert.ok(S.complete(g,q.id,a.pick,q.day,a.job));
  const reload=jump('D',i+1).record;assert.equal(S.offer(reload).done,null);assert.equal(S.all(reload),0);
  assert.notDeepEqual(g.street.history,reload.street.history);
  assert.equal(reload.day,q.day);assert.equal(reload.coins,4363);
  assert.equal(P.total(reload.stock),39+Math.max(0,q.day-20)*3)
 }
});
test('经营与日常不属于旧版进度，新增字段不可剥掉再伪作早期存档',()=>{
 const late=jump('H',12).record;
 for(const key of ['street','revival','bonds','fishBook']){
  const h=structuredClone(late);delete h[key];assert.throws(()=>P.readProgress(h),TypeError,key)
 }
 const prior=Q.list(P,{legacy:true});assert.equal(prior.length,54);
 assert.ok(prior.every(row=>!['H','D'].includes(row.group)));
 assert.equal(cards.filter(row=>row.group==='H').length,12);assert.equal(cards.filter(row=>row.group==='D').length,12)
});

test('连续新局 S01 到 S09 都来自相同玩法进度，刺豚与机械臂、潮汐之心和桌边回响保持原样',()=>{
 const S=require('./shoreJourney'),F=require('../bonds'),rows=cards.filter(c=>c.group==='S');
 assert.equal(rows.length,12);assert.equal(rows[0].name,'连续新局');assert.throws(()=>S.load(12,P),RangeError);
 const gs=rows.map(c=>Q.at(c.hash,P).record),[pier,home,third,food,light,pump,boss,heart,table]=gs;
 assert.deepEqual(gs.map(g=>[g.day,g.coins,P.total(g.stock),g.xp]),[
  [2,12,3,9],[2,0,1,9],[3,85,4,42],[4,101,5,42],[4,101,8,56],[5,161,10,96],
  [5,161,10,96],[5,161,10,96],[6,161,26,133],...[0,1,2].map(()=>[7,341,29,133])]);
 assert.equal(pier.sold,1);assert.equal(pier.firstBuild,'');assert.equal(home.firstBuild,'home');
 assert.ok(home.room.owned.includes('cat'));assert.equal(home.room.petCount,1);assert.equal(third.openingPlate.dish,2);
 assert.equal(third.family,'');assert.equal(food.gift,'sent');assert.equal(food.soup,'spicy');assert.equal(food.family,'挪碗');
 assert.equal(food.elite,false);assert.ok(light.elite&&light.king&&light.crew&&light.lamp&&!light.lit);
 assert.equal(light.regulars.filter(r=>r.order).length,2);
 assert.ok(pump.rescued&&pump.letter&&pump.buckle&&!pump.traced);assert.equal(pump.photos.length,1);
 assert.ok(boss.traced&&boss.elite&&!boss.heart);assert.deepEqual(boss.said.slice(-2),['4.4-定位','4.4']);
 assert.equal(boss.bossStage,0);assert.ok(heart.heart&&!heart.trial&&heart.said.includes('刺豚支援'));
 assert.ok(table.trial&&!table.feast);assert.equal(F.goal(table,'case').type,'play');
 assert.equal(Object.keys(table.neighbors.choices).length,12);
 for(let i=0;i<9;i++){
  const g=gs[i];assert.deepEqual(g.endings,[]);
  const next=gs[i+1];
  for(const id of g.said)assert.ok(next.said.includes(id),id+' 丢失');
  for(const [id,pick] of Object.entries(g.neighbors.choices))assert.deepEqual(next.neighbors.choices[id],pick)
 }
});
test('连续新局三次独立通关，只有首选差事解锁，街坊决定、四桌寒暄和生活进度一致',()=>{
 const L=require('../living'),routes=['A','B','C'];
 let reference;
 for(const [i,key] of routes.entries()){
  const g=Q.at('#play=S'+(10+i),P).record;
  assert.equal(g.route,key);assert.deepEqual(g.endings,[key]);assert.ok(g.feast&&g.bonds.case.done&&g.elite&&g.rescued&&g.heart);
  assert.deepEqual(routes.filter(k=>L.isOpen(g,k)),[key]);
  assert.equal(Object.keys(g.neighbors.choices).length,15);
  assert.deepEqual(g.said.slice(-8),['52bowl','52sent','52hired','52hot','52cat','5.1','5.2','5.3']);
  const {route,endings,journal,street,...rest}=g;
  if(reference)assert.deepEqual(rest,reference);else reference=rest;
  for(const other of routes)assert.ok(P.finish(g,other));
  assert.equal(g.endings.length,3);
  assert.deepEqual(Q.at('#play=S'+(10+i),P).record.endings,[key])
 }
});

test('同一标签切换关卡只接受真实分章起点，校验链接时不提前创建进度',()=>{
 const assert=require('node:assert/strict');
 const entries=Q.list(P);assert.equal(entries.length,90);
 for(const c of entries){
  const x=Q.locate(c.hash);
  assert.deepEqual(x,{code:c.code,group:c.code[0],i:Number(c.code.slice(1))-1});
  assert.ok(!Object.hasOwn(x,'record'))
 }
 for(const hash of ['#','#play=S00','#play=C19','#play=H13','#play=C08&gold=80','#play=R1','#PLAY=C01','#play=C11suffix'])
  assert.equal(Q.locate(hash),null)
});
