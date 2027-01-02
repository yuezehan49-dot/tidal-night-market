/* 阿涛每趟三尾。0–3 沿用晚霞鲷尾数，4 表示浅海补单，5 和 6 是出发时锁定的深海配比。 */
((host)=>{
'use strict';
const labels=['全要银鳞','两银一鲷','一银两鲷','全要晚霞','按单补缺','深海配鱼'];
const valid=q=>Number.isInteger(q)&&q>=0&&q<labels.length;
const deep=g=>!!g.crew&&g.revival?.level>=4;
const denied=(g,id)=>!g.crew?'先到船坞雇用阿涛':id===5&&!deep(g)?'深海配鱼需要声望 4 级，目前 '+(g.revival?.level||1)+' 级':'';
const basket=n=>n===5?[0,0,2,1]:n===6?[0,0,1,2]:[3-n,n,0,0];
const cargo=g=>basket(g.crewCatch??1);
const manifest=g=>g.crew&&g.crewAway&&g.crewLast!==g.day?cargo(g):null;
function choose(g,wanted,rule=g.crewOrder??1){
 if(!valid(rule)||denied(g,rule))return null;
 const current=manifest(g)??[0,0,0,0],stock=g.stock.map((n,i)=>n+current[i]);
 const missing=wanted.map((n,i)=>Math.max(0,n-stock[i]));
 const option=n=>{
  const fish=basket(n),left=missing.map((m,i)=>Math.max(0,m-fish[i]));
  // 先使能补的尾数最多，再照顾缺口较大的一种。平局沿用最接近日常配比的鱼篓。
  const cost=left[0]+left[1],worst=Math.max(left[0],left[1]);
  return {n,fish,left,cost,worst}
 };
 if(rule===5){
  const best=option(missing[3]>missing[2]?6:5);
  best.cost=best.left[2]+best.left[3];best.worst=Math.max(best.left[2],best.left[3]);
  return {...best,rule,wanted,current,stock,missing,covered:missing[2]+missing[3]-best.cost}
 }
 const best=rule===4?[1,2,0,3].map(option).sort((a,b)=>a.cost-b.cost||a.worst-b.worst)[0]:option(rule);
 return {...best,rule,wanted,current,stock,missing,covered:missing[0]+missing[1]-best.cost}
}
function change(g,rule){
 if(denied(g,rule)||!valid(rule)||rule===(g.crewOrder??1))return false;
 g.crewOrder=rule;return true
}
function validSave(g){
 return valid(g.crewOrder)&&(g.crewOrder!==5||deep(g))&&
  (valid(g.crewCatch)&&g.crewCatch<4||deep(g)&&[5,6].includes(g.crewCatch))&&
  (g.crew||g.crewOrder===1&&g.crewCatch===1)
}
function label(fish,short=false){
 const names=short?['银鳞','晚霞','鱿','金灯']:['银鳞鱼','晚霞鲷','月光鱿','金灯鱼'];
 return names.flatMap((name,i)=>fish[i]?[name+(short?' ':' × ')+fish[i]]:[]).join('、')
}
const api={deep,denied,labels,cargo,manifest,choose,change,validSave,label};
if(typeof module!=='undefined')module.exports=api;else host.TideShallow=api
})(globalThis);
