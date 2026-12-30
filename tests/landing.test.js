'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model.js'),A=require('../acts.js'),E=require('../coast.js'),V=require('../voyages.js');
const Archives=require('../archives.js'),L=require('../landing.js');
global.window={};require('../dive.js');require('../story.js');require('../drama.js');require('./checkpoints.js');
const short=window.TideStory,full=A.expanded(short,window.TideDrama);
const stage=n=>P.readProgress(TideReview.make(n,P));
function dive(g,z='D'){
 const s=window.createDive({zone:z,coast:E.survey(g,z),xp:g.xp,capacity:P.capacity(g),chest:z!=='D'||g.chest,
   hasLamp:z!=='D'||g.lamp,elite:z!=='D'||g.elite,rescued:z!=='D'||g.rescued,clean:g.clean,waste:g.waste,ultimate:g.heart}).state;
 s.cargo=[];return s
}
function store(g){
 const data=new Map(),deny=new Set();
 const driver={getItem:k=>data.get(k)??null,setItem(k,v){if(deny.has(k))throw Error('full');data.set(k,v)},removeItem:k=>data.delete(k)};
 const open=()=>Archives.create({key:'g',backend:()=>driver,parse:P.readProgress}),db=open();
 assert.equal(db.auto(g),true);
 return {data,deny,open,db}
}
test('所有验收起点与可用海域均可暂存，空手不生成卡片，保留收获只结算一次',()=>{
 let cases=0;
 TideReview.list.forEach((_,i)=>{
  for(const zone of E.zones){
   const base=stage(i);if(!E.open(base,zone))continue;
   const g=structuredClone(base),s=dive(g,zone),{db,open,data}=store(base);
   assert.ok(!L.gains(base,g,s));
   const before=L.stamp(g,s);
   s.bag[0]++;s.xp+=2;assert.notEqual(L.stamp(g,s),before);
   assert.ok(L.gains(base,g,s));
   const {next}=L.prepare(g,s,false,full);
   assert.deepEqual(g,base);
   assert.equal(next.stock[0],g.stock[0]+1);assert.equal(next.chest,g.chest);
   assert.equal(db.reserve(base,next,zone),true,zone+' #'+i);
   const offer=open().pending(base);
   assert.deepEqual(offer,{base,next,zone});assert.deepEqual(db.recover().value,base);
   assert.deepEqual(L.describe(base,next),{items:[],fish:1,trash:0,xp:2,crew:0});
   assert.equal(db.auto(next),true);
   assert.equal(db.pending(next),null);assert.equal(db.pending(base),null);
   db.forget(base);assert.ok(!data.has('g.return'));assert.deepEqual(open().load().value,next);cases++
  }
 });
 assert.ok(cases>TideReview.list.length)
});
test('事故返航保留海王、邮差和网扣对白的页码，读完的片段不会再放',()=>{
 for(const [id,key] of [['4.1','king'],['4.2','letter'],['3.3-未送','buckle']]){
  const base=stage(4),g=structuredClone(base),s=dive(g);
  g[key]=true;s.openStory=id;s.openPage=0;
  assert.ok(L.gains(base,g,s));const stamp=L.stamp(g,s);
  s.openPage=1;assert.notEqual(stamp,L.stamp(g,s));
  const n=L.prepare(g,s,false,full,id).next;assert.equal(n.pending[0],id);assert.equal(n.pendingLine,1);
  g.said.push(id);const read=L.prepare(g,s,false,full,id).next;assert.deepEqual(read.pending,[]);assert.equal(read.pendingLine,0);
  const {db}=store(base);assert.ok(db.reserve(base,n,'D'));assert.ok(db.reserve(base,read,'D'));
  assert.deepEqual(db.pending(base).next,read)
 }
});
test('外海委托只标记为可交付，奖励仍由玩家返港后领取，旧街图纸不受影响',()=>{
 for(const [id,z] of [['B1','B'],['C1','C']]){
  const g=stage(10);g.chest=false;assert.ok(V.take(g,id,0));const s=dive(g,z);
  s.cargo.push(id);assert.ok(L.gains(g,g,s));
  const {next,deliveries}=L.prepare(g,s,false,full);
  assert.deepEqual(deliveries,[id]);assert.equal(next.chest,false);
  assert.equal(V.status(g,id),'taken');assert.equal(V.status(next,id),'ready');
  assert.equal(next.coins,g.coins);assert.deepEqual(L.describe(g,next).items,[V.entries[id].title]);
  const {db}=store(g);assert.equal(db.reserve(g,next,z),true);assert.equal(db.reserve(g,next,'D'),false)
 }
});
test('潮汐之心首次脉冲无鱼也有暂存，换日后伙计收获只入库一次',()=>{
 const g=stage(7);g.crew=true;g.crewAway=true;g.crewAuto=true;
 const s=dive(g);s.pulses=1;assert.ok(L.gains(g,g,s));
 for(const brief of [true,false]){
  const {next,trial,crewArrival}=L.prepare(g,s,brief,brief?short:full);
  assert.equal(trial,true);assert.equal(crewArrival,true);
  assert.equal(next.day,g.day+1);assert.deepEqual(next.pending,['终4']);
  assert.deepEqual(L.describe(g,next),{items:['潮汐之心试用'],fish:0,trash:0,xp:0,crew:3});
  assert.equal(next.crewCount,3);assert.equal(next.crewLast,g.day);assert.equal(next.crewAway,true);
  const {db}=store(g);assert.ok(db.reserve(g,next,'D'));assert.equal(db.pending(g).next.day,g.day+1)
 }
});
test('坏数据、跨旅程、跨海域和只读存储不会伤及自动存档',()=>{
 const g=stage(4),s=dive(g);s.bag[1]=1;s.xp+=3;
 const {next}=L.prepare(g,s,false,full),{data,deny,db}=store(g);
 deny.add('g.return');assert.equal(db.reserve(g,next,'D'),false);assert.equal(db.pending(g),null);
 deny.clear();assert.equal(db.reserve(g,next,'D'),true);const raw=data.get('g.return');
 for(const v of [null,0,'{','{}',JSON.stringify({base:g,next,zone:'B'})]){
  data.set('g.return',v);assert.equal(db.pending(g),null);assert.deepEqual(db.load().value,g)
 }
 for(const patch of [{coins:91},{stock:[8,8,1,0]},{visits:1},{home:true},{sold:g.sold+1},{crewCount:3},{day:g.day+1}]){
  const b={...next,...patch};
  data.set('g.return',JSON.stringify({base:g,next:b,zone:'D'}));
  assert.equal(db.pending(g),null);assert.equal(db.reserve(g,b,'D'),false)
 }
 data.set('g.return',raw);
 const other=stage(6);db.forget(other);assert.equal(data.get('g.return'),raw);
 assert.ok(db.auto(other,true));assert.equal(db.pending(g),null);assert.equal(db.pending(other),null);
 assert.equal(db.reserve(g,next,'D'),false);assert.deepEqual(db.load().value,other)
});
test('验收页不读写暂存，主动放弃时只删除相同旅程的回港副本',()=>{
 const g=stage(4),s=dive(g);s.chest=true;
 const {next}=L.prepare(g,s,false,full),{db}=store(g);
 assert.ok(L.gains(g,g,s));assert.ok(db.reserve(g,next,'D'));db.forget(g);
 assert.equal(db.pending(g),null);assert.deepEqual(db.load().value,g);
 let calls=0;
 const preview=Archives.create({key:'g',temporary:true,parse:P.readProgress,backend:()=>{calls++;throw Error()}});
 preview.forget(g);assert.equal(preview.pending(g),null);assert.equal(preview.reserve(g,next,'D'),false);assert.equal(calls,0)
});

