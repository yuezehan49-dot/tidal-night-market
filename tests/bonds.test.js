'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const H=require('./revivalFixture'),J=require('./bondFixture'),P=require('../model'),F=require('../bonds'),B=require('../fishBook');
const N=require('../neighbors'),Y=require('../revival'),U=require('../loft'),D=require('../recovery'),S=require('../channel'),C=require('../deepCatch');
const G=require('../guidebook'),DR=require('../uiDrawer'),L=require('../ledger');
global.window={};require('../dive');
const {get,roundTrip}=H;
test('五条街坊小戏共十五幕，每幕有对白、地点或动作，查找和抽屉都能直达',()=>{
 assert.equal(F.people.length,12);assert.equal(F.keys.length,5);let count=0;
 for(const k of F.keys){
  const sc=F.scripts[k],j=F.jobs[k];
  assert.ok(sc.title&&sc.unlock&&j.reward&&j.benefit);assert.equal(sc.acts.length,3);
  assert.equal(F.people[j.id].line,k);
  for(const a of sc.acts){
   assert.ok(a.name&&a.lines.length);for(const [role,text] of a.lines){assert.ok(role&&text);count++}
  }
 }
 assert.equal(count,39);
 for(const term of ['Shift+K','Ｓｈｉｆｔ＋Ｋ','人物图鉴','怀表','送礼','珊瑚扣'])assert.equal(G.find(term)[0].id,'friends');
 const g=get(),groups=DR.harborGroups(g);assert.equal(DR.shortcut(groups,{code:'KeyK',shiftKey:true}),'friends');
 assert.equal(DR.shortcut(groups,{code:'KeyK'}),'neighbors')
});
test('新档未知人物不能送礼，钱万顺与奶奶只随剧情更新，图鉴与语音查询只读',()=>{
 const g=P.newGame();
 assert.equal(F.count(g),1);
 for(let i=-1;i<=12;i++){assert.equal(F.greet(g,i),false);assert.equal(F.give(g,i,0),false)}
 assert.deepEqual(g.bonds,F.fresh());
 const h=get();const before=structuredClone(h);assert.equal(F.count(h),11);assert.equal(F.level(h,11),5);
 for(const i of [7,11]){assert.deepEqual(F.gifts(h,i),[]);assert.equal(F.greet(h,i),false)}
 for(const k of F.keys)F.goal(h,k);
 for(const i of F.people.keys()){F.level(h,i);F.gifts(h,i);N.sayings(h,i)}
 F.medals(h);F.available(h);F.tipChance(h);assert.deepEqual(h,before)
});
test('同一人每天各问候和赠礼一次，问候两次或礼物一份升好感二级',()=>{
 const g=get('#play=T03'),old=g.coins;
 assert.equal(F.goal(g,'king').type,'visit');assert.equal(F.goal(g,'turtle').type,'visit');
 assert.ok(F.greet(g,8));assert.equal(F.level(g,8),1);assert.ok(!F.greet(g,8));
 assert.ok(F.give(g,9,0));assert.ok(!F.give(g,9,0));assert.equal(g.coins,old-16);
 assert.equal(L.open(g).money.neighborGift,16);assert.equal(F.goal(g,'turtle').type,'play');
 P.sleep(g);assert.ok(F.greet(g,8));assert.equal(F.goal(g,'king').type,'play');assert.equal(F.level(g,8),2);
 assert.ok(F.give(g,9,0));assert.equal(F.level(g,9),3);
 assert.deepEqual(roundTrip(g).bonds,g.bonds)
});
test('高净海与邮路数可替代送礼，守灯人看雾夜，选完归宿不重置',()=>{
 const g=get();assert.equal(F.post(g),3);assert.ok(g.clean>=10);
 assert.equal(F.goal(g,'king').type,'play');assert.equal(F.goal(g,'turtle').type,'play');assert.equal(F.goal(g,'keeper').type,'visit');
 assert.ok(F.greet(g,4));assert.match(F.goal(g,'keeper').detail,/15/);
 P.sleep(g);P.evening(g,'night');assert.equal(F.goal(g,'keeper').type,'play');
 P.sleep(g);assert.match(F.goal(g,'keeper').detail,/19/);
 for(let i=0;i<3;i++){P.evening(g,'night');assert.equal(F.goal(g,'keeper').type,'time');P.sleep(g)}
 assert.equal(F.goal(g,'keeper').type,'time');P.evening(g,'night');assert.equal(N.weather(g),'海雾');
 assert.equal(F.goal(g,'keeper').type,'play');assert.equal(g.route,'C');assert.equal(F.done(g),0)
});
test('后院指定香料和鲜箱赠礼严格按实物，过期、螃蟹、头足类、同内容副本都不可偷换',()=>{
 const g=H.full(true),old=g.coins,stock=g.revival.stock[0];
 const list=F.presents(g,2);assert.ok(list.length>4);assert.ok(!list.some(x=>[2,11,18,22,25,29].includes(x.id)));
 assert.ok(g.fishBook.box.some(x=>x.id===2));assert.equal(F.presents(g,4).length,0);
 assert.equal(F.give(g,2,1,{...list[1]}),false);assert.equal(F.give(g,2,1,g.fishBook.box.find(x=>x.id===2)),false);
 const target=list[1];assert.ok(F.give(g,2,1,target));assert.ok(!g.fishBook.box.includes(target));assert.ok(g.fishBook.box.includes(list[0]));
 assert.equal(L.open(g).deepGift,1);assert.equal(F.give(g,2,1,list[0]),false);
 assert.ok(F.give(g,0,1));assert.equal(g.revival.stock[0],stock-1);assert.equal(g.revival.given[0],1);assert.equal(g.coins,old);
 const h=roundTrip(g);for(let i=0;i<10;i++)P.sleep(h);
 assert.equal(F.presents(h,2).length,0);assert.equal(F.gifts(h,2)[1].enabled,false);
 assert.equal(roundTrip(h).bonds.people[0].gifts,1)
});
test('三条打捞路线都能依次到标，允许暂停与连点，只能结算一次',()=>{
 for(const k of ['king','turtle','keeper']){
  const g=get();if(k==='keeper'){F.greet(g,4);for(let j=0;j<5;j++)P.sleep(g);P.evening(g,'night')}
  assert.equal(D.begin(g,k),null);J.play(g,k,0);let calls=0;
  const run=D.begin(g,k,{change:event=>{if(event==='found')calls++}}),s=run.s;
  assert.ok(!run.point(NaN,-Infinity));assert.ok(!run.raise(1));assert.ok(run.point(run.anchor().x,run.anchor().y));
  for(let i=0;i<500&&!s.near;i++)run.step(1/60);
  assert.ok(s.near);assert.equal(s.stage,2);assert.ok(run.press(true));run.step(.04);run.press(false);
  const progress=s.hold;assert.ok(progress>0);const air=s.air;
  assert.ok(run.pause());assert.equal(run.raise(55),false);assert.equal(run.guide(),false);run.step(10);
  assert.equal(s.hold,progress);assert.equal(s.air,air);assert.ok(run.pause(false));
  for(let i=0;i<6;i++)run.raise(.25);
  assert.equal(calls,1);assert.equal(s.done,'已打捞');assert.ok(!run.raise(1));assert.equal(D.begin(g,k),null);
  assert.equal(F.goal(g,k).type,k==='keeper'?'repair':k==='king'?'time':'play');
  assert.equal(roundTrip(g).bonds[k].found,g.day)
 }
});
test('玩家能手动游动和重新追踪，空手返航、氧气耗尽和过期任务都不扣费不发信物',()=>{
 const g=get();J.play(g,'king',0);const saved=structuredClone(g);
 let r=D.begin(g,'king');assert.ok(r.guide());r.step(.05,{x:1,y:.3});assert.equal(r.s.auto,false);assert.ok(r.s.p.x>56);
 assert.ok(r.close());assert.ok(!r.guide());assert.equal(r.s.done,'返航');
 r=D.begin(g,'king');for(let i=0;i<1600;i++)r.step(.08);
 assert.equal(r.s.done,'氧气用完');assert.deepEqual(g,saved);
 r=D.begin(g,'king',{relaxed:true});assert.ok(r.s.air>90);r.guide();for(let i=0;i<200;i++)r.step(.05);
 P.sleep(g);assert.equal(r.raise(1),false);assert.equal(r.s.done,'任务已更新');
 assert.equal(F.goal(g,'king').type,'search')
});
test('海王挂坠提高 SR 与 SSR 基础遇见率，邮票加快邮路与上浮，清湾与下潜不变',()=>{
 const g=get();const low=[0,5,7,31].map(i=>C.chance(g,i));
 for(const k of ['king','turtle']){
  J.play(g,k,0);J.find(g,k);P.evening(g,'night');J.play(g,k,1);J.play(g,k,2)
 }
 const base={...g,bonds:F.fresh()};assert.equal(low[0],C.chance(g,0));
 for(const id of [0,5,7,31])assert.ok(Math.abs(C.chance(g,id)-C.chance(base,id)-(id>=7?.15:0))<1e-8);
 const sail=(route,stamp,practice)=>{const run=S.create({route,stamp,practice});run.update(.1);return run.state.distance};
 for(const i of [null,4]){
  assert.equal(sail('C',true,i),sail('C',false,i));assert.ok(Math.abs(sail('B',true,i)/sail('B',false,i)-1.08)<1e-6)
 }
 const swim=(stamp,up)=>{
  const d=window.createDive({stamp});d.update(1.7,{dy:1});if(up)d.update(.8,{dy:-1});return d.state.worldY
 };
 assert.equal(swim(true,false),swim(false,false));assert.ok(swim(true,true)<swim(false,true))
});
test('阿葱只数不同的抚摸日，夜间找脚印，钱万顺必须终战次日且合同只给一份感谢礼',()=>{
 const g=get();assert.equal(F.goal(g,'cat').type,'home');assert.ok(U.buy(g,'cat'));
 g.bonds.defeat=g.day;assert.equal(F.goal(g,'case').type,'time');
 for(let i=0;i<3;i++){
  if(i)P.sleep(g);assert.ok(U.pet(g));assert.equal(U.pet(g),'');
  assert.equal(F.goal(g,'cat').type,i<2?'home':'time')
 }
 P.evening(g,'night');J.play(g,'cat',0);assert.equal(F.found(g,'cat','contract'),false);
 assert.ok(F.found(g,'cat','trail'));assert.ok(!F.found(g,'cat','trail'));J.play(g,'cat',1);J.play(g,'cat',2);
 assert.equal(F.tipChance(g),.25);const coins=g.coins;
 J.play(g,'case',0);assert.equal(F.advance(g,'case',1),false);assert.equal(F.found(g,'case','trail'),false);
 assert.ok(F.found(g,'case','contract'));J.play(g,'case',1);J.play(g,'case',2);
 assert.equal(g.coins,coins+180);assert.equal(L.open(g).money.gratitude,180);assert.equal(Y.score(g).praise,2);
 assert.equal(F.level(g,7),5);assert.equal(F.level(g,10),5)
});
test('老罗的铜表须先打捞再修复，最终开放安神汤与深海加亮',()=>{
 const g=get();F.greet(g,4);P.sleep(g);P.evening(g,'night');assert.ok(Y.join(g));
 assert.equal(F.fix(g),false);assert.notEqual(Y.access(g,5),'');J.play(g,'keeper',0);
 assert.equal(F.fix(g),false);J.find(g,'keeper');assert.equal(F.advance(g,'keeper',1),false);
 assert.equal(F.fix(g),true);assert.equal(F.fix(g),false);J.play(g,'keeper',1);
 const before=C.begin(g,2);assert.ok(!before.s.mirror);before.stop();J.play(g,'keeper',2);
 assert.equal(C.begin(g,2).s.mirror,true);assert.equal(Y.access(g,5),'');
 const bill=H.serve(g,5,3);assert.ok(bill.matched&&bill.earned>0);assert.equal(roundTrip(g).revival.made[5],1)
});
test('两条人物线打开复兴第四级，满级与五件信物跨日、过夜、旧档读写无损',()=>{
 const g=H.full(true);assert.ok(!Y.ready(g));J.play(g,'king',0);assert.ok(!Y.ready(g));J.play(g,'turtle',0);
 assert.ok(Y.promote(g,3));assert.ok(Y.premium(g));assert.ok(Y.promote(g,4));assert.equal(roundTrip(g).revival.level,5);
 const all=J.full();assert.equal(F.done(all),5);assert.ok(F.medals(all).every(m=>m.open));assert.equal(Y.score(all).praise,4);
 assert.deepEqual(F.available(all),[]);for(let i=0;i<8;i++)P.sleep(all);
 assert.deepEqual(roundTrip(all).bonds,all.bonds);assert.equal(roundTrip(all).revival.level,5)
});
test('十二人和猫铃的晚市加赏合并计一次，试算无副作用，不向赠菜发赏',()=>{
 const g=J.full();assert.equal(F.tipChance(g),.25);assert.equal(F.bonus(g),6);
 const before=structuredClone(g);
 const plan=P.dishQuote(g,0,3,true);assert.equal(plan.street,6);assert.equal(P.dishQuote(g,0,3,false).street,undefined);
 assert.equal(P.dishQuote(g,4,3,true,true).earned,0);assert.deepEqual(g,before);
 const bill=P.serve(g,0,0,3,'light','light');assert.equal(bill.earned,plan.earned);assert.equal(g.coins,before.coins+plan.earned);
 const r=L.open(g);assert.equal(r.money.meal,plan.earned-6);assert.equal(r.money.streetTip,6);roundTrip(g)
});
test('十二人节庆赠礼每个满月至多两零件，同夜续单、过夜重读都不重发',()=>{
 const g=J.full();P.sleep(g);P.sleep(g);assert.ok(Y.festival(g));P.evening(g,'night');
 const parts=g.revival.parts,first=H.serve(g,3,14);assert.equal(first.favor,2);
 assert.equal(H.serve(g,3,14).favor,0);assert.equal(g.revival.parts,parts+2);assert.equal(roundTrip(g).revival.favor,21);
 for(let i=0;i<7;i++)P.sleep(g);assert.ok(Y.festival(g));P.evening(g,'night');
 assert.equal(H.serve(g,3,14).favor,2);assert.equal(roundTrip(g).revival.parts,parts+4);
 for(const fn of [r=>{r.favor=27},r=>{r.parts+=4},r=>{r.parts--},r=>{r.favor=0}]){
  const q=structuredClone(g);fn(q.revival);assert.throws(()=>roundTrip(q),TypeError,fn.toString())
 }
});
test('无人物档案的既有存档补空白记录，拒绝损坏的支线、未来日期和虚构实物',()=>{
 const g=get();delete g.bonds;delete g.revival.given;delete g.revival.favor;
 const prev=roundTrip(g);assert.deepEqual(prev.bonds,F.fresh(13));assert.equal(prev.revival.favor,0);
 const all=J.full();
 for(const fn of [g=>g.bonds.people.pop(),g=>{g.bonds.people[9].seen=21},g=>{g.bonds.people[4].gifts=0},
  g=>{g.bonds.people[4].visits=0},g=>{g.bonds.keeper.fixed=false},g=>{g.bonds.case.found=0},
  g=>{g.bonds.cat.step=4},g=>{g.bonds.turtle.done=false},g=>{g.bonds.king.found=20},
  g=>{g.bonds.king.fixed=true},g=>{g.bonds.defeat=16},g=>{g.revival.stock[0]--;g.revival.given[0]++},
  g=>{g.ledger[0].deepGift=1},g=>{g.bonds.people[7].gifts=1;g.bonds.people[7].gave=2}]){
   const q=structuredClone(all);fn(q);assert.throws(()=>roundTrip(q),TypeError,fn.toString())
 }
});

