/* 寻鱼册只读这趟将要出现的鱼群。追踪目标以实际那一尾为准，收网、耗氧和入箱仍由深潜处理。 */
(function(root){
'use strict';
const node=typeof module!=='undefined';
const B=node?require('./fishBook'):root.TideFishBook;
const D=node?require('./deepCatch'):root.TideDeepCatch;
const modes=['discover','length'];
const valid=mode=>modes.includes(mode);
function goals(g,mode,fish){
 const found=new Set();
 const group=fish.filter(f=>{
  if(f.caught||!B.valid(f.id))return false;
  const r=B.record(g,f.id);
  const fit=mode==='discover'?!r.n:mode==='length'&&r.n>0&&f.cm>r.best;
  if(fit)found.add(f.id);
  return fit
 });
 return {group,ids:found}
}
function review(g,mode='discover'){
 if(!valid(mode))return null;
 const early=mode==='discover';
 const layers=[],list=[];
 const cap=D.capacity(g),allowed=g.fishBook.trips<999999998;
 for(let k=0;k<4;k++){
  const info=B.layers[k],open=B.open(g,k);
  const {group,here}=D.preview(g,k),{ids}=goals(g,mode,group);
  const rows=[];
  for(const f of B.list.slice(8*k,8*k+8)){
   const {id}=f,r=B.record(g,id);
   if(early?r.n:!r.n||r.best>=f.hi)continue;
   const stage=!open?'locked':id===30&&!g.heart&&g.fishBook.suit<3?'suit':
     !B.when(g,id)?'later':ids.has(id)?'here':here.includes(id)?'small':'away';
   const next=stage==='later'?B.next(g,id):null;
   const wait=next?B.mark(next.day,next.period)-B.now(g):0;
   rows.push({id,layer:k,stage,best:r.best,next,wait,can:stage==='here'&&cap>0&&allowed})
  }
  layers.push({k,name:info.name,open,need:info.need,here:ids.size,left:rows.length});
  list.push(...rows)
 }
 const order={here:0,away:1,small:1,later:2,suit:3,locked:4};
 list.sort((a,b)=>order[a.stage]-order[b.stage]||a.wait-b.wait||a.id-b.id);
 return {mode,layers,list,allowed,cap,here:list.filter(v=>v.stage==='here').length}
}
// 同种有多尾时，落点和尺寸都随个体变化。优先最近的合格个体，不会把同种小鱼当作目标。
function closest(run,targets,id=-1){
 const {p}=run.s;
 let distance=Infinity,choice=null;
 for(const f of targets.group){
  if(f.caught||id!==-1&&f.id!==id)continue;
  const d=Math.hypot(p.x-f.x,p.y-f.y);
  if(d<distance){distance=d;choice=f}
 }
 return choice
}
function follow(g,run,mode,id=-1){
 const targets=goals(g,mode,run.alive());
 const next=closest(run,targets,id);
 if(next&&!run.s.done&&run.pick(next))return {targets,next};
 return {targets,next:null}
}
const api={valid,goals,review,closest,follow};
if(node)module.exports=api;else root.TideFishTrail=api
})(globalThis);