test('空篓返航逐项列出本趟线索，按实际领取顺序去重，旧线索不会跨趟重记',()=>{
 const base=stage(4),g=structuredClone(base),s=dive(g);
 const outer=stage(10);outer.letter=false;
 assert.equal(L.receive(outer,dive(outer,'C'),'letter'),false);
 assert.equal(L.receive(g,s,'coins'),false);
 for(const k of ['buckle','letter','king']){
  assert.ok(L.receive(g,s,k));assert.equal(L.receive(g,s,k),false)
 }
 const {unit,next,rewards}=L.prepare(g,s,false,full);
 assert.equal(unit,0);assert.deepEqual(rewards,['锈红网扣','奶奶的信与管线图','海王的消息']);
 assert.deepEqual(L.describe(base,next).items.sort(),[...rewards].sort());
 assert.deepEqual(L.prepare(next,dive(next),false,full).rewards,[])
});

test('购置新灯后潜水返航保留原装，不能用临时返航夹带免费改装或解锁',()=>{
 const F=require('../fittings'),base=require('./runs').load(5,P);
 assert(F.apply(base,[0,1,0,0],32));
 const {db}=store(base),g=structuredClone(base),s=dive(g);
 s.bag[0]++;s.xp+=2;
 const {next}=L.prepare(g,s,false,full);
 assert.equal(db.reserve(base,next,'D'),true);
 assert.deepEqual(db.pending(base).next.fittings,base.fittings);
 for(const key of ['arranged','owned']){
  const other=structuredClone(next);
  other.fittings[key][1]=key==='arranged'?0:7;
  assert.deepEqual(P.readProgress(other),other);
  assert.equal(db.reserve(base,other,'D'),false);
  assert.deepEqual(db.pending(base).next,next)
 }
});

