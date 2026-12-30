'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const P=require('../model'),H=require('../homeward'),L=require('../landing'),V=require('../voyages');
const Store=require('../archives'),A=require('../acts'),E=require('../coast'),I=require('../interludes'),Pass=require('../passage');
global.window={};require('../dive');require('../story');require('../drama');require('./checkpoints');
const words=A.expanded(window.TideStory,window.TideDrama);
const stage=i=>P.readProgress(TideReview.make(i,P)),again=g=>P.readProgress(JSON.parse(JSON.stringify(g)));
function trip(g,changes={},zone='D',brief=false){
 const s=window.createDive({zone,coast:E.survey(g,zone),xp:g.xp,capacity:P.capacity(g),chest:zone!=='D'||g.chest,
 hasLamp:zone!=='D'||g.lamp,elite:zone!=='D'||g.elite,rescued:zone!=='D'||g.rescued,clean:g.clean,waste:g.waste,ultimate:g.heart}).state;
 Object.assign(s,{cargo:[]},changes);
 return L.prepare(g,s,brief,brief?window.TideStory:words,'','home')
}
function read(g,options,title){
 const before=structuredClone(g),mark=H.remember(g,P,options);
 a.deepEqual(g,before);a.equal(H.label(mark),'返航 · '+title);
 const resumed=again({...g,afterDive:mark});
 a.ok(Store.describe(resumed).includes('返航 · '+title));a.deepEqual(resumed.afterDive,mark);
 delete resumed.afterDive;a.deepEqual(resumed,again(before));return mark
}
test('所有验收旅程都能带鱼回家，回家标记只指路，不会重放渔获、经验或换日',()=>{
 let runs=0;
 for(let i=0;i<TideReview.list.length;i++){
  const g=stage(i);
  for(const z of ['D','B','C'].filter(z=>E.open(g,z)))for(const brief of [true,false]){
   const {next}=trip(g,{bag:[1,0,0,0],xp:g.xp+2,chest:true},z,brief);
   read(next,{home:true},'回老屋');a.equal(next.visits,g.visits+1);a.equal(next.xp,g.xp+2);
   a.equal(H.remember(next,P),null);a.equal(H.label(null),'');a.ok(!('afterDive' in again(next)));runs++
  }
 }
 a.ok(runs>=36)
});
test('潮汐之心返港、对白中段、第五章间转场与回家沿用同一趟，只有一次换日',()=>{
 const g=stage(7),{next,trial}=trip(g,{pulses:1,bag:[2,1,0,0],xp:g.xp+7});
 a.ok(trial);a.equal(next.day,g.day+1);a.ok(next.pending.includes('终4'));
 for(const home of [false,true]){
  next.pendingLine=2;read(next,{trial,home},'潮汐之心')
 }
 next.pending=[];next.pendingLine=0;next.said.push('终4');a.equal(I.record(next,5,P.cost),true);
 next.passage=Pass.at('interlude',{n:5,page:1});read(next,{trial,home:true},'潮汐之心');
 next.passage=null;read(next,{trial},'潮汐之心');a.equal(next.day,g.day+1)
});
test('浮子、回家和回信保留顺序，到账只在本人交付时发生一次',()=>{
 const g=stage(10);a.ok(V.take(g,'D3',1));
 const {next,deliveries}=trip(g,{cargo:['D3']});a.deepEqual(deliveries,['D3']);
 for(const home of [false,true])read(next,{job:'D3',home},'交委托');
 a.equal(next.coins,g.coins);a.ok(V.deliver(next,'D3'));a.equal(next.coins,g.coins+36);
 const final=again(next);a.equal(V.deliver(final,'D3'),null);a.equal(final.coins,g.coins+36);
 a.throws(()=>H.remember(final,P,{job:'D3'}))
});
test('返航后十种自主去处复原原有选择，库存、预订、修缮与证物不代办',()=>{
 const dock=(i,values={})=>trip(Object.assign(stage(i),values),{chest:true}).next;
 const early=dock(1),kitchen=dock(3),clues=dock(5);
 read(early,{to:{id:'market'}},'去卖鱼');
 read(early,{to:{id:'repair'}},'看修缮');
 read(dock(1,{coins:28}),{to:{id:'plan'}},'看留鱼方案');
 read(early,{to:{id:'budget',goal:'home',keep:false}},'回面摊试算');
 read(early,{to:{id:'gear',tool:3,zone:'D',rescue:'giant',order:false}},'看升级路线');
 read(kitchen,{to:{id:'cook'}},'去开摊');
 read(dock(3,{family:'圆场'}),{to:{id:'lunch'}},'看饭盒');
 read(clues,{to:{id:'evidence',focus:'rescued'}},'看证物');
 read(dock(5,{rescued:true}),{to:{id:'evidence',focus:'all'}},'看证物');
 Object.assign(kitchen.regulars[0],{visits:1,lastDay:kitchen.day,order:{dish:1,fish:1,day:kitchen.day+1}});
 read(kitchen,{to:{id:'orders'}},'看备菜单');
 kitchen.regulars[0].order.day=kitchen.day;
 read(kitchen,{to:{id:'regular'}},'看熟客单')
});
test('不接受跨天、跨趟、伪造交委托、改写收益或无条件进入未开的界面',()=>{
 const {next:g}=trip(stage(1),{chest:true}),h=H.remember(g,P,{home:true});
 const reject=raw=>a.throws(()=>again({...g,afterDive:raw}),TypeError);
 for(const bad of [null,{},[],{coins:10},{day:g.day+1},{trip:g.visits-1},{home:1},{home:false},{trial:true},
  {to:{id:'market'}},{job:'D3'},{job:'D1'},{job:'D2'},{job:'__proto__'}])reject(bad&&Object.keys(bad).length?{...h,...bad}:bad);
 for(const to of [{id:'constructor'},{id:'market',qty:1},{id:'cook'},{id:'lunch'},{id:'regular'},{id:'orders'},{id:'plan'},
  {id:'evidence',focus:'all'},{id:'budget',goal:'none',keep:true},{id:'budget',goal:'shop',keep:1},
  ...[{tool:1},{tool:2},{rescue:'puffer'},{order:1},{rescue:'giant',order:true},{zone:'C'}].map(p=>({id:'gear',tool:3,zone:'D',rescue:'',order:false,...p}))]){
  reject({...h,home:false,to})
 }
 for(const values of [{period:'night'},{pending:['1.2']},{pending:['终5']}]){
  a.throws(()=>again({...g,...values,afterDive:h}),TypeError)
 }
 a.throws(()=>H.remember(P.newGame(),P,{home:true}))
});
