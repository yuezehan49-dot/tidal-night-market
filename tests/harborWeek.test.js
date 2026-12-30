'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../model'),W=require('../harborWeek'),B=require('../fishBook'),N=require('../neighbors');
const S=require('../street'),Y=require('../revival'),V=require('../visitors'),M=require('../morningPlan'),D=require('../uiDrawer'),E=require('./entry');
const get=id=>E.at('#play='+id,P).record;
const card=(list,id)=>list.find(o=>o.id===id);
test('七日潮历与 90 局各自实睡六晚逐日相符，翻看不改变存档和天气',()=>{
 const all=E.list(P);assert.equal(all.length,90);
 for(const {code} of all){
  const g=get(code),copy=structuredClone(g),sheets=W.forecast(g);
  assert.equal(sheets.length,7);assert.deepEqual(g,copy);
  assert.deepEqual(W.forecast(g),sheets);
  for(const [offset,d] of sheets.entries()){
   const changes=offset?P.sleep(copy):[];
   const label=code+' '+d.day;
   assert.equal(d.day,g.day+offset,label);assert.equal(d.period,copy.period);
   assert.deepEqual(d.weather,B.periods.map(period=>N.weather({...copy,period})||'晴'));
   assert.equal(d.story?.id,S.offer(copy)?.id,label);
   assert.equal(d.candy,changes.find(s=>s.includes('喜糖'))||'');
   assert.equal(d.season,Y.season(copy));assert.equal(d.lights,Y.eventOn(copy));
   assert.equal(d.capacity,V.capacity(copy));assert.equal(d.free,V.vacancy(copy));
   assert.equal(d.stock,P.total(copy.stock));assert.equal(d.coins,copy.coins);
   assert.equal(d.crew,P.total(P.crewManifest(copy)||[]));
   const fields=Array.from({length:Y.beds(copy)},(_,i)=>Y.inspect(copy,i));
   assert.equal(d.garden.ready,fields.filter(o=>o.ready).length);
   assert.equal(d.garden.dry,fields.filter(o=>!o.empty&&!o.water).length);
   const live=copy.fishBook.box.filter(o=>B.price(copy,o).bonus>0);
   assert.equal(d.fresh,live.length);
   assert.equal(d.atRisk,live.filter(o=>B.price({...copy,day:copy.day+1,period:'day'},o).bonus===0).length);
   const rows=W.places(d);assert.equal(rows.length,4);assert.equal(new Set(rows.map(o=>o.id)).size,4);
   assert.ok(rows.every(o=>o.title&&o.detail&&o.label));
   assert.ok(d.fish.length);assert.equal(new Set(d.fish.map(o=>o.id)).size,d.fish.length);
   for(const f of B.list){
    const available=B.periods.flatMap((period,i)=>i>=B.periods.indexOf(copy.period)&&B.visible({...copy,period},f.id)?[i]:[]);
    assert.deepEqual(card(d.fish,f.id)?.slots||[],available,label+' '+f.code)
   }
  }
  assert.deepEqual(g,get(code))
 }
});