test('鱼灯引路成绩在普通潜水与意外返航期间不变，与旧版的暂存返航兼容',()=>{
 const base=require('./runs').after.load(8,P);
 const Guide=require('../escort'),run=Guide.create(base,'D'),state=run.state;
 for(let i=0;i<1800&&!state.done;i++){
  if(i%4===0){
   if(!state.cool&&run.report().near)run.light();
   else if(!state.course)run.follow()
  }
  run.update(1/30)
 }
 assert(Guide.record(base,run));
 const {db}=store(base),g=structuredClone(base),s=dive(g);
 s.bag[0]++;s.xp+=2;
 const {next}=L.prepare(g,s,false,full);
 assert(db.reserve(base,next,'D'));
 const edited=structuredClone(next);edited.escort.D.count++;
 assert.deepEqual(P.readProgress(edited),edited);
 assert.equal(db.reserve(base,edited,'D'),false);
 assert.deepEqual(db.pending(base).next.escort,base.escort);
 const old=structuredClone(base);delete old.escort;
 const legacy=store(old),unchanged=structuredClone(next);delete unchanged.escort;
 assert(legacy.db.reserve(old,unchanged,'D'));
 const cached=JSON.parse(legacy.data.get('g.return'));
 delete cached.base.escort;delete cached.next.escort;legacy.data.set('g.return',JSON.stringify(cached));
 assert.deepEqual(legacy.open().pending(old).next.escort,Guide.fresh())
});
test('续档核对离港时的三尾鱼种，拒绝多发、换配方或用次日新篓替换当趟',()=>{
 for(const i of [4,7])for(const current of [0,1,2,3])for(const order of [0,1,2,3,4]){
  const g=stage(i);P.build(g,'crew');P.crewSchedule(g,true);g.crewOrder=order;g.crewCatch=current;
  const {db}=store(g),s=dive(g);s.bag[1]=1;s.xp+=3;if(i===7)s.pulses=1;
  const meal=P.crewManifest(g),{next,crewArrival,crewFish}=L.prepare(g,s,false,full);
  assert.ok(crewArrival);assert.deepEqual(crewFish,meal);
  assert.deepEqual(next.stock,g.stock.map((n,j)=>n+s.bag[j]+meal[j]));
  assert.equal(db.reserve(g,next,'D'),true);
  const edits=[{crewOrder:(order+1)%5},{crewCatch:(next.crewCatch+1)%4},{crewAuto:false},{crewAway:!next.crewAway},{crewLast:0}];
  for(const patch of edits)assert.equal(db.reserve(g,{...next,...patch},'D'),false);
  assert.deepEqual(db.pending(g).next,next)
 }
});

