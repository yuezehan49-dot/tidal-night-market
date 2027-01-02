/* 逐锅复盘用出菜单与起锅时刻。示范仍要在试做灶实际开火、调味、上菜。 */
((host)=>{
'use strict';
const node=typeof module!=='undefined',R=node?require('./rush.js'):host.TideRush;
const sides=['左灶','右灶'],season=['Q','E'],fire=['A','D'];
const taste=t=>t==='light'?'清淡':'香辣';
const sec=t=>Math.max(0,t).toFixed(2);
const off=t=>t<.01?'<0.01 秒':sec(t)+' 秒';
function demo(P,orders,slow=false){
 const cook=R.practice(P,orders,slow);if(!cook)return null;
 const s=cook.state;
 for(let i=0;i<orders.length;i+=2){
  const [left,right]=s.stoves,center=(R.greenAt+R.greenEnd)*.5;
  const a=center*left.order.seconds,b=right&&center*right.order.seconds;
  const start=s.time+(i ? .45 : .25);
  const end=start+Math.max(a,right?b-.28:0);
  const steps=[[end-a,0,true],[end,0,false]];
  if(right)steps.push([end+.28-b,1,true],[end+.28,1,false]);
  for(const [at,k,begin] of steps.sort((a,b)=>a[0]-b[0])){
   cook.update((at-s.time)*s.pace);
   if(begin&&s.stoves[k].order.fav==='spicy')cook.season(k);
   const bill=cook.use(k);
   if(begin?bill?.type!=='started':!bill?.good)return null
  }
 }
 return s.ended?s:null
}
function pairNote(bills,index,pace,total){
 const m=bills[index],p=bills[index-1],next=bills[index+1];
 const mention=b=>b.order.id+' 桌';
 if(total===1)return '这单只有一桌，无需配对';
 if(!m.good)return '要三星、口味对，才能双锅齐出';
 if(m.pair||next?.pair){
  const mate=m.pair?p:next;
  return '和 '+mention(mate)+' 相隔 '+sec(Math.abs(m.at-mate.at)*pace)+' 秒，双锅齐出'
 }
 if(!p)return '这桌先出，另一灶需在 '+sec(R.pairTime*pace)+' 秒内跟上';
 if(!p.good)return '上一桌没拿到合口味的三星';
 if(p.paired)return index===total-1?'上一桌已配对，这份单独出菜':'上一桌已配过对，改等下一桌';
 if(p.pot===m.pot)return '和上一桌是同一口灶';
 return '两灶差 '+sec(Math.ceil((m.at-p.at)*pace*100)/100)+' 秒，超出 '+sec(R.pairTime*pace)+' 秒'
}
function analyze(state){
 const {orders,stoves,receipts:bills,time,pace}=state;
 const rows=orders.map(order=>{
  const index=bills.findIndex(r=>r.order.id===order.id),m=bills[index];
  const k=m?.pot??stoves.findIndex(p=>p?.order.id===order.id),stove=stoves[k];
  const hot=!m&&stove?.stage==='hot';
  const opened=m?m.opened*pace:hot?stove.opened*pace:null;
  const at=m?m.at*pace:null,elapsed=opened===null?0:(at??time*pace)-opened;
  const assist=m?m.assist:stove?.assist;
  const full=(assist?.seconds||order.seconds)*pace,from=full*R.greenAt,to=full*R.greenEnd;
  const heat=m?.heat??stove?.heat??0;
  const early=!!m&&!assist&&heat<R.greenAt,late=!!m&&!assist&&heat>R.greenEnd;
  const mark=m?.wait?.reason==='burnt'?'糊锅':m?.wait?.reason==='late'?'耐心耗尽':assist?assist.name+(m?'上桌':'已停') :early?'早了 '+off(from-elapsed):late?'晚了 '+off(elapsed-to):m?'正好':hot?'已关火':k<0?'还在排队':'未开火';
  const side=k<0?'候桌':sides[k],flavor=taste(order.fav);
  const heatMsg=opened===null?'尚未开火':m?'第 '+(index+1)+' 份出菜，烧了 '+sec(elapsed)+' 秒':'收摊时已烧 '+sec(elapsed)+' 秒';
  const change=k>=0&&!m?.matched&&(m?.taste??stove.taste)!==order.fav;
  const flavorMsg=m?.matched?'口味对了':k<0?'等有空灶':change?'按 '+season[k]+' 换成'+flavor:'已调好味';
  // 屏幕建议向内取整，让正好照着两端起锅也能进绿区。
  const min=Math.ceil(from*100-1e-7)/100,max=Math.floor(to*100+1e-7)/100;
  const timing=assist?assist.name+' · '+sec(full)+' 秒'+(assist.fee?' · 工钱 '+assist.fee+' 枚':' · 免费'):k<0?'先出菜的灶接下一桌':fire[k]+' 开火，过 '+sec(min)+' 至 '+sec(max)+' 秒再按 '+fire[k];
  const link=m?pairNote(bills,index,pace,orders.length):'这桌未上菜';
  return {...(assist?{assist}:{}),order,index,k,at,opened,elapsed,full,from,to,heat,early,late,mark,hot,side,flavor,
    heatMsg,flavorMsg,timing,link,change,min,max,stars:m?R.rating(m):0,good:!!m?.good,matched:m?.matched,paired:!!m?.paired}
 });
 return {rows,length:time*pace,pace,pairs:state.pairs,count:bills.length,trial:state.trial,perfect:bills.filter(m=>m.good).length}
}
function frame(row,t){
 if(row.opened===null||t<row.opened-1e-8)return {progress:0,label:row.opened===null?row.mark:'等开火',stage:'waiting'};
 if(row.at!==null&&t>=row.at-1e-8)return {progress:row.heat,label:row.mark,stage:'done'};
 const elapsed=Math.min(t-row.opened,row.elapsed);
 if(row.assist)return {progress:elapsed/row.full,label:row.assist.name+' · '+sec(row.full-elapsed)+' 秒',stage:'warm'};
 const stage=elapsed<row.from?'warm':elapsed<=row.to?'ready':'late';
 const label=stage==='warm'?sec(row.from-elapsed)+' 秒入绿':stage==='ready'?'起锅 '+sec(row.to-elapsed):'已过火';
 return {progress:Math.min(1,Math.max(0,elapsed/row.full)),label,stage}
}
function cues(row,touch=false){
 if(row.assist)return {flavor:row.flavorMsg,timing:row.timing,fire:row.assist.name};
 const flavor=touch&&row.change?'点调味换成'+row.flavor:row.flavorMsg;
 const timing=touch&&row.k>=0?row.side+'开火，过 '+sec(row.min)+' 至 '+sec(row.max)+' 秒起锅':row.timing;
 const label=row.k<0?'':(touch?row.side:fire[row.k])+' 起锅';
 return {flavor,timing,fire:label}
}
const api={demo,analyze,frame,sec,cues};
if(node)module.exports=api;else host.TideRushCoach=api
})(globalThis);
