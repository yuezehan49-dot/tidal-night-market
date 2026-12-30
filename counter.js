/* 隔壁面摊。先将熟客预约与鱼货委托合并，再按玩家选择一次结清。 */
((host)=>{
'use strict';
const ledger=typeof module!=='undefined'?require('./ledger.js'):host.TideLedger;
const V=typeof module!=='undefined'?require('./voyages.js'):host.TideVoyages;
const R=typeof module!=='undefined'?require('./regulars.js'):host.TideRegulars;
const Shoals=typeof module!=='undefined'?require('./shoals.js'):host.TideShoals;
// 备菜单只记录玩家点过的菜。鱼货未到也可登记，不会预扣现有库存。
const L=typeof module!=='undefined'?require('./living.js'):host.TideLiving;
function assignment(g,P,id,plain=false){
 if(!g.shop)return null;
 if(id==='A')return g.route&&L.isOpen(g,id)&&!L.paid(g,id)?L.menu(g,P,plain):null;
 if(!V.ids.includes(id)||V.status(g,id)!=='taken')return null;
 const job=V.entries[id];
 if(job.dish==null||!P.recipes(g)[job.dish])return null;
 return {dish:job.dish,client:job.client,plate:P.food[job.dish],fish:P.fishFor(g,job.dish,id)}
}
function readPrep(data,g,P){
 const bad=()=>{throw TypeError('备菜单与当前客单不符')};
 if(!data||typeof data!=='object'||Array.isArray(data))bad();
 const clean={};
 for(const [id,d] of Object.entries(data)){
  const q=assignment(g,P,id,true);
  if(!q||!d||typeof d!=='object'||Array.isArray(d))bad();
  const {fish,dish}=d;
  // 留煎鱼之后若补到图纸，仍把这一份旧单做完。下一轮排班再供应墨汁面。
  const earlier=id==='A'&&dish===0&&q.dish===2&&P.recipes(g)[0];
  if((dish!==q.dish&&!earlier)||!Number.isInteger(fish)||fish<0||fish>=4||dish>=1&&dish<=3&&fish!==dish)bad();
  clean[id]={dish,fish}
 }
 return clean
}
function reserve(g,P,id,fish){
 const q=assignment(g,P,id);
 if(!q)return false;
 if(fish===null){
  if(!g.prep?.[id])return false;
  delete g.prep[id];return true
 }
 if(!Number.isInteger(fish)||fish<0||fish>=4||q.dish>=1&&q.dish<=3&&fish!==q.dish||g.prep?.[id]?.fish===fish)return false;
 g.prep??={};g.prep[id]={dish:q.dish,fish};
 return true
}
function demand(g,except=''){
 const need=R.demand(g);
 if(except!=='rush')for(const q of g.rush?.queue||[])need[q.fish]++;
 for(const [id,d] of Object.entries(g.prep||{}))if(id!==except)need[d.fish]++;
 for(const [id,e] of Object.entries(g.jobs.events)){
  const q=V.entries[id];
  if(e.stage==='taken'&&q.fish!=null)need[q.fish]+=q.n
 }
 return need
}
function plan(g,preset){
 if(preset==='orders'){
  const need=demand(g);return g.stock.map((n,i)=>Math.max(0,n-need[i]))
 }
 if(preset==='each')return g.stock.map(n=>Math.max(0,n-1));
 return [0,0,0,0]
}
function quote(g,P,counts){
 if(g.sold<1||!Array.isArray(counts)||counts.length!==4)return null;
 const need=demand(g),keep=[],missing=[],value=[];
 let income=0,units=0;
 for(let i=0;i<4;i++){
  const n=counts[i];
  if(!Number.isInteger(n)||n<0||n>g.stock[i])return null;
  keep[i]=g.stock[i]-n;missing[i]=Math.max(0,need[i]-keep[i]);
  value[i]=n*P.price[i];units+=n;income+=value[i]
 }
 return {need,keep,missing,value,income,units}
}
// 整笔货先验算再落账，避免批量交货中途触及存档上限。
function canPay(g,q){
 return !!q&&Number.isSafeInteger(q.units)&&q.units>0&&Number.isSafeInteger(q.income)&&q.income>0&&
  g.sold+q.units<=999999999&&g.coins+q.income<=999999999&&g.revenue+q.income<=999999999
}
function ticket(g,P){
 if(g.sold<1||!P.total(g.stock))return null;
 const stock=g.stock.slice(),original=g.sold;let final=false;
 return counts=>{
  if(final||original!==g.sold||stock.some((n,i)=>g.stock[i]!==n))return null;
  const q=quote(g,P,counts);
  if(!canPay(g,q))return null;
  final=true;
  counts.forEach((n,i)=>ledger.move(g,'sold',i,n));ledger.cash(g,'sale',q.income);g.sold+=q.units;
  return q
 }
}
// 可选原料的菜默认用没有预订的鱼。玩家仍可以点名使用预留鱼，提醒在开火前出现。
function pantry(g,except=''){
 const need=demand(g,except),held=g.stock.map((n,i)=>Math.min(n,need[i]));
 const extra=g.stock.map((n,i)=>n-held[i]);
 return {need,held,extra}
}
function ingredient(g,dish,choice=-1,source=''){
 if(!Number.isInteger(dish)||dish<0||dish>5)return null;
 const own=g.prep?.[source];
 const {need,extra}=pantry(g,source);
 const fixed=dish>=1&&dish<=3;
 const spare=extra.findIndex(n=>n>0);
 const used=fixed?dish:Number.isInteger(choice)&&choice>=0&&choice<4&&g.stock[choice]>0?choice:own&&own.dish===dish?own.fish:spare>=0?spare:g.stock.findIndex(n=>n>0);
 const enough=used>=0&&g.stock[used]>0;
 return {fixed,used,enough,held:enough&&!extra[used],need:enough?need[used]:0}
}
function spent(g,orders,except=''){
 const {extra}=pantry(g,except),used=[0,0,0,0];
 for(const o of orders)used[o.fish]++;
 return used.map((n,i)=>Math.max(0,n-extra[i]))
}
// 一次只推荐一尾还在水中的鱼。先保证今天和已接委托，再按距离补明日预约。
// 在海里可以把当日一定会随船到港的鱼单列。岸上卖鱼和实际消费始终只看真库存。
function supplies(g,P,s,fish){
 const incoming=(g.period==='day'&&P.crewManifest(g))||[0,0,0,0];
 const later=[0,0,0,0];
 for(const q of R.list(g))if(!q.due)later[q.fish]++;
 const room=Math.max(0,s.capacity-P.total(s.bag));
 const items=demand(g).map((need,id)=>{
  const home=g.stock[id],bag=s.bag[id],crew=incoming[id],have=home+bag+crew;
  const due=Math.max(0,need-later[id]-have),left=Math.max(0,need-have);
  const {n,near,short}=Shoals.inspect(fish,id,s);
  const ref=room&&left&&!short?near:null;
  const distance=ref?Math.hypot(ref.x-s.x,ref.y-s.worldY):Infinity;
  return {id,need,home,bag,crew,due,left,n,short,ref,distance}
 });
 const todo=items.filter(a=>a.ref).sort((a,b)=>Number(!a.due)-Number(!b.due)||a.distance-b.distance||a.id-b.id);
 const count=key=>P.total(items.map(a=>a[key]));
 const need=count('need'),left=count('left'),due=count('due'),possible=Math.min(room,P.total(todo.map(a=>Math.min(a.n,a.left))));
 return {items,room,need,ready:need-left,left,due,possible,incoming:P.total(incoming),next:todo[0]||null}
}
// 码头合并同种鱼的需求。家中、睡前实际会交付的鱼和下一趟随船的鱼分别列账。
// 只预览，不调用换日或卸货。没有过夜的潮汐之心试用仍按当日收货条件算。
function pierPlan(g,P,later=false){
 const blank=()=>[0,0,0,0],guests=blank(),tomorrow=blank();
 for(const q of R.list(g))(q.due?guests:tomorrow)[q.fish]++;
 const resting=later&&P.crewManifest(g)||blank();
 const at=later?{...g,day:g.day+1,period:'day',crewAway:g.crewAuto}:g;
 const crew=later&&g.crewAuto&&g.crew?P.chooseCrew(g).fish:at.period==='day'&&P.crewManifest(at)||blank();
 const items=demand(g).map((need,id)=>{
  const due=guests[id],soon=tomorrow[id],jobs=need-due-soon,home=g.stock[id];
  const missing=Math.max(0,need-home),before=resting[id],arrival=crew[id];
  const left=Math.max(0,missing-before-arrival),immediate=Math.max(0,due+jobs+(later?soon:0)-home-before-arrival);
  const xp=Math.max(0,Shoals.threshold[id]-g.xp);
  return {id,need,due,soon,jobs,home,missing,before,arrival,left,immediate,xp}
 });
 const count=key=>P.total(items.map(q=>q[key]));
 const first=items.filter(q=>q.left&&!q.xp).sort((a,b)=>Number(!a.immediate)-Number(!b.immediate)||b.left-a.left||a.id-b.id)[0]||null;
 return {items,later:!!later,day:at.day,first,capacity:P.capacity(g),need:count('need'),due:count('due'),soon:count('soon'),jobs:count('jobs'),
  missing:count('missing'),before:count('before'),arrival:count('arrival'),left:count('left'),now:count('immediate'),
  guestsLeft:P.total(guests.map((n,i)=>Math.max(0,n-g.stock[i])))}
}
// 熟客单始终以现货为准。只说明补缺所需的船次，不拿明晚的货提前开火。
function dispatchNote(plan,id){
 const q=plan.items[id];
 if(!q?.missing||!q.before&&!q.arrival)return null;
 const terms=[];
 if(q.before)terms.push('睡前送 '+q.before);
 if(q.before<q.missing&&q.arrival)terms.push((plan.later?'明晚送 ':'黄昏送 ')+q.arrival);
 return {label:terms.join('、')+' 尾',covered:!q.left,short:q.left}
}
// 返港只报真正入库的数量。两份同鱼预约共用一尾时，先到的一桌占一尾。
function onLanding(g,P){
 const {need,held,extra}=pantry(g),requested=P.total(need);
 if(!requested)return null;
 const left=held.slice(),due=R.list(g).filter(q=>q.due),ready=[];
 for(const q of due)if(left[q.fish]>0){ready.push(q);left[q.fish]--}
 const kept=P.total(held),free=P.total(extra);
 return {requested,kept,free,held,missing:need.map((n,i)=>n-held[i]),due:due.length,ready}
}
const api={assignment,reserve,readPrep,onLanding,pierPlan,dispatchNote,supplies,plan,demand,quote,canPay,ticket,pantry,ingredient,spent};
if(typeof module!=='undefined')module.exports=api;else host.TideCounter=api
})(globalThis);
