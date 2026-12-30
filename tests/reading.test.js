'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),A=require('../acts'),H=require('./revivalFixture'),M=require('../meetings');
const Cut=require('../passage'),N=require('../neighbors'),O=require('../singleOrder'),S=require('../stovetop');
const C=require('../coast'),L=require('../landing'),Archives=require('../archives');
global.window={};require('../story');require('../drama');require('../dive');
const short=window.TideStory,full=A.expanded(short,window.TideDrama);
const read=H.roundTrip;
function lunch(family='圆场'){
 const g=H.get('#play=S03');g.family=family;g.neighbors.relay=g.day;g.ginger=true;P.sleep(g);
 return read(g)
}
const select=(g,choice=-1)=>({...Cut.at('lunchPick'),lunch:{choice,day:g.day},spot:{x:g.x,zone:'market',floor:''}});
test('正常主线的分句和画面按本段版本续接，两种模式逐句切换不串台',()=>{
 let checked=0;
 for(const brief of [true,false]){
  const table=brief?short:full;
  for(const [id] of A.chapters.flatMap(c=>c[1])){
   const g=P.newGame();
   if(!A.queue(g,table,[id],brief))continue;
   const lines=A.pages(A.lineGroup(table,id));
   for(const [i,line] of lines.entries()){
    g.pendingLine=i;const h=read(g);
    const same=A.readingBrief(h,!brief),used=same?short:full;
    a.equal(same,brief);a.ok(A.queue(h,used,[id],same,true));
    a.deepEqual(A.pages(A.lineGroup(used,id))[h.pendingLine],line);
    a.equal(h.pendingLine,i);A.clearQueue(h);
    a.equal(A.readingBrief(h,!brief),!brief);a.ok(!Object.hasOwn(h,'pendingBrief'));checked++
   }
  }
 }
 a.ok(checked>100)
});
test('分段阅读换段清零，旧存档缺少版本时沿用设置，非法标记不作脚本读入',()=>{
 const g=lunch();g.pending=['3.2-圆场'];g.pendingLine=2;
 for(const brief of [false,true])a.equal(A.readingBrief(read(g),brief),brief);
 a.ok(A.queue(g,full,g.pending,false,true));a.equal(g.pendingLine,2);
 a.ok(A.queue(g,short,['3.3'],true,true));a.equal(g.pendingLine,0);
 for(const flag of [0,'true',null,['3.2'],{}])a.throws(()=>read({...g,pendingBrief:flag}));
 a.ok(!A.queue(g,short,['未知段落','5.3','终1'],false,true));
 a.deepEqual(g.pending,[]);a.ok(!Object.hasOwn(g,'pendingBrief'))
});
test('邮差来信未读完，保存临时返航记录与验图的原版顺序',()=>{
 for(const brief of [false,true]){
  const base=H.get('#play=C06');base.rescued=true;base.letter=false;
  base.said=base.said.filter(k=>!['4.2','4.3-验图'].includes(k));const g=structuredClone(base);
  const s=window.createDive({zone:'D',coast:C.survey(g,'D'),xp:g.xp,capacity:P.capacity(g),chest:g.chest,
   hasLamp:g.lamp,elite:g.elite,rescued:g.rescued,clean:g.clean,waste:g.waste,ultimate:g.heart}).state;
  g.letter=true;s.openPage=2;s.openStory='4.2';s.cargo=[];
  const {next}=L.prepare(g,s,brief,brief?short:full,'4.2');
  const bag=new Map(),driver={getItem:k=>bag.get(k)??null,setItem:(k,v)=>bag.set(k,v),removeItem:k=>bag.delete(k)};
  const db=Archives.create({key:'story',backend:()=>driver,parse:P.readProgress});
  a.ok(db.auto(base));a.ok(db.reserve(base,next,'D'));
  const n=db.pending(base).next;a.equal(A.readingBrief(n,!brief),brief);
  a.equal(n.pendingLine,2);a.deepEqual(n.pending,brief?['4.2']:['4.2','4.3-验图']);
  a.deepEqual(n.stock,base.stock);a.equal(n.coins,base.coins)
 }
});
test('三种传话，饭盒手选和自动选择保存原样，保存过程不改预约、账本和进度',()=>{
 for(const family of ['直说','挪碗','圆场']){
  const g=lunch(family);
  for(const id of [-1,1,2]){
   const p=select(g,id),before=M.lunchBox(g,P,id);
   const v=read({...g,passage:p});a.deepEqual(v.passage,p);
   a.deepEqual(M.lunchBox(v,P,v.passage.lunch.choice),before);
   a.match(Archives.describe(v),/船工饭盒/);
   a.deepEqual(read({...v,passage:null}),g)
  }
 }
});
test('从饭盒打开买姜小剧场，续读、选择、回应后保留挑鱼，已选不能再发奖',()=>{
 let g=lunch();const p=select(g,2),base=structuredClone(g.stock);
 const mark={...Cut.at('shoreShort'),lunch:p.lunch,spot:p.spot};
 for(const part of ['lines','choose','reply']){
  if(part==='reply')a.ok(N.award(g,'3A',1,'port'));
  mark.side=Cut.sideCut(g,mark,'3A',part,part==='lines'?1:0,P.fish);
  g=read({...g,passage:mark});a.deepEqual(g.passage,mark);
  a.deepEqual(g.stock,base);a.equal(g.passage.lunch.choice,2)
 }
 a.ok(!N.award(g,'3A',1,'port'));
 const h=read({...g,passage:p});a.equal(h.neighbors.choices['3A'].pick,1);
 a.equal(h.gift,'');a.equal(M.lunchBox(h,P,h.passage.lunch.choice).used,2)
});
test('单灶饭盒取消后可恢复手选或自动，正常客单不可携带挑鱼记录',()=>{
 const g=lunch();
 for(const id of [-1,1,2]){
  const p=select(g,id),box=M.lunchBox(g,P,id);
  const mark={...Cut.at('singleStove'),spot:p.spot,order:O.make(g,P,4,box.used,{gift:true}),lunch:p.lunch,practice:S.practice(0,1)};
  const v=read({...g,passage:mark});
  a.equal(v.passage.lunch.choice,id);a.equal(v.passage.order.fish,box.used);
  a.deepEqual(read({...v,passage:p}).stock,g.stock);
  for(const other of [O.make(g,P,0,box.used),O.make(g,P,4,box.used===1?2:1,{gift:true})]){
   a.throws(()=>read({...g,passage:{...mark,order:other}}))
  }
 }
});
test('饭盒拒绝跨日、未备鱼、错误楼层和已离港选择，缺鱼仍可按自动选择恢复',()=>{
 const g=lunch(),p=select(g,2);
 for(const h of [{gift:'sent'},{gift:'skipped'},{family:'skip'},{family:''},{pendingLine:1},{pending:['3.3']},{passage:{...p,brief:true}},
    ...[-2,0,3,4,'2',.4,null].map(i=>({passage:select(g,i)})),...[
     {lunch:{choice:2,day:g.day-1}},{lunch:{...p.lunch,extra:1}},{lunch:null},{spot:null},{spot:{...p.spot,floor:'up'}},{page:1}
    ].map(part=>({passage:{...p,...part}}))])a.throws(()=>read({...g,passage:p,...h}));
 const empty=H.get('#play=S03');empty.family='挪碗';empty.ginger=true;empty.neighbors.relay=empty.day;
 P.sleep(empty);
 // 按正式出售逻辑腾空两种原料。
 for(let i=0;i<4;i++)while(empty.stock[i]){
  const n=empty.stock[i];P.sell(empty,i);a.ok(empty.stock[i]<n)
 }
 const x=read({...empty,passage:select(empty)});a.equal(M.lunchBox(x,P).enough,false)
});
test('标题、档案与手册都指向同一场面，答复前不提前显示归宿',()=>{
 const Path=require('../guidePath'),g=lunch(),point=select(g,2);
 const meal=read({...g,passage:point});
 const pos=Cut.position(meal,P);
 a.equal(pos,'船工饭盒 · 月光鱿');
 a.ok(Archives.describe(meal).includes(pos));
 const ctx={g:meal,mode:'title',canContinue:true,query:'上次做到哪'};
 const r=Path.resolve({id:'pickup'},ctx);a.ok(r.note.includes(pos));a.equal(r.to,'continue');
 const answer={...g,passage:Cut.at('choice')};
 a.equal(Cut.position(answer,P),'散席 · 选归宿');
 for(const route of ['A','B','C']){
  const seen={...answer,passage:Cut.at('lastButton',{route})};
  a.equal(Cut.position(seen,P),P.routes[route]+' · 最后一按');
  a.ok(!Cut.position(answer,P).includes(P.routes[route]))
 }
});
test('章节书签只取已知目录，连续段用总页码，不把原始标签写上标题',()=>{
 const g=lunch();A.queue(g,full,['3.2-圆场'],false);g.pendingLine=1;
 a.equal(Cut.position(g,P),'替他留面子 · 第 2 页');
 const Guide=require('../guidePath');
 const r=Guide.resolve({id:'pickup'},{g,mode:'title',canContinue:true,query:'上次做到哪'});
 a.match(r.detail,/完整短剧/);
 const v={...g,pending:['4.2','4.3-验图'],pendingLine:4};
 a.equal(Cut.position(v,P),'海龟邮差 · 第 5 页');
 for(const k of ['__proto__','坏标签','<img>'])a.equal(Cut.position({...v,pending:[k]},P),'');
 a.equal(Cut.position({...v,passage:Cut.at('answer')},P),'捎句话 · 选捎法')
});
