/* 单灶计时与手势。坐标和案板相同，松开时只处理当前一步，不接触库存与结算。 */
((root)=>{
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const valid=(x,y)=>Number.isFinite(x)&&Number.isFinite(y);
const inside=(x,y)=>valid(x,y)&&x>=0&&x<=352&&y>=0&&y<=128;
const nearJar=(x,y)=>x>=262&&x<=321&&y>=62&&y<=111?(x<289?'light':'spicy'):'';
const overPan=(x,y)=>x>=134&&x<=224&&y>=51&&y<=104;
// 显示和落点评分只读同一帧。指针回程时，「早」在右边，「晚」在左边。
const span=(dish,relaxed)=>(1.65-dish*.065)*(relaxed?1.5:1);
const beat=(elapsed,dish,relaxed=false)=>elapsed/span(dish,relaxed)%2;
function atBeat(phase){
 return grade(1-Math.abs(1-phase),phase<1?1:-1)
}
function heat(elapsed,dish,relaxed=false){
 return atBeat(beat(elapsed,dish,relaxed))
}
// 教学和营业的单灶都不在火候里存菜价、库存或奖励。下锅和翻面这两个短动画接到下一次需要玩家动手的步骤。
function practice(step,chops,phase,taste){
 if(step===0)return {part:'cut',chops};
 if(step===1||step===2)return {part:'heat',phase:step===1?0:phase};
 return {part:step===5?'dish':'taste',phase,taste}
}
function readPractice(p){
 const invalid=()=>{throw TypeError('料理步骤无效')};
 if(!p||typeof p!=='object'||Array.isArray(p))invalid();
 const {part,chops,phase,taste}=p;
 if(part==='cut'){
  if(Object.keys(p).length!==2||!Number.isSafeInteger(chops)||chops<0||chops>2)invalid();
  return {part,chops}
 }
 if(!Number.isFinite(phase)||phase<0||phase>=2)invalid();
 if(part==='heat'&&Object.keys(p).length===2)return {part,phase};
 if(!['taste','dish'].includes(part)||Object.keys(p).length!==3||!['light','spicy'].includes(taste))invalid();
 return {part,phase,taste}
}
function resumePractice(raw,relaxed,dish=0){
 const p=readPractice(raw),step={cut:0,heat:2,taste:4,dish:5}[p.part];
 const phase=p.phase??0;
 return {step,chops:p.chops??3,phase,elapsed:step===2?phase*span(dish,relaxed):0,
  taste:p.taste||'light',quality:step>=4?atBeat(phase).quality:0}
}
function practiceName(p){
 return p.part==='cut'?'切菜 '+p.chops+' / 3':p.part==='heat'?'掌火候':p.part==='taste'?'调味':'上菜'
}
function grade(aim,dir){
 const offset=Math.abs(aim-.5),quality=offset<=.12?3:offset<=.28?2:1;
 const side=quality===3?'hit':(aim-.5)*dir<0?'early':'late';
 return {aim,dir,quality,side}
}
// 只读本次三锅练习的停点。只按锅数给提示，不把试做计入客单和最高星级。
function report(hits){
 if(!Array.isArray(hits)||hits.length!==3||!hits.every(h=>h&&Number.isFinite(h.aim)&&h.aim>=0&&h.aim<=1&&[1,-1].includes(h.dir)))return null;
 const rows=hits.map(({aim,dir})=>grade(aim,dir));
 const count=k=>rows.filter(h=>h.side===k).length;
 const perfect=count('hit'),early=count('early'),late=count('late');
 const tip=perfect===3?'三锅都在绿框里。可以试着整道做一次了。':early===late?'两边都偏过。看小箭头，等指针刚进绿框再松手。':early>late?'下手偏早。等指针进绿框，再松手或按空格。':'下手偏晚。提前上划，指针一进绿框就松手。';
 return {rows,perfect,early,late,tip}
}
function create(){
 let path=null;
 function begin(id,x,y,step){
  if(path||id==null||!inside(x,y)||step!==2&&step!==4)return false;
  const taste=step===4?nearJar(x,y):'';
  if(step===4&&!taste)return false;
  path={id,step,taste,x,y,u:x,v:y,max:0,lift:0,ready:false,
   pan:step===2&&x>=126&&x<=253&&y>=46&&y<=118};
  return true
 }
 function move(id,u,v){
  const p=path;
  if(!p||id!==p.id||!valid(u,v))return false;
  p.u=u;p.v=v;
  const dx=u-p.x,dy=p.y-v;
  p.max=Math.max(p.max,Math.hypot(dx,dy));
  if(p.step===4)p.ready=p.max>5&&overPan(u,v);
  else if(p.pan){
   p.lift=inside(u,v)&&Math.abs(dx)<=40?clamp(dy/20,0,1):0;
   p.ready=p.lift===1
  }
  return true
 }
 function end(id,u,v){
  if(!path||path.id!==id)return null;
  const p=path,ok=move(id,u,v);
  path=null;
  if(!ok||!inside(u,v))return 'retry';
  if(p.step===2)return p.max<=5||p.ready?'heat':'retry';
  if(p.ready||p.max<=5&&nearJar(u,v)===p.taste)return p.taste;
  return 'retry'
 }
 function cancel(id){
  if(!path||id!=null&&id!==path.id)return false;
  path=null;return true
 }
 return {begin,move,end,cancel,get path(){return path}}
}
const api={heat,beat,atBeat,practice,readPractice,resumePractice,practiceName,create,report};
if(typeof module!=='undefined')module.exports=api;else root.TideStovetop=api
})(globalThis);
