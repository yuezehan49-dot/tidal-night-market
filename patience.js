/* 营业倒计时只取灶台的有效游戏时间。预览和重播不向玩家账本计次。 */
((root)=>{
'use strict';
const cycle=typeof module!=='undefined'?require('./marketCycle'):root.TideMarketCycle;
const cap=3;
const limit=g=>120-15*(Math.min(5,Math.max(1,g.revival?.level||1))-1);
const crowd=g=>g.day%7===0?1.5:1;
const seats=g=>cycle.active(g)?cycle.forecast(g).seats:4*crowd(g);
// 第一项是排队建议，其他场次由玩家主动加减。库存不足时不展示空桌。
function offers(g,available){
 const n=Math.min(cycle.active(g)?seats(g):6,available);
 return n<2?[]:[...new Set([Math.min(seats(g),n),...(n>3?[3]:[]),n])]
}
const remaining=g=>Math.max(0,cap-(g.rush.incidents||0));
const active=(g,o)=>!!(g.served&&!o?.relaxed&&['stall','regular'].includes(o?.kind));
function assess(g,quality,seconds,burnt=false){
 const max=limit(g),late=seconds>=max;
 const reason=!burnt&&!late?'ok':!remaining(g)?'safe':burnt?'burnt':'late';
 const loss=reason==='late'&&quality>1?1:0;
 return {quality:quality-loss,seconds:Math.min(max,Math.floor(seconds)),max,reason,loss}
}
function commit(g,wait){
 if(!wait||(wait.reason!=='late'&&wait.reason!=='burnt')||!remaining(g))return false;
 g.rush.incidents=(g.rush.incidents||0)+1;
 return true
}
function note(w){
 if(!w)return '';
 const result=w.reason==='burnt'?'糊锅 · 口味加赏取消':w.reason==='late'?(w.loss?'超时 −1 星':'超时 · 保底 1 星'):w.reason==='safe'?'今日已达上限 · 免罚':'准时';
 return '耐心 '+w.seconds+' / '+w.max+' 秒 · '+result
}
const bar='<div class="guest-clock" hidden><span></span><i></i></div>';
function paint(el,limit,elapsed,burnt=false,safe=false){
 if(!el)return;
 const left=Math.max(0,Math.ceil(limit-elapsed));
 const key=!limit?'':left+'-'+limit+'-'+burnt+'-'+safe;
 if(el.dataset.wait===key)return;
 el.dataset.wait=key;el.hidden=!limit;
 if(!limit)return;
 el.classList.toggle('urgent',!safe&&(burnt||left<=15));
 el.firstChild.textContent=(safe?'免罚':burnt?'糊锅':!left?'超时':'耐心')+' '+left+'秒';
 el.lastChild.style.transform='scaleX('+(left/limit)+')'
}
const api={limit,cap,crowd,seats,offers,remaining,active,assess,commit,note,bar,paint};
if(typeof module!=='undefined')module.exports=api;else root.TidePatience=api
})(globalThis);
