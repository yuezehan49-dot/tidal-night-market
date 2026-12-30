/* 片尾按游戏时钟播放。切到后台不会让两句字幕和留白在看不见的时候一起跳过。 */
((root)=>{
'use strict';
const span=(t,from,to)=>Math.max(0,Math.min(1,(t-from)/(to-from)));
const ease=x=>x*x*(3-2*x);
function script(route,lines,brief=false){
 const timings={A:[2.12,5],B:[2.32,2.6],C:[.42,2.64]};
 if(!Object.hasOwn(timings,route)||!Array.isArray(lines)||!lines.length)throw new TypeError('没有这段落幕演出');
 const [lead,tail]=timings[route].map(n=>brief?n*.48:n);
 let t=lead;
 const labels=lines.map(([name,text],i)=>{
  const start=t;t+=Math.max(2.4,Array.from(text).length*.118);
  return {name,text,i,start,end:t}
 });
 const last=labels.at(-1).start;
 const sounds={
  A:[[.03,'coin'],[lead*.37,'simmer'],[lead*.79,'bowl'],[lead+.24,'knock'],[lead+.49,'knock'],[t+.6,'simmer'],[t+2.68,'simmer']],
  B:[[.06,'wave'],[lead*.41,'paper'],[last+.82,'stamp'],[t+.21,'horn']],
  C:[[.02,'horn'],[.75,'reply'],[1.18,'reply2'],[1.61,'reply'],[2.18,'wave']]
 }[route].filter(([at])=>at<t+tail);
 return {route,brief,lead,tail,labels,sounds,last,end:t,total:t+tail}
}
function sample(plan,t){
 const label=plan.labels.find(l=>t>=l.start&&t<l.end);
 const phase=t<plan.lead?'lead':t>=plan.total?'done':t>=plan.end?'hold':'caption';
 const ratio=span(t,0,plan.lead);
 const shot={phase,label,elapsed:t,ratio,fade:ease(span(t,plan.end,plan.total))};
 if(plan.route==='A'){
  shot.pay=ease(span(ratio,0,.36));
  shot.pour=ease(span(ratio,.36,.66));
  shot.bowl=ease(span(ratio,.59,.95));
  shot.tap=span(t,plan.lead,plan.lead+.68)
 }else if(plan.route==='B'){
  shot.deliver=ease(span(ratio,0,.37));
  shot.open=ease(span(ratio,.37,.69));
  shot.letter=ease(span(t,plan.last-.76,plan.last+.16));
  shot.stamp=span(t,plan.last+.24,plan.last+.82);
  shot.depart=ease(span(t,plan.end-.12,plan.total-.24))
 }else{
  shot.flare=span(t,0,.94);
  shot.wake=ease(span(t,.48,plan.total-.22));
  shot.turn=ease(span(t,1.34,plan.total-.48))
 }
 if(plan.route==='A')shot.action=ratio<.14?'数好鱼钱':ratio<.36?'把鱼钱交到年轻人手里':ratio<.66?'捞起面条':ratio<.95?'端上两碗鱼面':phase==='hold'?'灯下的两碗热面':'请年轻人坐下';
 if(plan.route==='B')shot.action=ratio<.37?'投递第一封信':ratio<.69?'收信人拆开信封':shot.letter<=0?'岛上的收信人读信':shot.stamp<=0?'接过回信':shot.stamp<1?'给回信盖邮戳':shot.depart===0?'鱼灯邮戳':'快船返航';
 if(plan.route==='C')shot.action=t<.6?'领航船拉响汽笛':t<1.94?'身后船只依次回应':shot.turn<.72?'海王和巨鱼护航':'船队排成人字形出港';
 return shot
}
// 字幕从当前句的起点续接。重读不再播放交钱、交信等前一拍的音效。
function start(plan,page,credits=false,ms){
 if(credits)return plan.total;
 if(Number.isSafeInteger(ms)&&ms>=0&&ms<plan.total*1000)return ms/1000;
 if(!Number.isSafeInteger(page)||page<0)return 0;
 return plan.labels[Math.min(page,plan.labels.length-1)].start
}
function sounds(plan,previous,now){
 return plan.sounds.filter(([t])=>previous<t&&t<=now).map(([,kind])=>kind)
}
const api={script,sample,start,sounds,span,ease};
if(typeof module!=='undefined')module.exports=api;else root.TideEpilogue=api
})(globalThis);