test('返港新对白读完可接着看订单、试算和渔具路线，复看小结不会再催读',()=>{
 const scenes=['4.1-鱼灯','4.1-宝箱'],said=[],journey={scenes,deliveries:[],trial:false};
 assert.deepEqual(L.onward(journey,false,said,full),{destination:'pier',unread:true,optional:true});
 said.push(scenes[0]);assert.equal(L.onward(journey,false,said,full).unread,true);
 said.push(scenes[1]);assert.deepEqual(L.onward(journey,false,said,full),{destination:'pier',unread:false,optional:true});
 assert.deepEqual(L.onward(journey,false,[],{}),{destination:'pier',unread:false,optional:true})
});
test('潮汐之心试用、交委托和主动回家的下一站优先，不接额外入口',()=>{
 for(const trial of [true,false])for(const deliveries of [[],['D1']])for(const home of [false,true]){
  for(const scenes of [[],['4.1-鱼灯']]){
   const route=L.onward({trial,deliveries,scenes},home,[],full);
   assert.equal(route.destination,trial?'chapter':deliveries.length?'board':home?'home':'pier');
   assert.equal(route.optional,!trial&&!deliveries.length&&!home);
   assert.equal(route.unread,!!scenes.length)
  }
 }
});

test('提前救巨鱼，隔天签收旧图时补验管口，读完后再下海不会重播',()=>{
 const g=stage(4),s=dive(g);
 s.boss=1;const early=L.prepare(g,s,false,full);
 assert.ok(early.next.rescued&&!early.next.letter);assert.ok(early.scenes.includes('4.3'));assert.ok(!early.scenes.includes('4.3-验图'));
 const next=early.next;
 next.said.push(...next.pending);next.pending=[];next.king=true;next.lamp=true;next.lit=next.day;
 P.sleep(next);const later=dive(next);assert.ok(L.receive(next,later,'letter'));
 const fromLetter=L.prepare(next,later,false,full);
 assert.deepEqual(fromLetter.next.pending,['4.3-验图']);assert.deepEqual(fromLetter.scenes,['4.3-验图']);
 assert.deepEqual(L.prepare(next,later,true,short).next.pending,[]);
 const finished=fromLetter.next;finished.said.push(...finished.pending);finished.pending=[];P.sleep(finished);
 assert.deepEqual(L.prepare(finished,dive(finished),false,full).next.pending,[])
});
test('先救巨鱼再取信，断在邮差读信时，先从信件页恢复再验图',()=>{
 const g=stage(5);g.rescued=true;g.letter=false;g.said=g.said.filter(k=>!['4.2','4.3-验图'].includes(k));
 const s=dive(g);assert.ok(L.receive(g,s,'letter'));s.openStory='4.2';s.openPage=3;
 const plan=L.prepare(g,s,false,full,s.openStory);
 assert.deepEqual(plan.next.pending,['4.2','4.3-验图']);assert.equal(plan.next.pendingLine,3);
 const a=P.readProgress(JSON.parse(JSON.stringify(plan.next)));assert.deepEqual(a.pending,plan.next.pending);
 g.said.push('4.3-验图');assert.deepEqual(L.prepare(g,s,false,full,s.openStory).next.pending,['4.2'])
});
test('送饭当日已有管线图时，任务指向等饭盒而非不存在的旧街网扣',()=>{
 const g=stage(5);g.gift='sent';g.giftDay=g.day;g.buckle=false;g.reunion=false;
 const goal=P.objective(g);assert.equal(goal[0],'house');assert.match(goal[1],/饭盒/);
 P.sleep(g);assert.ok(g.buckle&&g.reunion);assert.doesNotMatch(P.objective(g)[1],/饭盒|旧街/)
});
test('旧档原先只写入收信或管口，补在片段末尾，不重置已读页码或重播后续',()=>{
 const g=stage(5);g.rescued=true;g.said=g.said.filter(k=>k!=='4.2');
 for(const ids of [['4.2'],['4.1-净海','4.3'],['4.2','4.3']]){
  const list=L.withComparison(g,ids);
  assert.deepEqual(list,[...ids,'4.3-验图']);assert.deepEqual(A.resumeList(g,full,list),list);
  assert.deepEqual(L.withComparison(g,list),list);
  assert.deepEqual(L.withComparison(g,ids,true),ids);
  for(const changed of [{letter:false},{rescued:false},{traced:true},{said:['4.3-验图']}])assert.deepEqual(L.withComparison({...g,...changed},ids),ids)
 }
 for(const ids of [[],['4.3-巨鱼'],['4.2','4.4']])assert.deepEqual(L.withComparison(g,ids),ids)
});

