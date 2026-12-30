/* 阿涛只去浅海。每趟三尾，配比按晚霞鲷数量记录，出发后锁住本趟的鱼种。 */
((host)=>{
'use strict';
const labels=['全要银鳞','两银一鲷','一银两鲷','全要晚霞','按单补缺'];
const valid=q=>Number.isInteger(q)&&q>=0&&q<labels.length;
const basket=n=>[3-n,n,0,0];
const cargo=g=>basket(g.crewCatch??1);
const manifest=g=>g.crew&&g.crewAway&&g.crewLast!==g.day?cargo(g):null;
function choose(g,wanted,rule=g.crewOrder??1){
 if(!g.crew||!valid(rule))return null;
 const current=manifest(g)??[0,0,0,0],stock=g.stock.map((n,i)=>n+current[i]);
 const missing=wanted.map((n,i)=>Math.max(0,n-stock[i]));
 const option=n=>{
  const fish=basket(n),left=missing.map((m,i)=>Math.max(0,m-fish[i]));
  // 先使能补的尾数最多，再照顾缺口较大的一种。平局沿用最接近日常配比的鱼篓。
  const cost=left[0]+left[1],worst=Math.max(left[0],left[1]);
  return {n,fish,left,cost,worst}
 };
 const best=rule===4?[1,2,0,3].map(option).sort((a,b)=>a.cost-b.cost||a.worst-b.worst)[0]:option(rule);
 return {...best,rule,wanted,current,stock,missing,covered:missing[0]+missing[1]-best.cost}
}
function change(g,rule){
 if(!g.crew||!valid(rule)||rule===(g.crewOrder??1))return false;
 g.crewOrder=rule;return true
}
function validSave(g){
 return valid(g.crewOrder)&&valid(g.crewCatch)&&g.crewCatch<4&&
  (g.crew||g.crewOrder===1&&g.crewCatch===1)
}
function label(fish,short=false){
 const names=short?['银鳞','晚霞']:['银鳞鱼','晚霞鲷'];
 return names.flatMap((name,i)=>fish[i]?[name+(short?' ':' × ')+fish[i]]:[]).join('、')
}
const api={labels,cargo,manifest,choose,change,validSave,label};
if(typeof module!=='undefined')module.exports=api;else host.TideShallow=api
})(globalThis);
