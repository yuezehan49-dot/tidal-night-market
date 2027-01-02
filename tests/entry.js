/* 分章验收只认这些场次。切换有效入口时重新建立临时旅程，不借用上一关的人物位置或计时器。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
if(node)require('./checkpoints.js');
const review=root.TideReview;
const run=node?require('./runs.js'):review.runs;
const focus=node?require('./focus.js'):review.focus;
const extras=node?require('./harborStarts'):review.harborStarts;
const groups={C:{list:review.list,load:review.make},R:run,A:run.after,T:focus,...extras};
const names={C:'分章选关',R:'实测旅程',A:'通关以后',T:'专项进度',H:'经营进阶',D:'港口小事',S:'连续新局'};
function locate(hash){
 if(typeof hash!=='string'||!/^#play=[CRATHDS][0-9]{2}$/.test(hash))return null;
 const code=hash.slice(6),group=code[0],i=Number(code.slice(1))-1;
 const shelf=groups[group];
 if(i<0||i>=shelf.list.length)return null;
 return {code,group,i}
}
function at(hash,P){
 const found=locate(hash);
 if(!found)return null;
 const {group,i,code}=found;
 const record=groups[group].load(i,P);
 return {group,i,code,record:P.readProgress(record),open:extras[group]?.list[i]?.open||''}
}
function list(P,{legacy=false}={}){
 const cards=[];
 for(const [group,shelf] of Object.entries(groups)){
  if(legacy&&Object.hasOwn(extras,group))continue;
  shelf.list.forEach((entry,i)=>{
   const code=group+String(i+1).padStart(2,'0'),hash='#play='+code;
   const {record:g}=at(hash,P);
   const [label,note]=group==='C'?[entry[1]+' · '+entry[2],entry[3]]:[entry.label,entry.note];
   cards.push({code,group,name:names[group],label,note,hash,day:g.day,coins:g.coins,fish:P.total(g.stock)})
  })
 }
 return cards
}
function intro(i){
 const art={2:'market',5:'wreck',7:'storm'}[i];
 return art?{art,label:review.list[i][1],name:review.list[i][2]}:null
}
// 横版直达入口只在验收页生成临时进度，不加入原有章节编号。
const previews=['west','east','quay','launch','sea','atlas','afterdark','post','reef'];
const tuning=['rod','score','calendar','home','weather','critic','trouble','galley','shore','relay','drift','hunt'];
function coast(hash){
 if(typeof hash!=='string')return '';
 if(hash.startsWith('#tune='))return tuning.includes(hash.slice(6))?hash.slice(6):'';
 if(!hash.startsWith('#walk='))return '';
 const id=hash.slice(6);return previews.includes(id)?id:''
}
function sample(hash,P=root.Port){
 const id=coast(hash);if(!id)return null;
 const jump=at('#play=H10',P);
 if(['weather','critic','trouble'].includes(id)){
  const C=node?require('../marketCycle'):root.TideMarketCycle,N=node?require('../nightEvents'):root.TideNight;
  const g=jump.record;
  C.begin(g);
  // 按实际日历推进，选一个两种方案客流不同的夜晚。正式档没有任何强制事件入口。
  for(let n=0;n<100;n++){
   const base=C.forecast(g).base;
   if(N.pending(g)?.id===id&&(id==='critic'?base<=4:base>=4))break;
   P.sleep(g)
  }
  jump.record=P.readProgress(g);jump.open='walk-score'
 }else jump.open='walk-'+id;
 return jump
}
const api={list,at,locate,names,intro,coast:sample};
if(node)module.exports=api;
else{
 review.entry=api;
 // 同一标签里打开另一个 #play 链接时浏览器只更新片段，不会重新启动脚本。
 const opened=root.location.hash;
 root.addEventListener('hashchange',()=>{
  const next=root.location.hash;
  if(next!==opened&&(locate(next)||coast(next)||!next&&(locate(opened)||coast(opened))))root.location.reload()
 });
 if(root===root.top)api.desk=()=>root.location.assign('材料/潮汐夜市-试玩导航.html')
}
})(globalThis);