const NN=require('../neighbors'),Passage=require('../passage');
function waterBase(id){
 if(id!=='1C'){
  const g=stage(5);g.elite=true;return g
 }
 const g=stage(0);
 Object.assign(g,{period:'dusk',stock:[3,1,0,0],visits:1,said:['1.1','1.2']});
 P.sell(g,1);P.sleep(g);return P.readProgress(g)
}
test('第二天的老食客和旧街三位朋友逐页续读。空篓能放弃，选项前后都不多给一份收益',()=>{
 for(const id of ['1C',...NN.water])for(const brief of [false,true]){
  const base=waterBase(id),g=structuredClone(base),s=dive(g),{db,open}=store(base);
  const mark=L.stamp(g,s);assert.equal(L.gains(base,g,s),false);
  const words=brief?short:full;
  for(const [part,page] of [['lines',0],['lines',1],['choose',0]]){
   s.side={id,part,page};assert.ok(L.gains(base,g,s));assert.notEqual(L.stamp(g,s),mark);
   const {next}=L.prepare(g,s,brief,words);
   assert.equal(next.passage.step,'waterShort');assert.equal(next.passage.brief,brief);
   assert.deepEqual(next.passage.side,s.side);assert.equal(next.visits,base.visits+1);
   assert.equal(next.day,g.day);assert.equal(next.period,'dusk');
   assert.equal(next.coins,g.coins);assert.deepEqual(next.stock,g.stock);
   assert.equal(db.reserve(base,next,'D'),true);
   assert.deepEqual(open().pending(base).next,next);assert.deepEqual(db.load().value,base);
   if(part==='lines')assert.equal(NN.award(next,id,1,'landed'),false)
  }
  const next=open().pending(base).next;
  assert.equal(NN.award(next,'3C',0,'landed'),false);
  assert.ok(NN.award(next,id,1,'landed'));assert.equal(NN.award(next,id,0,'landed'),false);
  next.passage.side=Passage.sideCut(next,next.passage,id,'reply',0,P.fish);
  assert.equal(db.auto(next),true);assert.equal(open().pending(base),null);
  const actual=open().load().value;assert.deepEqual(actual.passage.side,{id,part:'reply',page:0});
  assert.equal(NN.award(actual,id,1,'landed'),false);assert.equal(actual.coins,base.coins);
  assert.deepEqual(g,base);delete s.side;assert.equal(L.gains(base,g,s),false);assert.equal(L.stamp(g,s),mark)
 }
});
test('同趟两位朋友可先答海王，再在邮差的选择页或回应中断。只入库一尾和一次经验',()=>{
 const base=waterBase('4A'),g=structuredClone(base),s=dive(g),{db,open}=store(base);
 s.bag[0]=1;s.xp+=2;assert.ok(NN.award(g,'4A',1,'sea'));
 s.side={id:'4B',part:'choose',page:0};
 const choose=L.prepare(g,s,false,full).next;assert.ok(db.reserve(base,choose,'D'));
 assert.deepEqual(L.describe(base,choose).items,['访友 · 海王']);
 assert.equal(NN.award(choose,'4A',1,'landed'),false);
 assert.ok(NN.award(g,'4B',0,'sea'));s.side.part='reply';
 const reply=L.prepare(g,s,false,full).next;assert.ok(db.reserve(base,reply,'D'));
 assert.deepEqual(L.describe(base,reply).items,['访友 · 海王','访友 · 海龟邮差']);
 const now=open().pending(base).next;assert.deepEqual(now.neighbors,g.neighbors);
 assert.deepEqual(now.passage.side,s.side);assert.equal(now.stock[0],base.stock[0]+1);assert.equal(now.xp,base.xp+2);
 assert.equal(db.auto(now),true);assert.equal(open().pending(base),null);
 delete s.side;assert.ok(L.gains(base,g,s));assert.equal(L.prepare(g,s,false,full).next.passage,null)
});

