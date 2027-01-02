'use strict';
const test=require('node:test'),a=require('node:assert/strict'),E=require('./entry'),P=require('../model'),A=require('../acts');
const Program=require('../program'),B=require('../saveBook'),R=require('../reel'),DB=require('../archives');
global.window={};require('../story');require('../drama');
const table=A.expanded(window.TideStory,window.TideDrama);
test('标题观演只读。三关航迹连续播放，跳转结尾不登记演练与通关',()=>{
 const g=E.at('#play=H10',P).record,before=structuredClone(g);
 const samples=Program.showBattle(),reel=R.make(samples);
 a.deepEqual(samples.map(p=>p.stage),[0,1,2]);a.ok(samples.every(x=>x.marks.length&&x.lesson.length));
 reel.playing=true;R.elapse(reel,30000);a.ok(R.finished(reel));
 for(const v of [null,P.newGame(),g]){
  const q=Program.showTable(v,table);a.ok(q.lines.length>10);a.equal(q.keys[0],'5.1');a.equal(q.keys.at(-1),'5.3');
  a.ok(Object.keys(q.seats).every(k=>q.lines.some(line=>line[2]===k)));
  q.scene.room.owned.length=0;q.scene.said.push('TEST')
 }
 a.deepEqual(g,before)
});
test('第一桌前仍能玩，章末保留钱万顺对白断点；整簿导入完整版后抵达第三章',()=>{
 const g=E.at('#play=C02',P).record;
 a.equal(Program.demoEnd(g),false);a.ok(P.build(g,'shop'));a.ok(P.serve(g,0,0,3,'light','light'));g.lampsAt=g.day;
 a.equal(Program.demoEnd(g),true);g.pending=['2.2','2.3'];a.ok(Program.demoAllowed(g));
 g.pending=[];g.passage={step:'square'};a.ok(Program.demoAllowed(g));
 g.passage=null;g.said.push('2.2','2.3');g.chapterShown=1;
 const prefs=Object.fromEntries(B.fields.map(k=>[k,true]));
 const map=new Map(),db=DB.create({key:'demo',parse:P.readProgress,backend:()=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)})});
 a.ok(db.auto(g));const payload=B.encode(B.collect(db,g,prefs,true));
 const full=B.decode(payload,db).book.pages.auto;
 a.equal(P.labels[P.chapter(full)],'第三章');a.equal(full.chapterShown,1);a.equal(full.coins,g.coins);
 a.deepEqual(full.stock,g.stock);a.equal(full.served,1);a.equal(full.family,'')
});
test('两章试玩隔离正式版后期记录和越章书签，普通版能正常读取',()=>{
 const later=E.at('#play=H10',P).record;a.ok(!Program.demoAllowed(later));
 const g={...E.at('#play=C02',P).record,served:1,pending:['3.1']};
 a.ok(!Program.demoAllowed(g));g.pending=[];g.passage={step:'battleReady'};a.ok(!Program.demoAllowed(g));
 const doc=global.document,program=global.TideProgram;
 try{
  global.document={documentElement:{dataset:{demo:'true'}}};global.TideProgram=Program;
  a.throws(()=>P.readProgress(later));a.doesNotThrow(()=>P.readProgress(P.newGame()))
 }finally{global.document=doc;global.TideProgram=program}
 a.doesNotThrow(()=>P.readProgress(later))
});
