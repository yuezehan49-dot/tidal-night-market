'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const P=require('../model'),C=require('../marketCycle'),N=require('../nightEvents'),E=require('./entry');
test('三条新事件对白按当晚事件分发，六种选择跨读档保留对应的客流、前三份调价和唯一选择',()=>{
 const raw=JSON.parse(fs.readFileSync(require.resolve('../素材/UI/night-event-copy.json'),'utf8'));
 const window={};vm.runInNewContext(fs.readFileSync(require.resolve('../nightCopy'),'utf8'),{window});
 const copy=window.TideNightCopy;
 a.deepEqual(Object.keys(copy).sort(),N.entries.map(e=>e.id).sort());
 a.equal(new Set(Object.values(copy)).size,N.entries.length);
 for(const {id,choices} of N.entries){
  a.equal(copy[id],raw[id]);a.ok(copy[id].trim()&&copy[id].length<=45);a.doesNotMatch(copy[id],/[<>\r\n]/);
  for(const [reply,choice] of choices.entries()){
   const g=E.coast('#tune='+id,P).record;P.evening(g,'night');
   const ticket=N.pending(g),before=C.forecast(g).seats;
   a.equal(ticket.id,id);a.ok(N.respond(g,ticket,reply));
   const saved=P.readProgress(JSON.parse(JSON.stringify(g)));
   a.equal(N.pending(saved),null);a.equal(N.respond(saved,ticket,1-reply),false);
   a.equal(N.effect(saved).name,choice.name);a.equal(C.forecast(saved).seats,before+choice.traffic);
   a.equal(N.amount(saved,0,2,true),choice.perfect?0:choice.price);
   a.equal(N.amount(saved,2,3,true),choice.price);a.equal(N.amount(saved,3,3,true),0);
   a.ok(!JSON.stringify(saved).includes(copy[id]))
  }
 }
});
