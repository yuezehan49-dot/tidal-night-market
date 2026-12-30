/* 按备菜单查鱼。用一尾候选鱼试排整单，允许换用别的鱼腾出专用料。预览不写入鲜箱或航次。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
const B=node?require('./fishBook'):root.TideFishBook;
const S=node?require('./signature'):root.TideSignature;
const D=node?require('./deepCatch'):root.TideDeepCatch;
const missing=p=>p.rows.filter(q=>!q.item);
const include=(g,item)=>({...g,fishBook:{...g.fishBook,box:[...g.fishBook.box,item]}});
function options(p,slot){
 const focus=p.rows[slot];
 const ids=new Set((focus&&!focus.item?[focus]:missing(p)).flatMap(q=>q.d.ids));
 // 比如只有金鲷却预留给了葱油银鲷。捕到一尾普通银鳞鱼，同样能补上金鲷那份。
 for(let prev=-1;prev!==ids.size;){
  prev=ids.size;
  for(const q of p.rows)if(q.item&&ids.has(q.item.id))for(const id of q.d.ids)ids.add(id)
 }
 return ids
}
function difference(before,after){
 const filled=before.rows.filter(q=>!q.item&&after.rows[q.slot]?.item).map(q=>q.slot);
 const left=missing(after).map(q=>q.slot);
 return {before:before.fishGap,added:after.kept-before.kept,filled,left,kept:after.kept,total:after.total,ready:after.ready}
}
function trial(g,p,id,cm){
 const extra={id,at:B.now(g),cm},next=S.plan(include(g,extra));
 if(next.kept<=p.kept)return null;
 const {filled}=difference(p,next),slot=filled[0],assigned=next.owner(extra);
 if(!assigned||slot===undefined)return null;
 return {id,slot,assigned:assigned.slot,swap:!p.rows[slot].d.ids.includes(id),more:next.ready-p.ready}
}
function review(g,slot=-1){
 const p=S.plan(g),focus=p.rows[slot]&&!p.rows[slot].item?slot:-1;
 const list=[],layers=new Map(),cap=D.capacity(g),allowed=cap>0&&g.fishBook.trips<999999998;
 for(const id of options(p,focus)){
  const f=B.list[id],k=f.layer;
  if(!layers.has(k))layers.set(k,D.preview(g,k));
  const group=layers.get(k).group.filter(o=>o.id===id);
  const item=trial(g,p,id,group[0]?.cm??f.lo);if(!item)continue;
  const stage=!B.open(g,k)?'locked':!B.when(g,id)?'later':!B.visible(g,id)?'suit':group.length?'here':'away';
  const when=B.next(g,id),wait=when?B.mark(when.day,when.period)-B.now(g):Infinity;
  list.push({...item,layer:k,stage,when,wait,count:group.length,can:allowed&&stage==='here'})
 }
 const priority={here:0,away:1,later:2,locked:3,suit:3};
 list.sort((a,b)=>priority[a.stage]-priority[b.stage]||a.wait-b.wait||b.more-a.more||a.slot-b.slot||a.id-b.id);
 return {p,focus,list,cap,allowed,here:list.filter(v=>v.can).length}
}
// 潜水后必须以这一趟还活跃的鱼群为准。此时预览已经切换到下一趟。
function track(g,alive){
 const p=S.plan(g),ids=options(p),hints=new Map();
 if(D.capacity(g)>0)for(const f of alive){
  if(!f||f.caught||!ids.has(f.id)||hints.has(f.id))continue;
  const hit=trial(g,p,f.id,f.cm);
  if(hit)hints.set(f.id,hit)
 }
 return {p,hints}
}
function closest(run,hints){
 if(run.s.done||run.s.paused||run.s.aim)return null;
 const {p}=run.s;
 const distance=f=>Math.hypot(f.x-p.x,f.y-p.y);
 return run.alive().filter(f=>hints.has(f.id)).sort((a,b)=>hints.get(b.id).more-hints.get(a.id).more||distance(a)-distance(b))[0]||null
}
const api={difference,review,track,closest};
if(node)module.exports=api;else root.TideIngredientRoute=api
})(globalThis);