test('支线卡显示玩家当前条件，按击败锈潮号的实际日期提示，不带创作说明',()=>{
 const g=get(),k='case';
 assert.equal(F.briefing(g,'other'),'');
 assert.equal(F.briefing(g,'cat'),F.goal(g,'cat').detail);
 assert.ok(U.buy(g,'cat'));assert.match(F.briefing(g,'cat'),/3 天.*入夜/);
 assert.match(F.briefing(g,'keeper'),/3 次.*2 级.*雾夜/);
 assert.match(F.briefing(g,'king'),/10 件.*2 级/);
 assert.match(F.briefing(g,'turtle'),/2 件邮路委托.*2 级/);
 g.bonds.defeat=g.day;
 const hint='第 '+(g.day+1)+' 天起，去夜市街口核对清运费。';
 assert.equal(F.briefing(g,k),hint);assert.equal(F.goal(g,k).type,'time');
 P.sleep(g);assert.equal(F.briefing(g,k),hint);assert.equal(F.goal(g,k).type,'play');
 assert.equal(F.briefing({...g,heart:false,traced:true},k),'锈潮号停摆的次日，去夜市街口核对清运费。');
 const before=JSON.stringify(g);
 for(const key of F.keys)assert.doesNotMatch(F.briefing(g,key),/串联|触发|计划】/);
 assert.equal(JSON.stringify(g),before);
 J.play(g,k,0);assert.equal(F.briefing(g,k),'上一幕 · '+F.scripts[k].acts[0].name);
 assert.ok(F.found(g,k,'contract'));J.play(g,k,1);assert.equal(F.briefing(g,k),'上一幕 · '+F.scripts[k].acts[1].name);
 J.play(g,k,2);const day=g.day;P.sleep(g);assert.equal(F.briefing(g,k),'第 '+day+' 天办妥 · 三幕都可以回看')
});
