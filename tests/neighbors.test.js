'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),NN=require('../neighbors'),E=require('../coast'),S=require('../shoals'),N=require('../navigation'),L=require('../landing'),Archives=require('../archives');
global.window={};require('../dive');require('../story');require('./checkpoints');
const start=n=>P.readProgress(TideReview.make(n,P));
function night(){
 const g=start(0);
 Object.assign(g,{period:'dusk',stock:[3,1,0,0],visits:1,said:['1.1','1.2']});P.sell(g,1);
 return g
}
function sample(id){
 let g=start(3),stage='port';
 g.lampsAt=g.day;
 switch(id){
 case '1A':case '1B':g=night();break;
 case '1C':g=night();P.sleep(g);break;
 case '2A':g.period='day';break;
 case '2B':g.period='day';P.build(g,'crew');P.evening(g);break;
 case '3A':g.family='挪碗';g.neighbors.relay=g.day;P.sleep(g);break;
 case '3B':g.soup='spicy';g.neighbors.soup=g.day;P.sleep(g);P.evening(g);break;
 case '4A':case '4B':case '4C':g=start(5);g.elite=true;stage='sea';break;
 case '5A':case '5B':g=start(8);stage='table';break;
 case '5C':g=start(8);stage='invite';break
 }
 return {g,stage}
}
test('五章 15 场、30 个选项与 77 句闲聊均有台词和明确出处',()=>{
 assert.equal(NN.ids.length,15);
 assert.equal(NN.chatter.length,11);
 assert.equal(NN.chatter.flatMap(e=>e.lines).length,77);
 assert.equal(NN.ids.flatMap(id=>NN.plays[id].picks).length,30);
 for(const k of NN.ids){
  const scene=NN.plays[k];assert.ok(scene.lines.length&&scene.title&&NN.notes[k].length>=5);
  assert.equal(scene.picks.length,2);
  assert.notEqual(scene.picks[0].label,scene.picks[1].label);
  for(const p of scene.picks)assert.ok(p.quote&&p.label&&p.reply.length)
 }
});
test('每场两种回应各自可达，最多结算一次，存取后不重开，不改变主线状态',()=>{
 for(const id of NN.ids)for(const n of [0,1]){
  const {g,stage}=sample(id);
  const before=P.readProgress(g);assert.ok(NN.available(g,stage).includes(id),id);
  assert.equal(NN.award(g,id,2,stage),false,id);
  assert.ok(NN.award(g,id,n,stage),id);
  assert.equal(NN.award(g,id,1-n,stage),false,id);
  const next=P.readProgress(g);
  assert.deepEqual(next.neighbors.choices[id],{day:g.day,pick:n});
  assert.equal(NN.offer(next,id,stage),false,id);
  const fee=id==='3C'&&!n?12:0;
  assert.equal(next.coins,before.coins+fee,id);
  assert.equal(next.revenue,before.revenue+fee,id);
  assert.deepEqual(P.objective(next),P.objective(before),id);
  if(fee)require('../ledger').cash(before,'pack',fee);
  assert.deepEqual({...next,neighbors:before.neighbors},before,id)
 }
});
test('第一晚交鱼按实际鱼种改口。葱花次日交货领一次，只用于收费菜，不透支二楼葱花',()=>{
 const g=night();assert.equal(g.firstFish,1);
 assert.ok(NN.format(g,'1C','第一尾银鳞鱼',P.fish).includes('晚霞鲷'));
 NN.award(g,'1A',0);
 assert.equal(NN.receive(g),false);P.sleep(g);
 assert.equal(NN.offer(g,'1A'),false);assert.equal(NN.offer(g,'1C','pier'),true);
 P.sell(g,0);assert.equal(NN.receive(g),true);assert.equal(NN.receive(g),false);
 g.shop=true;g.firstBuild='shop';g.family='直说';g.ginger=true;
 const gift=P.serve(g,4,0,2,'light','light',true);assert.equal(gift.herbs,0);assert.equal(g.neighbors.herb,1);
 const dish=P.serve(g,0,0,1,'spicy','light');assert.equal(dish.earned,34);assert.equal(dish.herbs,5);
 assert.equal(g.room.herbs,0);assert.equal(NN.receive(g),false);assert.equal(P.readProgress(g).neighbors.herb,2);
 const missed=night();NN.award(missed,'1A',0);P.sleep(missed);P.sleep(missed);assert.equal(NN.receive(missed),false)
});
test('清晨多两尾银鱼和深海鲷鱼都在真实鱼群及图鉴生效，其他海域不变',()=>{
 const g=night();NN.award(g,'1A',1);P.sleep(g);
 const original=S.stock('D',null),grown=S.stock('D',E.survey(g,'D'));
 assert.equal(grown.length,original.length+2);
 assert.ok(grown.slice(-2).every(o=>o.x<161&&o.id===0));P.sleep(g);assert.equal(NN.shoals(g).length,0);
 const deep=start(5);NN.award(deep,'4A',0,'sea');assert.equal(NN.shoals(deep).length,0);
 P.sleep(deep);const plan=E.survey(deep,'D');assert.deepEqual(plan.shoals,[[1,437,595]]);
 const d=window.createDive({zone:'D',coast:plan,xp:deep.xp});assert.ok(d.survey().fish.some(f=>f.x===437&&f.y===595&&f.id===1));
 P.sleep(deep);assert.equal(NN.shoals(deep).length,0)
});
test('两个容易错过的傍晚，夜里雇阿涛，次日自动派遣；灯光疑点限当晚和次日白天',()=>{
 const g=start(3);g.lampsAt=g.day;
 assert.ok(P.build(g,'crew'));P.crewSchedule(g,true);assert.equal(NN.offer(g,'2B'),false);
 assert.equal(NN.offer(g,'2C'),true);P.sleep(g);
 assert.equal(NN.offer(g,'2B'),false);assert.equal(NN.offer(g,'2C'),true);
 P.evening(g);assert.equal(g.crewCount,6);assert.equal(NN.offer(g,'2B'),true);assert.equal(NN.offer(g,'2C'),false);
 P.sleep(g);P.evening(g);assert.equal(NN.offer(g,'2B'),false)
});
test('激将钱万顺只留下网扣印象，套话和老罗提到的暗船不增加物证',()=>{
 for(const pick of [0,1]){
  const {g}=sample('2C');NN.award(g,'2C',pick);assert.equal(NN.hints(g).length,1);
  g.soup='light';g.neighbors.soup=g.day;P.sleep(g);P.evening(g);
  NN.award(g,'3B',0);assert.equal(NN.hints(g).length,2);
  assert.ok(!g.buckle&&!g.letter&&!g.rescued&&!g.traced);assert.ok(!NN.hints(g).join(' ').includes('锈潮号'));
  P.sleep(g);assert.equal(NN.offer(g,'3B'),false)
 }
});
test('只听一段海底小剧场也留下返航副本，不会抢走出招或主目标',()=>{
 const base=start(5);base.elite=true;
 const g=P.readProgress(base),s=window.createDive({zone:'D',coast:E.survey(g,'D'),xp:g.xp,chest:true,hasLamp:true,elite:true}).state;
 s.cargo=[];const order=N.priority(g,s),stamp=L.stamp(g,s);
 assert.equal(order.key,'giant');assert.deepEqual(N.visits(g,s).map(o=>o.side),['4A','4B','4C']);
 assert.ok(!N.people(g,s).some(o=>o.side));assert.ok(!L.gains(base,g,s));
 assert.ok(NN.award(g,'4C',0,'sea'));assert.equal(N.priority(g,s).key,order.key);
 assert.ok(L.gains(base,g,s));assert.notEqual(L.stamp(g,s),stamp);
 const {next}=L.prepare(g,s,false,window.TideStory);
 assert.deepEqual(L.describe(base,next).items,['访友 · 刺豚']);
 const map=new Map(),disk={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const db=Archives.create({key:'n',backend:()=>disk,parse:P.readProgress});
 assert.ok(db.auto(base));assert.ok(db.reserve(base,next,'D'));
 assert.ok(db.pending(base));assert.ok(!db.pending(next));
 const fake=P.readProgress(next);fake.neighbors.choices['3C']={day:g.day,pick:1};
 assert.ok(!db.reserve(base,fake,'D'));assert.ok(db.pending(base));
 assert.equal(NN.offer(next,'4C','sea'),false);assert.equal(NN.offer(base,'4C','sea'),true);
 const newDive=start(5);assert.equal(NN.offer(newDive,'4C','sea'),false)
});
test('老存档缺少手记时兼容，未知场次、选择、伪造收获或日期一律拒绝',()=>{
 const old=start(4);delete old.neighbors;assert.deepEqual(P.readProgress(old).neighbors,NN.fresh());
 const g=night();NN.award(g,'1A',1);
 for(const changes of [{herb:2},{hire:2},{first:8},{choices:{'9A':{day:1,pick:1}}},{choices:{'1A':{day:0,pick:1}}},{choices:{'1A':{day:1,pick:3}}},{choices:{'3A':{day:1,pick:1}}},{choices:{'4C':{day:1,pick:1}}},{choices:{'5A':{day:1,pick:1}}}]){
  assert.throws(()=>P.readProgress({...g,neighbors:{...g.neighbors,...changes}}))
 }
 assert.throws(()=>P.readProgress({...g,neighbors:[]}))
});
test('长桌宴三场均可不参与，全部 27 种互动组合都能选三个归宿，故事照常继续',()=>{
 let variations=0;
 for(const a of [-1,0,1])for(const b of [-1,0,1])for(const c of [-1,0,1])for(const route of ['A','B','C']){
  const g=start(8);assert.equal(NN.offer(g,'5C','table'),false);
  [a,b,c].forEach((pick,i)=>{if(pick!==-1)assert.ok(NN.award(g,['5A','5B','5C'][i],pick,i===2?'invite':'table'))});
  g.feast=true;assert.ok(P.finish(g,route));const after=P.readProgress(g);
  assert.equal(P.chapter(after),6);assert.equal(after.route,route);assert.ok(P.objective(after)[1].includes(P.routes[route]));
  assert.deepEqual(NN.available(after),[]);assert.deepEqual(NN.available(after,'table'),[]);variations++
 }
 assert.equal(variations,81)
});
test('闲聊按传话、汤口味、先修哪层、是否送饭与归宿选句，未到时不说破',()=>{
 const g=start(0);
 for(const i of [2,3,4,5,7,8,9,10])assert.deepEqual(NN.sayings(g,i),[]);
 const day=start(3);
 for(const [family,row] of [['直说',1],['圆场',2],['挪碗',3]]){
  day.family=family;assert.deepEqual(NN.sayings(day,2),[row])
 }
 day.gift='skipped';assert.ok(!NN.sayings(day,2).includes(4));
 day.soup='spicy';assert.ok(!NN.sayings(day,4).includes(1));day.soupVisit=true;assert.ok(NN.sayings(day,4).includes(1));
 day.soup='light';assert.ok(NN.sayings(day,4).includes(2)&&!NN.sayings(day,4).includes(1));
 assert.ok(!NN.sayings(day,6).includes(1));day.home=true;assert.ok(NN.sayings(day,6).includes(1));
 day.firstBuild='home';assert.ok(NN.sayings(day,6).includes(2));
 const end=start(10);
 for(const [route,row] of [['A',9],['B',10],['C',11]]){
  end.route=route;assert.equal(NN.sayings(end,0)[0],row);
  assert.equal(NN.sayings(end,8).includes(4),route==='C');assert.equal(NN.sayings(end,9).includes(3),route==='B');
  assert.equal(NN.voice(end,7,3)[0],'街坊')
 }
});
test('天气、朋友和往事只读。77 种闲聊条件各至少有一种可达状态',()=>{
 const found=NN.chatter.map(()=>new Set()),add=g=>{
  const before=JSON.stringify(g);NN.weather(g);
  for(let i=0;i<found.length;i++)for(const j of NN.sayings(g,i)){
   assert.ok(NN.voice(g,i,j)?.[1]);found[i].add(j)
  }
  assert.equal(JSON.stringify(g),before)
 };
 for(const n of [0,1,3,4,5,6,7,8,10,13,15]){
  const g=start(n);g.lampsAt=g.served?g.day:0;
  for(const period of ['day','dusk','night']){
   g.period=period;add(g);
   for(const weatherDay of [g.day+1,11,14,16]){
    g.day=weatherDay;add(g)
   }
  }
 }
 const g=start(3);
 for(const family of ['直说','圆场','挪碗']){
  g.family=family;g.ginger=true;g.soup=family==='圆场'?'light':'spicy';g.soupVisit=true;add(g)
 }
 g.gift='sent';g.reunion=true;g.home=true;g.crew=true;g.crewLast=g.day;add(g);
 g.firstBuild='home';add(g);
 const pre=start(1);pre.home=true;pre.firstBuild='home';add(pre);pre.period='night';add(pre);
 const done=start(15);done.crew=true;done.crewAway=true;done.period='day';done.soup='light';done.soupVisit=true;
 done.room.owned=['cat'];add(done);
 for(const route of ['A','B','C']){done.route=route;add(done)}
 done.room.petDay=done.day;done.period='night';for(const n of [1,2,3]){done.room.petCount=n;add(done)}
 const deep=start(5);deep.clean=4;deep.day=8;deep.period='night';add(deep);deep.gift='skipped';add(deep);
 const late=night();late.period='night';add(late);
 const missing=NN.chatter.flatMap((entry,i)=>entry.lines.map((_,j)=>found[i].has(j)?'':i+'-'+j).filter(Boolean));
 assert.deepEqual(missing,[])
});

test('临行前只列此刻仍能亲见、下个时辰会错过的片段。白天木梯旁的老食客仍可聊',()=>{
 const g=night(),old=structuredClone(g);
 for(const what of ['dive','rest'])assert.deepEqual(NN.farewell(g,what),['1A','1B']);
 assert.deepEqual(NN.farewell(g,'home'),['1B']);
 assert.deepEqual(NN.farewell(g,'shop'),[]);
 assert.deepEqual(NN.farewell(g,'invalid'),[]);
 assert.deepEqual(g,old);
 NN.award(g,'1A',1);
 assert.deepEqual(NN.farewell(g,'rest'),['1B']);
 NN.award(g,'1B',0);
 assert.deepEqual(NN.farewell(g,'rest'),[]);
 P.sleep(g);
 assert.deepEqual(NN.farewell(g,'dive'),[]);
 assert.deepEqual(NN.farewell(g,'rest'),['1C']);
 assert(NN.offer(g,'1C','pier'))
});
test('修好第二层楼前只提示老陈。钱万顺可聊到次日白天，选睡觉不会误报当晚失效',()=>{
 const {g}=sample('2A');
 assert(g.shop&&!g.home);
 assert(NN.farewell(g,'home').includes('2A'));
 assert(!NN.farewell(g,'rest').includes('2A'));
 const m=sample('2C').g;
 if(!m.said.includes('2.3'))m.said.push('2.3');
 assert(NN.offer(m,'2C'));
 assert(!NN.farewell(m,'rest').includes('2C'));
 assert(NN.farewell(m,'dive').includes('2C'));
 P.sleep(m);assert(NN.offer(m,'2C'));
 assert(NN.farewell(m,'rest').includes('2C'));
 assert(NN.farewell(m,'dive').includes('2C'));
 P.evening(m);assert(!NN.farewell(m,'dive').includes('2C'))
});
test('阿涛、阿海、老罗的当日机会可提示，重复晚市和通关后无额外提醒',()=>{
 for(const id of ['2B','3A','3B']){
  const {g}=sample(id);
  assert(NN.offer(g,id));
  for(const step of ['dive','rest'])assert(NN.farewell(g,step).includes(id));
  NN.award(g,id,0);
  for(const step of ['dive','rest'])assert(!NN.farewell(g,step).includes(id))
 }
 const {g}=sample('3C');
 assert(NN.offer(g,'3C'));
 for(const step of ['dive','rest'])assert(!NN.farewell(g,step).includes('3C'));
 for(const k of [7,8,9,10,14])for(const step of ['dive','rest','shop','home'])assert.deepEqual(NN.farewell(start(k),step),[])
});
const Recall=require('../passage'),Acts=require('../acts');
const reload=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
function markSpot(g,id,part='lines',page=0){
 const p=g.passage=Recall.at('shoreShort');
 p.spot={zone:['1C','2B','2C','3A'].includes(id)?'dock':'market',x:317.5,floor:id==='1B'?'down':''};
 p.side=Recall.sideCut(g,p,id,part,page,P.fish);
 return p
}
test('岸上九场短剧，逐页刷新、停在选择和结算回应，均能回到原处',()=>{
 let count=0;
 for(const id of NN.ids.slice(0,9))for(const answer of [0,1]){
  let {g}=sample(id);
  const before=reload(g),p=NN.plays[id];
  for(const part of ['lines','choose','reply']){
   if(part==='reply')assert(NN.award(g,id,answer));
   const rows=part==='lines'?p.lines:part==='reply'?p.picks[answer].reply:null;
   const pages=rows?Acts.pages(rows.map(([who,line])=>[who,NN.format(g,id,line,P.fish)])).length:1;
   for(let page=0;page<pages;page++){
    const checkpoint=markSpot(g,id,part,page);
    assert.deepEqual(checkpoint.side,{id,part,page});
    g=reload(g);assert.deepEqual(g.passage,checkpoint,id);
    assert.equal(NN.picked(g,id),part==='reply'?answer:undefined);
    assert.equal(g.coins,before.coins+(part==='reply'&&id==='3C'&&!answer?12:0));count++
   }
   assert(!Recall.sideCut(g,g.passage,id,part,pages,P.fish))
  }
  assert(!NN.award(g,id,1-answer));g.passage=null;
  assert.equal(reload(g).passage,null);assert.deepEqual(g.stock,before.stock);assert.equal(g.day,before.day)
 }
 assert(count>100)
});
test('打包收款和回复在同一份存档，连续读取或改答不追加一笔收入',()=>{
 let {g}=sample('3C'),before=reload(g);markSpot(g,'3C','choose');g=reload(g);
 assert.equal(g.coins,before.coins);assert(!g.neighbors.choices['3C']);
 assert.ok(NN.award(g,'3C',0));markSpot(g,'3C','reply');
 const ledger=JSON.stringify(g.ledger);
 for(let i=0;i<3;i++){
  g=reload(g);assert.equal(g.coins,before.coins+12);assert.equal(g.revenue,before.revenue+12);
  assert(!NN.award(g,'3C',i%2));assert.equal(JSON.stringify(g.ledger),ledger);
  assert.equal(Recall.shortName(g.passage),'海味相亲');assert.match(Archives.describe(g),/海味相亲/);
  assert.deepEqual(P.objective(g),P.objective(before))
 }
 delete g.passage;assert.equal(Recall.shortName(reload(g).passage),'')
});
test('岸上的小剧场不接受串场、楼层错误、时间错位和未回答时的回复',()=>{
 const {g}=sample('1B'),p=markSpot(g,'1B');
 const fail=passage=>assert.throws(()=>reload({...g,passage}),/场景书签/);
 for(const patch of [{page:1},{n:1},{step:'guests'},{step:'talk'},{side:{id:'3B',part:'lines',page:0}},
   {side:{id:'1B',part:'reply',page:0}},{side:{id:'4C',part:'lines',page:0}},{side:{id:'5A',part:'choose',page:0}},
   {side:null},{spot:null},{step:'interlude'}])fail({...p,...patch});
 for(const patch of [{zone:'home'},{zone:'sea'},{x:611},{x:null},{x:NaN},{x:24},{floor:'up'},{floor:0}]){
  fail({...p,spot:{...p.spot,...patch}})
 }
 assert.throws(()=>reload({...g,period:'day'}),/场景书签/);
 const other=sample('1B').g;other.passage={...Recall.at('lesson'),spot:p.spot};assert.throws(()=>reload(other));
 const bad=sample('3C').g;markSpot(bad,'3C');NN.award(bad,'3C',0);assert.throws(()=>reload(bad),/场景书签/);
 const reply=markSpot(bad,'3C','reply');assert.ok(reply.side);bad.day++;assert.throws(()=>reload(bad),/场景书签/)
});
test('临场按真实餐桌拆页，取消恢复到原来没有书签的进度',()=>{
 for(const id of ['1B','1C','2A','2C','3B']){
  const {g}=sample(id),before=reload(g);
  const p=markSpot(g,id,'choose');
  const after=reload(g);assert.equal(p.side.id,id);assert.match(Archives.describe(after),new RegExp(NN.notes[id][3]));
  after.passage=null;assert.deepEqual(after,before)
 }
});
