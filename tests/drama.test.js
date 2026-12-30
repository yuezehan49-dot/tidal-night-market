'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../acts.js'),P=require('../model.js'),H=require('../loft.js');
const {createTideBattle:battle}=require('../boss.js');
global.window={};require('../dive.js');require('../story.js');require('../drama.js');require('./checkpoints.js');
const D=window.TideDrama,S=window.TideStory,W=A.expanded(S,D);
const stage=n=>TideReview.make(n,P);
const list=g=>A.album(g,W,P).flatMap(a=>a.rows.map(row=>row[0]));
test('两版剧情都严格区分三个归宿，开场和留店问价完全相同',()=>{
 for(const t of [S,W]){
  for(const key of ['1.2','A'])assert.equal(t[key].filter(l=>l[1]==='老板，就一条鱼，你收吗？').length,1);
  for(const key of ['5.1','5.2','5.3','B','B-落幕','C','C-落幕'])assert.doesNotMatch(JSON.stringify(t[key]),/老板，就一条鱼|再摆一副碗筷/);
  for(const key of ['A','B','C'])assert.ok(t[key].length&&t[key+'-落幕'].length)
 }
 assert.match(W['A-落幕'][0][1],/坐啊，趁热/);
 assert.match(W['B-落幕'][0][1],/回信/);
 assert.match(W['C-落幕'][0][1],/出发/);
 assert.doesNotMatch(JSON.stringify(W['4.2']),/月牙|两只碗/);
 assert.match(JSON.stringify(W['5.2']),/月牙/);
 assert.doesNotMatch(JSON.stringify(W['4.3']),/奶奶旧图/);
 assert.match(JSON.stringify(W['4.3-验图']),/旧图/)
});
test('所有扩写对白的人名、空值、换页、标点与演出对应',()=>{
 assert.ok(Object.keys(D).length>=54);
 const roles=new Set(['旁白','海王','海龟邮差',...Object.keys(A.roles)]);
 for(const [key,lines] of Object.entries(W)){
  for(const [i,[who,line]] of lines.entries()){
   assert.ok(roles.has(who),key+' '+who);
   assert.ok(line.length>0);
   assert.doesNotMatch(line,/[<>`]|\*\*/);
   const pages=A.pages([[who,line,key,i]]);
   assert.equal(pages.map(l=>l[1]).join(''),line);
   for(const [speaker,text,id,idx] of pages){
    assert.equal(speaker,who);assert.equal(id,key);assert.equal(i,idx);
    assert.ok(Array.from(text).length<=64);assert.ok(text.trim());
    assert.doesNotMatch(text,/^[？！，、：；。】）”]/)
   }
  }
 }
});
test('首次供货鱼种在对话、翻页、读档、旧事回看中保持一致，后续售鱼不改首笔',()=>{
 for(let i=0;i<4;i++){
  const g=P.newGame();g.stock[i]=1;P.sell(g,i);g.stock[0]=1;P.sell(g,0);
  const before=JSON.stringify(g),r=P.readProgress(g);
  assert.equal(r.firstFish,i);
  assert.ok(A.recollection(W,'1.2',r,P)[0][1].includes(P.fish[i]));
  assert.equal(JSON.stringify(g),before)
 }
 const old=stage(3);delete old.firstFish;delete old.lampsAt;delete old.pendingLine;
 const s=P.readProgress(old);assert.deepEqual([s.firstFish,s.lampsAt,s.pendingLine],[0,0,0]);
 for(const v of [{firstFish:4},{pendingLine:-1},{pendingLine:1025},{lampsAt:50}])assert.throws(()=>P.readProgress({...s,...v}))
});
test('续接对白只保留已知、未播、港口内的叙事，不可注入结局或重复结算',()=>{
 const g=stage(1);g.pending=['__proto__','constructor','2.2','2.3','2.2','1.2','5.3','终3','C','A-落幕','Z'];
 g.pendingLine=7;
 const saved=P.readProgress(g),before=JSON.stringify(saved);
 assert.deepEqual(A.resumeList(saved,W,saved.pending),['2.2','2.3']);
 assert.equal(saved.pendingLine,7);assert.equal(JSON.stringify(saved),before);
 assert.deepEqual(A.firstOrder({firstBuild:'home',home:true},false),['2.1-后开摊','2.2','2.3']);
 assert.deepEqual(A.firstOrder({firstBuild:'shop',home:false},false),['2.1-先开摊','2.2','2.3']);
 assert.deepEqual(A.firstOrder({firstBuild:'shop',home:true},false),['2.2','2.3'])
});
test('宴会邀请取决于真实的阿葱、口味、捎话、送餐及伙计，未雇人也可共宴',()=>{
 let count=0;
 for(const family of ['skip','直说','圆场','挪碗'])for(const soup of ['','light','spicy'])for(const crew of [true,false])for(const cat of [true,false])for(const gift of ['skipped','sent']){
  if(family==='skip'&&gift==='sent')continue;
  const g=Object.assign(stage(8),{home:true,family,soup,crew,gift,reunion:gift==='sent'});
  if(cat)H.buy(g,'cat');
  const talks=A.tableTalk(g,P,H),keys=talks.flatMap(o=>o.keys);
  assert.equal(talks.length,cat?4:3);
  assert.equal(keys.includes('52cat'),cat);assert.equal(keys.includes('52sent'),gift==='sent');
  assert.equal(keys.includes('52hired'),crew);
  assert.equal(keys.includes('52friends'),!crew);
  assert.equal(keys.includes('52pass'),family==='skip');
  assert.equal(keys.includes('52none'),!soup);assert.ok(keys.every(k=>W[k]));
  assert.equal(new Set(keys).size,keys.length);count++
 }
 assert.equal(count,84)
});
test('通关后招人、做汤和救刺豚不会覆写首次宴会及终战回忆',()=>{
 const g=stage(9);g.said.push('52friends','52none','52pass','终1');
 g.soup='spicy';g.crew=true;g.elite=true;
 const known=list(g);
 assert.ok(known.includes('52friends')&&known.includes('52none')&&!known.includes('52hired')&&!known.includes('52hot'));
 assert.equal(A.recollection(W,'终1',g,P).length,4);
 g.said.push('刺豚支援');assert.equal(A.recollection(W,'终1',g,P).length,5);
 assert.equal(list(P.newGame()).length,0);
 for(const [,items] of A.chapters)for(const [id]of items)assert.ok(W[id],id)
});
test('舒缓模式增加三格护甲、射程和三十秒氧气，不影响既有阶段与奖励',()=>{
 for(const tank of [false,true])for(const stage of [0,1,2]){
  const opts={tank,stage};
  const normal=battle(opts).state,relaxed=battle({...opts,relaxed:true}).state;
  assert.equal(relaxed.hp,normal.hp+3);assert.equal(relaxed.reach,normal.reach+23);assert.deepEqual(normal.spec,relaxed.spec)
 }
 for(const level of [0,1])for(const relaxed of [false,true]){
  let exit=0;
  const dive=window.createDive({level,relaxed,onExit:why=>{assert.equal(why,'oxygen');exit++}});
  dive.update(90+level*22+Number(relaxed)*30-1);assert.equal(exit,0);
  dive.update(1.01);assert.equal(exit,1)
 }
});
test('点亮鱼灯可回看，未挂灯和未收信时各自不提前展示',()=>{
 const g=stage(4);
 assert.ok(!list(g).includes('4.1-挂灯'));
 g.lamp=true;g.lit=g.day;
 assert.ok(list(g).includes('4.1-挂灯'));assert.ok(!list(g).includes('4.2'));
 const before=JSON.stringify(g),lines=A.recollection(W,'4.1-挂灯',g,P);
 assert.equal(lines.length,1);assert.match(lines[0][1],/鱼群/);
 assert.equal(JSON.stringify(g),before);assert.equal(g.letter,false)
});
test('从阿海走向老周前后，台词、身份和行号完整不重叠',()=>{
 for(const table of [W,S]){
  const {son,dad}=A.familyLines(table);
  assert.equal(son.at(-1)[0],table===S?'船工':'阿海');
  assert.equal(dad[0][0],'你');assert.equal(dad[1][0],table===S?'父亲':'老周');
  assert.match(dad.findLast(([n])=>A.roles[n]==='father')[1],/姜带上/);
  assert.deepEqual([...son,...dad],[...A.lineGroup(table,'3.1'),...A.lineGroup(table,'3.2')]);
 }
});
test('首单插入街心行走，精简版与旧版已读到灯下的存档不跳回前一场',()=>{
 for(const build of ['shop','home']){
  const g=stage(3);g.firstBuild=build;g.home=build==='home';g.said=g.said.filter(v=>v!=='2.3');
  const ids=A.firstOrder(g,false),lines=ids.flatMap(key=>A.lineGroup(W,key));
  const cut=A.lampBreak(g,ids,lines,false),pages=A.pages(lines.slice(0,cut));
  assert.ok(cut>0);assert.equal(lines[cut][2],'2.3');assert.equal(A.lampBreak(g,ids,lines,true),-1);
  for(let i=0;i<pages.length;i++)assert.equal(A.lampBreak({...g,pendingLine:i},ids,lines,false),cut);
  assert.equal(A.lampBreak({...g,pendingLine:pages.length},ids,lines,false),-1);
  assert.equal(A.lampBreak({...g,family:'圆场'},ids,lines,false),-1);
  assert.equal(A.lampBreak(stage(3),ids,lines,false),-1)
 }
});

test('分章、专项和两页实测共 36 个起点，旧事只收录匹配的饭盒、网扣、怪味汤及长桌宴选择',()=>{
 const r=require('./runs');
 const all=[...TideReview.list.map((_,i)=>stage(i)),...r.list.map((_,i)=>r.load(i,P)),...r.after.list.map((_,i)=>r.after.load(i,P))];
 assert.equal(all.length,36);
 for(const [i,source] of all.entries()){
  const g=P.readProgress(source),rows=list(g);
  assert.equal(new Set(g.said).size,g.said.length);
  const has=(key,yes)=>assert.equal(rows.includes(key),!!yes,'起点 '+(i+1)+' '+key);
  has('33pass',g.family==='skip');
  for(const key of ['挪碗','直说','圆场'])has('3.2-'+key,g.family===key);
  has('33send',g.gift==='sent');
  has('33skip',g.family!=='skip'&&g.gift==='skipped');
  has('3.3-送饭',g.reunion);
  has('3.3-未送',g.buckle&&g.gift!=='sent');
  has('3.4-香辣',g.soup==='spicy');has('3.4-清淡',g.soup==='light');
  has('34hot',g.soupVisit&&g.soup==='spicy');has('34light',g.soupVisit&&g.soup==='light');
  assert.deepEqual(rows.filter(k=>k.startsWith('52')).sort(),g.feast?P.feastDetails(g).sort():[],'长桌起点 '+(i+1));
  for(const k of rows)assert(A.recollection(W,k,g,P).length>0);
  assert.deepEqual(P.readProgress(source),g)
 }
});

test('船坞核对、喝汤、离港对峙按场地分段，两版逐字保留原稿行号',()=>{
 const I=require('../interludes');
 for(const table of [W,S]){
  const {dock,ship}=A.traceLines(table);
  assert.ok(dock.length&&ship.length);assert.ok(dock.every(([name])=>name==='你'));
  assert.match(JSON.stringify(ship),/钱万顺|清运老板/);
  assert.deepEqual([...dock,...ship],A.lineGroup(table,'4.4'));
  const g=stage(6);g.said=g.said.filter(id=>id!=='4.4');
  assert.equal(A.awaitShip(g),false);g.said.push('4.4-定位');
  assert.equal(A.awaitShip(g),true);assert.ok(I.reached(g,4));
  assert.deepEqual(A.recollection(table,'4.4',g,P),dock);
  assert.deepEqual(A.album(g,table,P)[3].rows.at(-1),['4.4','船坞 · 核对管线']);
  g.said.push('4.4');assert.equal(A.awaitShip(g),false);
  assert.deepEqual(A.recollection(table,'4.4',g,P),[...dock,...ship]);
  assert.equal(A.album(g,table,P)[3].rows.filter(([id])=>id==='4.4').length,1);
  assert.equal(A.awaitShip(stage(6)),false,'旧旅程已经看完全部对峙');
  assert.equal(A.awaitShip({...g,bossStage:1}),false)
 }
});
