/* 今日清单的见面页。只比较本日白天和夜市，真正到场重新检查原小剧场和人物线的条件。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
const N=node?require('./neighbors'):root.TideNeighbors;
const F=node?require('./bonds'):root.TideBonds;
const S=node?require('./street'):root.TideStreet;
const E=node?require('./coast'):root.TideCoast;
const C=node?require('./counter'):root.TideCounter;
const where={chef:'隔壁面摊',house:'老屋门口',dive:'栈桥边',ship:'东边船坞',shop:'红棚摊前'};
const icons={king:'king',turtle:'turtle',keeper:'lamp',cat:'fish0',case:'book'};
// 不复制整本相册。判断能否碰见阿涛只需要本日是否卸货与累计尾数。
function evening(g,P){
 const fish=g.period==='day'&&P.crewManifest(g);
 const later={...g,period:'night'};
 if(fish){later.crewCount+=P.total(fish);later.crewLast=g.day;later.crewAway=false}
 return {later,fish:fish||null}
}
function list(g,P){
 if(g.sold<2)return [];
 const now=N.available(g),{later}=evening(g,P);
 const night=N.available(later),last=N.farewell(g,'rest');
 const rows=[];
 function short(id,stage){
  const [spot,who,when,title,icon]=N.notes[id],sea=stage==='sea',wait=stage==='later',dawn=sea&&E.overnight(g);
  const dayEnd=!wait&&!sea&&!night.includes(id);
  const badge=sea?dawn?'明早下海':'旧街下潜':wait?'夜市可见':dayEnd?stage==='last'?'白天限定':'白天可见':stage==='last'?'过夜错过':'现在可见';
  const detail=sea?'到附近再点「聊聊」或按 K':wait?'可先捕鱼，返港再见':id==='3A'?'出海、送饭或目送船离港前':id==='3B'?'今晚核对管线前见老罗':when;
  rows.push({kind:'scene',id,stage,title,icon,who:who+' · '+(sea?when.split('·').pop().trim():where[spot]),
   badge,detail,verb:sea?'看水路':wait?'看时辰':'去见面'})
 }
 for(const id of now)if(last.includes(id))short(id,'last');
 for(const id of now)if(!last.includes(id))short(id,'here');
 for(const id of night)if(!now.includes(id))short(id,'later');
 const q=S.offer(g);
 if(q&&!q.done)rows.push({kind:'street',id:q.id,stage:q.ready?'last':'later',title:q.title,icon:'lamp',
  who:q.site+' · 港口小事',badge:q.ready?'过夜换场':'入夜可见',detail:'今天只结一次，先看再决定',verb:'看小事'});
 for(const id of N.available(g,'sea'))short(id,'sea');
 const at=F.available(g);
 for(const id of new Set([...at,...F.available(later)])){
  const wait=!at.includes(id),j=F.jobs[id],m=F.goal(wait?later:g,id);
  rows.push({kind:'bond',id,stage:wait?'later':'quest',title:j.name+' · 第 '+(m.step+1)+' 幕',
   who:m.label,icon:icons[id],badge:wait?'入夜可见':'人物支线',detail:m.detail||j.item,verb:wait?'看时辰':'看支线'})
 }
 const roof=P.roofOrder(g);
 if(roof?.ready)rows.push({kind:'roof',id:'home',stage:'meal',title:'老食客 · 折饭券',icon:'dish0',
  who:'第 '+(roof.n+1)+' 顿 · 葱香煎鱼',badge:'今天可做',detail:'客人自带食材，错过也能续',verb:'看餐券'});
 return rows
}
function headline(g,rows){
 const later=rows.filter(x=>x.stage==='later').length,sea=rows.filter(x=>x.stage==='sea').length;
 return [({day:'白昼',dusk:'黄昏',night:'夜市'})[g.period]+' · '+(N.weather(g)||'晴'),'现在可去 '+(rows.length-later-sea)+' 处','入夜再见 '+later+' 处','旧街水下 '+sea+' 处']
}
function preview(g,P,row){
 const item=list(g,P).find(it=>it.kind===row.kind&&it.id===row.id);
 if(!item||item.stage!=='later'||!['scene','bond'].includes(item.kind))return null;
 const {later,fish}=evening(g,P);
 const early=N.available(g).filter(k=>!N.offer(later,k));
 return {day:g.day,period:g.period,item,fish,early}
}
function wait(g,P,plan){
 if(!plan||plan.day!==g.day||plan.period!==g.period)return null;
 const check=preview(g,P,plan.item);
 if(!check||String(check.early)!==String(plan.early)||String(check.fish)!==String(plan.fish))return null;
 const delivery=P.evening(g,'night');
 return {delivery,item:check.item}
}
// 长凳的三次选择分别可能消耗白天、跨到明早、让船工离港。
// 查看时保留原时辰和货舱。饭盒页始终允许和阿海聊姜。
function bench(g,P,remind=true){
 if(!g.served||g.gift||g.heart)return null;
 const phase=g.family?'lunch':g.period==='day'?'wait':'talk';
 const info={day:g.day,period:g.period,phase,now:[],tonight:[],fish:null};
 const here=N.available(g);
 if(phase==='wait'){
  const {later,fish}=evening(g,P);
  info.fish=fish;
  if(remind){
   const night=N.available(later);
   info.now=here.filter(k=>!night.includes(k));
   info.tonight=night.filter(k=>!here.includes(k))
  }
 }else if(phase==='talk'){
  if(remind)info.now=[...(here.includes('3C')?['3C']:[]),...N.farewell(g,'rest')]
 }else info.now=['3A','2A','3C'].filter(k=>(remind||k==='3A')&&here.includes(k));
 return info
}
function waitBench(g,P,plan,remind=true){
 if(plan?.phase!=='wait'||plan.day!==g.day||plan.period!==g.period)return null;
 const now=bench(g,P,remind);
 if(now?.phase!=='wait'||['now','tonight','fish'].some(k=>String(plan[k])!==String(now[k])))return null;
 return {delivery:P.evening(g,'night')}
}
// 饭盒送出才消耗一尾，选鱼和读现有预订都不修改库存。
function lunchBox(g,P,preferred=-1){
 if(!g.served||!g.family||g.gift||g.heart||!P.recipes(g)[4])return null;
 const {need,held,extra}=C.pantry(g),{used,enough,held:risk}=C.ingredient(g,4,preferred);
 const chosen=Number.isInteger(preferred)&&preferred===used&&enough?used:-1;
 const left=enough?g.stock[used]-1:0;
 const free=P.total(extra),tip=!enough?'需要任意鱼一尾。补到鱼后可从返航页回长凳。':
  (chosen<0?'自动选鱼':'自己选鱼')+' · '+P.fish[used]+'　'+(risk?'已预订，送出后还差 '+(need[used]-left)+' 尾。':
  '送后剩 '+left+' 尾'+(need[used]?'，够留 '+need[used]+' 尾给订单。':'。'));
 return {used,chosen,enough,left,free,risk,tip,need,held,extra,overnight:E.overnight(g)}
}
// 按已经算入黄昏送货的库存，找一尾带回去就能做饭的活鱼。
// 每种都欠货时，先补差额最小的那一种，同样缺货再比游程。
function lunchTarget(box,s,fish){
 if(!box||box.free)return null;
 let ref=null,best=Infinity,owed=Infinity;
 for(const f of fish){
  if(f.caught||f.id>s.rank||f.id<0||f.id>=box.need.length)continue;
  const short=box.need[f.id]-box.held[f.id],distance=Math.hypot(f.x-s.x,f.y-s.worldY);
  if(short<owed||short===owed&&distance<best){ref=f;owed=short;best=distance}
 }
 return ref
}
const api={list,headline,preview,wait,bench,waitBench,lunchBox,lunchTarget};
if(node)module.exports=api;else root.TideMeetings=api
})(globalThis);