test('拿到海图再找邮差时，续读后才看验图。救援、宝箱、鱼灯的待看顺序和原本返港一致',()=>{
 const base=waterBase('4B');
 Object.assign(base,{letter:false,rescued:true});base.said=base.said.filter(k=>!['4.2','4.3-验图'].includes(k));
 const g=structuredClone(base),s=dive(g);assert.ok(L.receive(g,s,'letter'));g.said.push('4.2');
 s.side={id:'4B',part:'choose',page:0};
 const {next}=L.prepare(g,s,false,full);
 assert.deepEqual(next.pending,['4.3-验图']);assert.equal(next.pendingLine,0);
 const {db,open}=store(base);assert.ok(db.reserve(base,next,'D'));
 assert.deepEqual(open().pending(base).next.passage.side,s.side);
 for(const pending of [['4.3-验图','4.3-验图'],['4.3-验图','4.3'],['4.1-宝箱'],['4.1-净海'],['4.2'],['终4']]){
  assert.throws(()=>P.readProgress({...next,pending}))
 }
 assert.throws(()=>P.readProgress({...next,pendingLine:1}));
 const early=stage(4);early.king=true;early.said.push('4.1');
 const trip=dive(early);Object.assign(trip,{boss:true,chest:true,found:true,side:{id:'4A',part:'lines',page:2}});
 const n=L.prepare(early,trip,false,full).next;
 assert.deepEqual(n.pending,['4.1-宝箱','4.1-鱼灯','4.3']);
 assert.ok(store(early).db.reserve(early,n,'D'));assert.deepEqual(P.readProgress(n).passage.side,trip.side);
 assert.equal(L.prepare(early,trip,false,full,'','manual').next.passage,null)
});
test('返港拒绝错页、错海域、重复选择和未解救时伪造的刺豚约定，不覆盖有效旅程',()=>{
 const base=waterBase('4C'),s=dive(base),{db,open}=store(base);
 s.side={id:'4C',part:'choose',page:0};
 const {next}=L.prepare(base,s,false,full);assert.ok(db.reserve(base,next,'D'));
 for(const bad of [null,{...s.side,page:1},{...s.side,part:'reply'},{...s.side,part:'lines',page:99},{...s.side,id:'1C'},{...s.side,id:'3C'},{...s.side,id:'5A'}]){
  const attempt={...next,passage:{...next.passage,side:bad}};
  assert.throws(()=>P.readProgress(attempt));assert.equal(db.reserve(base,attempt,'D'),false)
 }
 assert.equal(db.reserve(base,next,'C'),false);
 assert.throws(()=>P.readProgress({...next,period:'night'}));
 const gone=structuredClone(next);gone.coast.D.tide--;assert.throws(()=>P.readProgress(gone));
 assert.deepEqual(open().pending(base).next,next);
 const first=stage(5),sea=dive(first);sea.elite=true;sea.side=s.side;
 const fake=L.prepare(first,sea,false,full).next;assert.equal(store(first).db.reserve(first,fake,'D'),false);
 const answered=waterBase('4A');assert.ok(NN.award(answered,'4A',0,'sea'));
 const d=dive(answered);d.side={id:'4A',part:'reply',page:0};
 assert.equal(store(answered).db.reserve(answered,L.prepare(answered,d,false,full).next,'D'),false)
});