test('第十四天挂灯前后分清可接桌数，过夜不保留临时班，收成不重复入库',()=>{
 const g=get('H04');
 assert.equal(W.watch(g).lights,false);assert.equal(W.watch(g).capacity,0);
 assert.equal(card(M.preview(g).open,'celebrate').urgent,true);
 assert.ok(!card(M.preview(g).open,'visitors'));
 assert.ok(Y.festival(g));const [day,a,b,c]=W.forecast(g);
 assert.equal(day.capacity,12);assert.equal(day.seats.length,2);
 assert.ok(card(M.preview(g).open,'visitors').urgent);
 assert.equal(card(M.preview(g).open,'celebrate').urgent,false);
 assert.equal(a.capacity,0);assert.equal(a.lights,false);assert.equal(a.garden.ready,1);
 assert.equal(a.garden.newly,1);assert.equal(b.garden.newly,2);
 assert.equal(b.garden.ready,3);assert.equal(c.garden.ready,3);assert.equal(c.garden.newly,0);
 assert.ok(card(M.preview(g).early,'garden').title.includes('小葱'));
 assert.deepEqual(g.revival.stock,[0,0,0]);P.sleep(g);assert.ok(Y.harvest(g,0));
 assert.deepEqual(g.revival.stock,[3,0,0]);assert.equal(W.watch(g).garden.ready,0);
 const h=get('H11');assert.equal(W.watch(h).free,0);
 assert.ok(!card(M.preview(h).open,'visitors'));assert.equal(W.forecast(h)[1].free,6)
});
test('喜糖分红、周年宴、港口红点和临时招牌都和实际小事同进退',()=>{
 const g=get('D11'),n=D.notices(g),cash=g.coins;
 assert.ok(n.street);assert.equal(W.forecast(g)[2].story.id,11);
 assert.ok(S.complete(g,10,0,g.day,'fry'));const d=M.preview(g);
 assert.equal(D.notices(g).total,n.total-1);assert.equal(D.notices(g).street,0);
 assert.match(card(d.open,'street').detail,/52/);
 assert.equal(d.next.coins,cash+52);assert.equal(g.coins,cash);
 const days=W.forecast(g);assert.equal(days[0].candy,'');assert.ok(days[1].candy.includes('52'));
 assert.equal(days[2].candy,'');assert.equal(days[2].coins,cash+52);
 P.sleep(g);assert.equal(g.coins,cash+52);assert.equal(D.notices(g).street,1);
 const s=get('D07');assert.ok(S.complete(s,6,1,s.day));const [o,a]=W.forecast(s);
 assert.equal(o.capacity,12);assert.equal(a.capacity,6);
 assert.equal(o.lights,false);assert.equal(o.story.sign,true);
 assert.equal(card(M.preview(s).open,'street'),undefined);assert.ok(card(M.preview(s).open,'visitors').urgent)
});
test('小费和菜价加成仅限当天，鲜价过期不扣鱼，次日小事点亮',()=>{
 for(const [code,id,pick,term] of [['D03',2,0,'小费翻倍'],['D05',4,1,'菜价加三成']]){
  const g=get(code);
  assert.ok(S.complete(g,id,pick,g.day));
  const d=M.preview(g);assert.equal(card(d.open,'street').urgent,true);
  assert.ok(card(d.open,'street').title.includes(term));
  assert.equal(card(d.early,'street').urgent,false);
  assert.equal(S.offer(d.next).done,null);
  if(code==='D05'){
   const [first,next]=W.forecast(g);
   assert.equal(first.atRisk,21);assert.equal(next.fresh,0);assert.equal(next.box,21);
   assert.ok(card(d.open,'box').urgent);assert.equal(card(d.early,'box'),undefined)
  }
 }
});
test('未浇水的旧田不会因为未来有雨就预测可收，雨天新播种可受益',()=>{
 const g=get('A09');assert.ok(Y.join(g));
 while(Y.rain(g))P.sleep(g);
 assert.ok(Y.sow(g,0,0));const week=W.forecast(g);
 assert.ok(week.some(d=>d.weather[0]==='小雨'));
 assert.ok(week.every(d=>d.garden.dry===1&&!d.garden.ready));
 assert.ok(Y.water(g,0));assert.equal(W.forecast(g)[1].garden.ready,1);
 while(!Y.rain(g))P.sleep(g);
 assert.ok(Y.harvest(g,0));assert.ok(Y.sow(g,0,1));
 assert.equal(W.forecast(g)[2].garden.ready,1)
});
test('已到夜间只看当晚鱼种，满月和海王诞追踪按真实水层，次日无残留',()=>{
 const g=get('H01'),[d,m]=W.forecast(g);
 assert.ok(d.fish.every(f=>f.slots.join()==='2'));
 for(const k of [14,23,29]){assert.ok(card(d.fish,k));assert.ok(!card(m.fish,k))}
 assert.ok(!card(d.fish,1));assert.deepEqual(card(m.fish,1).slots,[0]);
 const h=get('C01');
 assert.ok(W.forecast(h).every(d=>d.fish.every(o=>B.open(h,B.list[o.id].layer))))
});

test('潮历未收录鱼只显示编号与问号，已入图鉴的鱼才显示真名',()=>{
 const unknown=card(W.fishing(get('H04')),29);
 assert.ok(unknown.missing);assert.equal(unknown.title,'F30　？？？');
 const g=get('H11'),sheets=W.forecast(g);
 let hidden=0,seen=0;
 for(const d of sheets)for(const f of d.fish){
  const item=B.list[f.id];
  if(!B.record(g,f.id).n){hidden++;assert.ok(!f.title.includes(item.name));assert.ok(f.missing)}
  else {seen++;assert.ok(f.title.includes(item.name));assert.ok(!f.missing)}
 }
 assert.ok(seen&&hidden)
});
