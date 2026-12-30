/* 临行时存的是玩家打算做的事。读档只能重新展示选择，时间、材料和现金都要等再次确认才变更。 */
((root)=>{
'use strict';
const NN=typeof module!=='undefined'?require('./neighbors.js'):root.TideNeighbors;
const book=typeof module!=='undefined'?require('./fishBook.js'):root.TideFishBook;
const routes=typeof module!=='undefined'?require('./diveLog.js'):root.TideDiveLog;
const budget=typeof module!=='undefined'?require('./pierBudget.js'):root.TidePierBudget;
const own=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const fish=i=>Number.isInteger(i)&&i>=0&&i<=3;
const visits={
 cash:'看账',goal:'看主线',basket:'看鱼篓',letters:'看委托',guests:'见熟客',shift:'看排班',roof:'看约定',supper:'看菜单',
 street:'看旧街',garden:'看花圃',celebrate:'看庆典',visitors:'见访客',box:'看鲜箱',plan:'看修复',prep:'看备菜',
 deep:'看深潜',loft:'上楼',crew:'看阿涛排班',stock:'看备货'
};
function visitName(id){
 if(typeof id!=='string')return '';
 if(Object.hasOwn(visits,id))return visits[id];
 if(/^scene[123][ABC]$/.test(id)&&NN.ids.includes(id.slice(5)))return '去见'+NN.notes[id.slice(5)][1];
 if(/^fish\/(0|[1-9][0-9]?)$/.test(id)&&Number(id.slice(5))<book.list.length)return '看鱼册';
 return ''
}
const leads={lamp:'捞旧鱼灯',turtle:'找邮差',buckle:'找锈红网扣',giant:'救巨鱼',king:'找海王'};
const fail=()=>{throw TypeError('临行计划与当天的行程不符')};
function target(g,P,q){
 if(fish(q)||q===-1||q===-2)return q;
 for(const k of ['lunch','migration'])if(own(q,[k])&&q[k]===true)return {[k]:true};
 if(own(q,['supply'])&&fish(q.supply))return {supply:q.supply};
 if(own(q,['recipe'])&&['king','chest'].includes(q.recipe))return {recipe:q.recipe};
 if(own(q,['meet'])&&NN.water.includes(q.meet))return {meet:q.meet};
 if(own(q,['clue','caseTrip'])&&['letter','buckle','rescued'].includes(q.caseTrip)&&
   (q.clue==='king'||({letter:['lamp','turtle'],buckle:['buckle'],rescued:['giant']})[q.caseTrip].includes(q.clue)))return {clue:q.clue,caseTrip:q.caseTrip};
 if(own(q,['upgrade','rescue','first','order'])&&[2,3].includes(q.upgrade)&&
   (q.rescue===''||q.rescue===(q.upgrade===2?'puffer':'giant'))&&(fish(q.first)||q.first===-1)&&typeof q.order==='boolean'&&!(q.order&&q.rescue))
  return {upgrade:q.upgrade,rescue:q.rescue,first:q.first,order:q.order};
 if(own(q,['pierGoal'])&&own(q.pierGoal,['id','keep'])&&typeof q.pierGoal.keep==='boolean'&&budget.goals(g,P).some(d=>d.id===q.pierGoal.id))
  return {pierGoal:{id:q.pierGoal.id,keep:q.pierGoal.keep}};
 // 只存航迹的时刻，位置和深度始终从本人的旧街航迹计算。
 if(own(q,['at'])&&Number.isFinite(q.at)&&q.at>=0&&q.at<=g.traces?.D?.points.at(-1)[0])return {at:q.at};
 fail()
}
function read(g,P,p){
 if(!P||!own(p,['step','day','period','barter','goal','offers'])||p.day!==g.day||p.period!==g.period||
    g.route||g.heart||g.trial||g.pending?.length||g.pendingLine||g.afterDive||!Array.isArray(p.offers)||!p.offers.length||
    p.offers.length>NN.ids.length||typeof p.barter!=='boolean')fail();
 const {day,period,step,barter,offers}=p;
 if(!['rest','dive','home','shop'].includes(step)||barter&&(step!=='home'||!P.canBarter(g)))fail();
 if((step==='home'||step==='shop')&&(g[step]||g.sold<2||g.coins<(barter?P.roofTerms.materials:P.cost[step])))fail();
 // 回答后用当天的记录还原来时可见的完整名单。隔夜的、重复的、已经错过的故事不能混入。
 const choices={...g.neighbors.choices};
 for(const id of offers){
  if(!NN.ids.includes(id)||choices[id]&&choices[id].day!==day)fail();
  delete choices[id]
 }
 const expected=NN.farewell({...g,neighbors:{...g.neighbors,choices}},step);
 if(offers.length!==expected.length||expected.some((k,i)=>k!==offers[i]))fail();
 if(step!=='dive'&&p.goal!==''&&!(step==='rest'&&visitName(p.goal)))fail();
 return {day,period,step,barter,offers:expected,goal:step==='dive'?target(g,P,p.goal):p.goal}
}
function plan(g,P,step,barter,wanted){
 let goal='';
 if(step==='rest'&&visitName(wanted))goal=wanted;
 if(step==='dive'){
  goal=wanted;
  if(wanted?.trace)goal={at:wanted.at};
  else if(wanted?.upgrade)goal={...wanted,first:wanted.first??-1};
  else if(wanted?.pierGoal===null)goal=-1
 }
 return read(g,P,{step,day:g.day,period:g.period,barter,goal,offers:NN.farewell(g,step)})
}
function wanted(g,plan){
 const q=plan.goal;
 return Number.isFinite(q?.at)?{trace:routes.anchor(g.traces.D,q.at),at:q.at}:q
}
function name(p){
 return ({home:p.barter?'折饭补屋':'修二楼',shop:'修一楼',rest:'睡到明早',dive:p.period==='day'?'现在下海':'明早下海'})[p.step]
}
function detail(g,P,p){
 if(p.step==='rest')return p.goal?'醒来'+visitName(p.goal):'';
 if(p.step!=='dive')return '';
 const q=p.goal;
 if(q===-1)return g.sold===1&&!P.total(g.stock)?'再捕一尾，交鱼学煎鱼':'';
 if(q===-2)return '清理海域';
 if(fish(q))return '追踪'+P.fish[q];
 if(q.lunch)return '给船工饭盒补鱼';
 if(q.migration)return '看回游鱼群';
 if(q.meet)return '去见'+NN.notes[q.meet][1];
 if(q.recipe)return q.recipe==='king'?'找海王':'找宝箱';
 if(q.clue)return leads[q.clue];
 if(q.upgrade)return '升级 · '+(q.rescue?(q.rescue==='giant'?'救巨鱼':'找刺豚'):P.fish[q.upgrade]);
 if(q.pierGoal)return '攒钱 · '+budget.goals(g,P).find(d=>d.id===q.pierGoal.id).title+(q.pierGoal.keep?' · 另留一尾':'');
 if(fish(q.supply))return '备货 · '+P.fish[q.supply];
 if(Number.isFinite(q.at))return '再访航迹 · '+wanted(g,p).trace.depth+' 米';
 return ''
}
const api={plan,read,wanted,name,detail};
if(typeof module!=='undefined')module.exports=api;else root.TideDeparture=api
})(globalThis);
