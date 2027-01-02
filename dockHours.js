/* 港口作息只限制闲聊和人情。主线、约好的客单、在海底寻人和旧事回放仍按原流程。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined',N=node?require('./neighbors'):root.TideNeighbors;
const F=node?require('./bonds'):root.TideBonds;
const periods=['day','dusk','night'],names=['白天','午后（黄昏）','夜市'];
const rules=[
 [2,'夜市长凳','阿海返港一天，再出海三天'],
 [4,'红棚摊前','老罗双日夜班，雾夜必到'],
 [8,'码头栈桥','海王每月初一与海王诞上岸'],
 [5,'东边船坞','阿涛午后卸货，入夜收工']
];
function can(g,i){
 switch(i){
  case 2:
   if(!g.gift)return true;
   if(!g.reunion&&!g.heart)return false;
   return (g.day-(g.giftDay+1))%4===0;
  case 4:return g.period==='night'&&(g.day%2===0||N.weather(g)==='海雾');
  case 8:return g.day%30===1||g.day%14===0;
  case 5:return g.period==='dusk'&&!g.crewAway;
  default:return true
 }
}
function at(g,i,day,period){
 const next={...g,day,period};
 if(day>g.day||period!==g.period){
  if(i===2&&g.gift==='sent')next.reunion=true;
  if(i===5&&(day>g.day||g.period==='day'))next.crewAway=false
 }
 return can(next,i)
}
function info(g,i){
 const r=rules.find(r=>r[0]===i);
 if(!r)return null;
 const met=F.met(g,i),now=met&&can(g,i),tomorrow=periods.findIndex(k=>at(g,i,g.day+1,k));
 const offset=periods.indexOf(g.period);
 let next=null;
 if(met&&!now)for(let j=1;j<=93;j++){
  const day=g.day+Math.floor((offset+j)/3),idx=(offset+j)%3;
  if(at(g,i,day,periods[idx])){
   next={day,period:periods[idx],label:(day===g.day?'今天':day===g.day+1?'明天':'第 '+day+' 天 ')+names[idx]};break
  }
 }
 const hint=!met?F.people[i].hint:now?'现在可见':next?next.label.replace('午后（黄昏）','午后')+'到场':'长桌宴后再看船期';
 const future=tomorrow<0?'明天不在港':'明天'+names[tomorrow]+'可见';
 return {i,name:N.neighbors[i][0],place:r[1],rule:r[2],now,met,next,tomorrow,hint,future}
}
const list=g=>rules.map(r=>info(g,r[0]));
const visits=g=>F.visits(g).filter(i=>can(g,i));
function access(g,i,day,fn){
 if(g.day!==day||!can(g,i)||!F.met(g,i))return null;
 return fn()
}
function pier(g,list){
 const extra=(id,role,name,spot,x,talk)=>({id,role,name,spot,x,y:210,face:-1,size:1.1,talk,scene:'',motion:'idle'});
 const out=list.filter(a=>{
  if(a.scene||a.order||a.id==='crew'&&!g.crew)return true;
  return can(g,a.talk)
 });
 if(g.soup&&can(g,4)&&!out.some(a=>a.id==='keeper'))out.push(extra('keeper','aunt','老罗','shop',318,4));
 if(g.king&&can(g,8))out.push(extra('king','king','海王','dive',350,8));
 return out
}
const api={can,info,list,visits,access,pier};
if(node)module.exports=api;else root.TideDockHours=api
})(globalThis);
