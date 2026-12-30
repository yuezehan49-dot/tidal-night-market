/* 可选备菜。预览按整张备菜单重算缺口，只有确认后才真正改动安排。 */
((root)=>{
'use strict';
const P=typeof module==='undefined'?root.Port:require('./model');
const C=typeof module==='undefined'?root.TideCounter:require('./counter');
const V=typeof module==='undefined'?root.TideVoyages:require('./voyages');
const F=typeof module==='undefined'?root.TideShoals:require('./shoals');
const R=typeof module==='undefined'?root.TideRegulars:require('./regulars');
const H=typeof module==='undefined'?root.TideRush:require('./rush');
const validFish=i=>Number.isInteger(i)&&i>=0&&i<4;
function arrange(g,id,selected=-1,later=false){
 const q=C.assignment(g,P,id);
 if(!q)return null;
 const fixed=q.dish>=1&&q.dish<=3;
 const saved=g.prep?.[id]?.fish??-1;
 const selectedFish=fixed?q.dish:validFish(selected)?selected:validFish(q.fish)?q.fish:0;
 const need=C.demand(g,id);
 const options=need.map((other,fish)=>{
  const allowed=!fixed||fish===q.dish;
  const home=g.stock[fish],available=Math.max(0,home-other);
  return {fish,allowed,home,other,available,saved:fish===saved,short:Math.max(0,F.threshold[fish]-g.xp)}
 });
 const test={...g,prep:{...g.prep,[id]:{fish:selectedFish,dish:q.dish}}};
 const plan=C.pierPlan(test,P,later);
 const next=plan.items[selectedFish];
 return {...q,id,title:id==='A'?'晚市头盘':V.entries[id].title,fish:selectedFish,saved,options,fixed,
   plan,next,change:selectedFish!==saved,ready:next.missing===0}
}
function saved(g){
 return Object.keys(g.prep||{}).map(id=>{
  const q=C.assignment(g,P,id);
  if(!q)return null;
  const fish=g.prep[id].fish;
  const missing=Math.max(0,C.demand(g)[fish]-g.stock[fish]);
  return {id,fish,plate:q.plate,client:q.client,dish:q.dish,missing,title:id==='A'?'晚市头盘':V.entries[id].title}
 }).filter(Boolean)
}
// 风险只算本次将卖掉的预留鱼。已有缺口不妨碍无关鱼货出售。
function sale(g,id,custom){
 if(!g.sold)return null;
 let qty;
 if(id===-3)qty=custom;
 else if(id===-2){
  const split=P.splitSale(g);if(!split)return null;
  qty=g.stock.slice();qty[split.id]--
 }else if(id===-1)qty=g.stock.slice();
 else if(validFish(id))qty=g.stock.map((n,i)=>+(i===id));
 else return null;
 const bill=C.quote(g,P,qty);
 if(!bill?.units)return null;
 const {extra}=C.pantry(g);
 const safe=qty.map((n,i)=>Math.min(n,extra[i]));
 const risk=qty.map((n,i)=>n-safe[i]);
 return {bill,qty:qty.slice(),risk,loss:P.total(risk),safe,alternative:C.quote(g,P,safe)}
}
// 只列已经登记的需求。散客的点菜预览和还没留鱼的委托不纳入；到店和可做分开看。
function fishOrders(g,fish,later=false){
 if(!validFish(fish))return null;
 const plan=C.pierPlan(g,P,later),item=plan.items[fish],orders=[],tomorrow=[];
 const {extra}=C.pantry(g),rush=H.schedule(g,P);
 const taste=value=>value==='spicy'?'香辣':'清淡';
 const single=item.home>0,need=item.need;
 for(const q of R.list(g))if(q.fish===fish){
  const e={kind:'regular',id:q.id,n:1,day:q.day,icon:'dish'+q.dish,client:q.client.name,
   title:'熟客 · '+q.client.name,detail:P.food[q.dish]+' · '+taste(q.client.fav)+' · '+(q.due?'第 '+q.day+' 天起':'明晚'),
   ready:single&&q.due,due:q.due};
  (q.due?orders:tomorrow).push(e)
 }
 for(const id of V.ids){
  const job=V.entries[id];
  if(g.jobs.events[id]?.stage!=='taken'||job.fish!==fish)continue;
  orders.push({kind:'cargo',id,n:job.n,icon:job.icon,client:job.client,title:'交鱼 · '+job.client,
   detail:job.title+' · 酬金 '+job.fee+' 枚',due:true,ready:job.n<=item.home})
 }
 for(const entry of saved(g))if(entry.fish===fish){
  const {id,dish,plate,client}=entry,daily=id==='A',fixed=dish>=1&&dish<=3;
  const spare=fixed?-1:extra.findIndex((n,i)=>n>0&&i!==fish);
  orders.push({kind:'prep',id,n:1,icon:'dish'+dish,client,title:(daily?'头盘':'委托')+' · '+client,
   detail:plate+' · '+(daily?'晚市头盘':entry.title),ready:single,due:true,fixed,spare})
 }
 for(const q of rush?.orders||[])if(q.fish===fish){
  orders.push({kind:'rush',id:q.id,n:1,icon:'dish'+q.dish,client:q.client,title:'双灶 · 第 '+q.id+' 桌',
   detail:q.client+' · '+P.food[q.dish]+' · '+taste(q.fav),due:true,ready:rush.ready})
 }
 orders.push(...tomorrow);
 const boat=C.dispatchNote(plan,fish);
 return {...item,orders,boat,later:plan.later,day:plan.day,extra:extra[fish],
  conflict:item.missing>0&&orders.length>=2,waiting:item.soon,now:need-item.soon}
}
// 一单可能整批交两尾。核算其他单时先扣掉它自己的需求，原有的缺口不再算作新增消耗。
function shared(g,fish,kind,id){
 const view=fishOrders(g,fish);
 if(!view?.conflict||!['regular','cargo','prep'].includes(kind))return null;
 const own=view.orders.find(o=>o.kind===kind&&o.id===id);
 if(!own?.ready)return null;
 const rest=view.orders.filter(o=>o!==own),left=view.home-own.n,others=view.need-own.n;
 return {own,rest,left,others,home:view.home,missing:Math.max(0,others-left)}
}
// 正式上菜会从白天进入夜市，交整鱼和送饭不会。只有当日靠岸的实数可计入这次余量。
function balance(g,fish,take,other,supper=false){
 if(!validFish(fish)||!Number.isSafeInteger(take)||take<1||take>g.stock[fish]||!Number.isSafeInteger(other)||other<0)return null;
 const left=g.stock[fish]-take,incoming=supper&&g.period==='day'?P.crewManifest(g)?.[fish]||0:0;
 return {left,incoming,remaining:left+incoming,missing:Math.max(0,other-left-incoming)}
}
const api={arrange,saved,sale,fishOrders,shared,balance};
if(typeof module!=='undefined')module.exports=api;else root.TideProvision=api
})(globalThis);

