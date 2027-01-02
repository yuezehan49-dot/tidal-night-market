/* 双灶晚市。开火前就分配鱼货，出菜才扣料和收款，停在灶上的订单随时可撤。 */
((host)=>{
'use strict';
const Chef=typeof module!=='undefined'?require('./sousChef.js'):host.TideChef;
const cycle=typeof module!=='undefined'?require('./marketCycle'):host.TideMarketCycle;
const ledger=typeof module!=='undefined'?require('./ledger.js'):host.TideLedger;
const visitors=typeof module!=='undefined'?require('./visitors'):host.TideVisitors;
const revival=typeof module!=='undefined'?require('./revival'):host.TideRevival;
const regulars=typeof module!=='undefined'?require('./regulars.js'):host.TideRegulars;
const wait=typeof module!=='undefined'?require('./patience'):host.TidePatience;
const fresh=()=>({served:0,completed:0,gold:0,pairs:0,chain:0,tips:0,bonus:0});
function read(v,g,P){
 const book=fresh(),fail=()=>{throw TypeError('双灶晚市记录无效')};
 if(!v||typeof v!=='object'||Array.isArray(v))fail();
 for(const k of Object.keys(book)){
  if(k==='bonus'&&!Object.hasOwn(v,k))continue;
  if(!Number.isSafeInteger(v[k])||v[k]<0||v[k]>999999999)fail();
  book[k]=v[k]
 }
 const {served,completed,gold,pairs,chain,tips}=book;
 if(book.bonus>tips*(g.street?.tally?.[2]?.[0]?4:3)||served>g.served||completed*2>served||gold>served||pairs*2>gold||chain>Math.min(6,gold)||tips>gold*16||served&&!g.shop)fail();
 if(Object.hasOwn(v,'incidents')){
  if(!Number.isInteger(v.incidents)||v.incidents<1||v.incidents>wait.cap||v.incidents>=g.served)fail();
  book.incidents=v.incidents
 }
 if(Object.hasOwn(v,'menu')){
  if(!Array.isArray(v.menu)||v.menu.length<2||v.menu.length>6||!completed||v.menu.length>served||
   !Array.from(v.menu).every(i=>Number.isInteger(i)&&i>=0&&i<6))fail();
  const made=Array(6).fill(0);
  for(const id of v.menu)if(!Array.isArray(g.dishes)||++made[id]>g.dishes[id]||id===5&&!g.soup)fail();
  book.menu=v.menu.slice()
 }
 if(Object.hasOwn(v,'queue')){
  const listed=P&&Array.isArray(v.queue)&&v.queue.length&&schedule(g,P,v.queue);
  if(!listed)fail();
  book.queue=listed.orders.map(ticket)
 }
 return book
}
const patrons=[['girl','回头客'],['chef','老摊主'],['sailor','船工'],['neighbor','街坊'],['carpenter','木匠'],['father','老顾客']];
function stocked(g,pool){
 return g.shop&&g.served&&Array.isArray(pool)&&pool.length===4&&
  Array.from(pool).every((n,i)=>Number.isSafeInteger(n)&&n>=0&&n<=g.stock[i])
}
const guestAt=(g,j)=>(g.day*7+g.served+g.rush.completed*3+j*5)%patrons.length;
const ticket=({dish,fish,guest})=>({dish,fish,guest});
function order(g,j,dish,fish,guest=guestAt(g,j)){
 const [role,client]=patrons[guest];
 const fav=guest%2?'spicy':'light';
 return {id:j+1,dish,fish,role,client,fav,seconds:5.4+[.1,-.4,1.1,.4,-.7,0][dish]}
}
// 备货排菜与现货排菜分开。预订指定鱼种，即使库存为空也可先把食材写进备菜单。
function allowed(g,P,id,fish){
 return Number.isInteger(id)&&id>=0&&id<6&&!!P.recipes(g)[id]&&(id!==5||!!g.soup)&&
   Number.isInteger(fish)&&fish>=0&&fish<4&&(!(id>=1&&id<=3)||id===fish)
}
function schedule(g,P,seats=g.rush.queue||[]){
 if(!g.shop||!g.served||!Array.isArray(seats)||seats.length>6)return null;
 const used=[0,0,0,0],orders=[],reserved=new Set();
 for(const seat of seats){
  if(!seat||Array.isArray(seat))return null;
  if(seat.guest===undefined)continue;
  if(!Number.isInteger(seat.guest)||seat.guest<0||seat.guest>=patrons.length||reserved.has(seat.guest))return null;
  reserved.add(seat.guest)
 }
 let price=0,sale=0;
 for(const [i,q] of seats.entries()){
  if(!q||!allowed(g,P,q.dish,q.fish))return null;
  const {dish,fish}=q;
  used[fish]++;price+=P.menuPrice(g,dish,orders.filter(o=>o.dish===dish).length,i);sale+=P.price[fish];
  let guest=q.guest;
  if(guest===undefined){
   guest=guestAt(g,i);
   while(reserved.has(guest))guest=(guest+patrons.length-1)%patrons.length;
   reserved.add(guest)
  }
  orders.push({...order(g,i,dish,fish,guest),guest})
 }
 const missing=used.map((n,i)=>Math.max(0,n-g.stock[i]));
 return {price,sale,used,orders,missing,ready:orders.length>0&&!P.total(missing)}
}
function reserve(g,P,seats){
 const preview=schedule(g,P,seats);
 if(!preview||!Array.isArray(seats))return false;
 if(preview.orders.length)g.rush.queue=preview.orders.map(ticket);
 else delete g.rush.queue;
 return true
}
// 固定食材的菜先占位，剩余再按鱼价分给家常菜。即使先选家常菜，也能调整原料给后面的订单。
function compose(g,P,dishes,pool=g.stock){
 if(!stocked(g,pool)||!Array.isArray(dishes)||dishes.length>6)return null;
 const recipes=P.recipes(g),left=pool.slice(),used=[],missing=[0,0,0,0];
 let price=0;
 for(const [i,id] of dishes.entries()){
  if(!Number.isInteger(id)||id<0||id>=6||!recipes[id]||id===5&&!g.soup)return null;
  if(id>=1&&id<=3){used[i]=id;if(left[id])left[id]--;else missing[id]++}
  price+=P.menuPrice(g,id,dishes.slice(0,i).filter(d=>d===id).length,i)
 }
 let other=0;
 for(const i of dishes.keys()){
  if(used[i]!=null)continue;
  const k=left.findIndex(n=>n>0);
  if(k<0){other++;continue}
  used[i]=k;left[k]--
 }
 const ready=!other&&!P.total(missing);
 return {ready,left,price,other,missing,orders:ready?dishes.map((id,j)=>order(g,j,id,used[j])):[]}
}
function plan(g,P,count=wait.seats(g),pool=g.stock){
 if(!stocked(g,pool)||![2,3,4,5,6].includes(count))return [];
 const n=Math.min(P.total(pool),count,cycle.active(g)?wait.seats(g):6);
 if(n<2)return [];
 const seed=g.day*7+g.served+g.rush.completed*3;
 const menu=P.recipes(g),stock=pool.slice(),orders=[];
 for(let j=0;j<n;j++){
  const special=cycle.pick(g,stock,j);
  if(special){stock[special.fish]--;orders.push(order(g,j,special.dish,special.fish));continue}
  // 兼顾普通鱼和限定鱼种，未做过的怪味汤仍在普通摊位触发原剧情。
  const fish=stock.findIndex(x=>x>0);
  const specific=[0,1,2,3].filter(id=>id&&stock[id]&&menu[id]);
  const flexible=[0,...(menu[4]?[4]:[]),...(menu[5]&&g.soup?[5]:[])];
  const needsFish=specific.length&&(!stock[0]||j%2===0);
  const dish=needsFish?specific[(seed+j)%specific.length]:flexible[(seed+Math.floor(j/2))%flexible.length];
  const used=needsFish?dish:fish;
  stock[used]--;
  orders.push(order(g,j,dish,used))
 }
 return orders
}
// 熟客双灶只收今天已到期的实际预约。按下厨顺序扣掉预演库存，不会提前动家中的鱼。
function reservations(g,P,ids=null){
 if(!stocked(g,g.stock))return null;
 const list=regulars.list(g),due=list.filter(q=>q.due),left=g.stock.slice();
 const recipes=P.recipes(g),safe=q=>!!recipes[q.dish]&&(q.dish!==5||!!g.soup);
 if(ids!==null&&(!Array.isArray(ids)||ids.length>due.length||new Set(ids).size!==ids.length))return null;
 const seats=[],orders=[],used=left.map(()=>0);
 const queue=ids??due.map(q=>q.id);
 for(const id of queue){
  const q=due.find(o=>o.id===id);
  if(!q||!safe(q)||left[q.fish]<1){
   if(ids!==null)return null;
   continue
  }
  left[q.fish]--;used[q.fish]++;seats.push(id);
  const {role,name,fav}=q.client;
  orders.push({...order(g,orders.length,q.dish,q.fish),regular:q.id,when:q.day,role,client:name,fav})
 }
 const cards=due.map(q=>{
  const index=seats.indexOf(q.id),ready=safe(q);
  return {...q,index,ready,canAdd:index<0&&ready&&left[q.fish]>0}
 });
 return {seats,orders,used,left,cards,later:list.length-due.length,ready:orders.length>=2}
}
const greenAt=.54,greenEnd=.76,pairTime=1.6;
// 分段推进后，正好压线的热度可能差一个浮点尾数。只吸附到原有评分界线。
const heatAt=(elapsed,seconds)=>{
 const h=Math.min(1,elapsed/seconds);
 for(const k of [.12,.34,greenAt,greenEnd,.92])if(Math.abs(h-k)<1e-10)return k;
 return h
};
const quality=h=>h>=greenAt&&h<=greenEnd?3:h>=.34&&h<.92?2:1;
// 与评分、连桌和舒缓模式共用时标。仅提示，不代操作，不在倒计时结束时自动起锅。
function signals(state,k){
 const p=state.stoves[k];if(!p)return null;
 const h=p.heat,clock=state.pace;
 if(p.assist){
  const untilDone=Math.max(0,(p.opened+p.assist.seconds-state.time)*clock);
  const last=state.receipts.at(-1),pair=last?.good&&!last.paired&&last.pot!==k&&p.assist.quality===3?(pairTime+last.at-state.time)*clock:0;
  return {stage:'working',matched:true,untilDone,pair:pair>0&&pair>=untilDone?pair:0}
 }
 const stage=p.stage==='cold'?'cold':h<greenAt?'warm':h<=greenEnd?'ready':'late';
 const untilGreen=Math.max(0,(greenAt-h)*p.order.seconds*clock);
 const untilLate=Math.max(0,(greenEnd-h)*p.order.seconds*clock);
 const prev=state.receipts.at(-1);
 const pair=prev?.good&&!prev.paired&&prev.pot!==k&&stage!=='late'?Math.max(0,(pairTime+prev.at-state.time)*clock):0;
 return {stage,matched:p.order.fav===p.taste,untilGreen,untilLate,pair:pair>=untilGreen?pair:0}
}
function create(g,P,{count=wait.seats(g),pressure=true,relaxed=false,pool=g.stock,dishes=null,seats=null,scheduled=false,tour=null}={}){
 const custom=dishes!==null,regular=seats!==null;
 if(tour!==null){
  if(regular||custom||scheduled||pool!==g.stock)return null;
  const items=visitors.tickets(g,P,tour);if(!items?.length)return null;
  const orders=items.map((t,i)=>({...order(g,i,t.dish,t.fish),...t}));
  return service(g,P,orders,{custom:false,regular:false,scheduled:false,relaxed,pressure,tour:true})
 }
 if(regular&&(custom||pool!==g.stock||!Array.isArray(seats)))return null;
 if(scheduled&&(regular||custom||pool!==g.stock))return null;
 const scheduledMenu=scheduled?schedule(g,P):null;
 if(scheduled&&!scheduledMenu?.ready)return null;
 const orders=scheduled?scheduledMenu.orders:regular?reservations(g,P,seats)?.orders:custom?compose(g,P,dishes,pool)?.orders:plan(g,P,count,pool);
 if(!orders||orders.length<(scheduled?1:2))return null;
 return service(g,P,orders,{custom,regular,scheduled,relaxed,pressure})
}
// 练习只接收订单副本。在单独的灶台备齐原料，沿用实战的火候、连桌与换单规则。
function practice(P,tickets,relaxed=false){
 if(!Array.isArray(tickets)||!tickets.length||tickets.length>6)return null;
 const temp=Object.assign(P.newGame(),{shop:true,sold:2,served:1,chest:true,king:true,ginger:true,soup:'light'});
 const orders=[];
 for(const t of tickets){
  if(!t||!allowed(temp,P,t.dish,t.fish)||!['light','spicy'].includes(t.fav)||!Number.isInteger(t.id)||t.id<1||t.id>6||
     orders.some(o=>o.id===t.id)||order(temp,0,t.dish,t.fish).seconds!==t.seconds)return null;
  orders.push({...t});temp.stock[t.fish]++
 }
 return service(temp,P,orders,{custom:false,regular:false,scheduled:false,trial:true,relaxed})
}
const burnt=(s,p)=>!!s.limit&&!p?.assist&&p?.stage==='hot'&&s.time-p.opened>=p.order.seconds+1;
function setTime(state,time){
 state.time=time;
 for(const stove of state.stoves){
  if(!stove||stove.stage!=='hot')continue;
  stove.heat=heatAt(time-stove.opened,stove.assist?.seconds||stove.order.seconds)
 }
}
// 已核对过的桌次只恢复左、右锅。结过账的客人已经离开备货单，不能再按数组下标找余单。
function resume(g,P,state){
 if(!state||state.closed||state.trial)return null;
 state.paused=!state.ended;
 return service(g,P,state.orders,state,state)
}
function service(g,P,orders,{custom,regular,scheduled,trial=false,relaxed,tour=false,pressure=false},saved=null){
 const slots=scheduled?orders.map(o=>g.rush.queue?.find(q=>q.guest===o.guest)):null;
 const state=saved||{pressure,limit:pressure&&!relaxed?wait.limit(g):0,free:!wait.remaining(g),crowd:wait.crowd(g),orders,custom,regular,scheduled,trial,tour,loyal:0,pace:relaxed?1.5:1,stoves:[],receipts:[],next:0,time:0,paused:false,closed:false,ended:false,chain:0,best:0,earned:0,tips:0,pairs:0};
 // 本轮连做只记在两口灶各自的内存里。重开时仅恢复已确认开火的客单，后续派工重新选择。
 const repeat=[null,null];
 const repeating=k=>repeat[k]||null;
 function stopRepeat(k){
  if(!active()||!repeat[k])return false;
  repeat[k]=null;return true
 }
 const prep=k=>{
  const i=state.next++;
  state.stoves[k]=orders[i]?{order:orders[i],since:state.time,taste:'light',stage:'cold',heat:0,opened:0}:null
 };
 if(!saved){prep(0);prep(1)}
 const active=()=>!state.ended&&!state.closed&&!state.paused;
 function pause(value){
  if(state.ended||state.closed)return false;
  state.paused=!!value;return true
 }
 // 按上桌时间推进，包括本帧内连做接下的下一份。左右灶同刻完成时仍由左灶先接新桌。
 function update(dt){
  if(!active()||!Number.isFinite(dt)||dt<=0)return;
  const end=state.time+dt/state.pace;
  let paid;
  for(let n=0;n<orders.length;n++){
   let next=-1,when=Infinity;
   for(let k=0;k<2;k++){
    const p=state.stoves[k];
    if(p?.assist&&p.opened+p.assist.seconds<when){next=k;when=p.opened+p.assist.seconds}
   }
   if(next<0||when>end+1e-10)break;
   setTime(state,when);
   const bill=use(next);
   if(!bill)break;
   (paid??=[]).push(bill)
  }
  if(!state.ended)setTime(state,Math.max(state.time,end));
  return paid
 }
 function offer(k){
  const stove=state.stoves[k];
  if(trial||!stove||stove.stage!=='cold'||!Chef.qualified(g,stove.order.dish))return null;
  const job=Chef.quote(g,stove.order.dish,'hire');
  return {job,short:Math.max(0,job.fee-g.coins),occupied:state.stoves.some(p=>p?.assist?.mode==='hire')}
 }
 function delegate(k,mode,again=false){
  if(!active()||![0,1].includes(k))return null;
  const choice=offer(k),p=state.stoves[k];
  if(!choice||mode==='hire'&&choice.occupied)return null;
  const work=Chef.start(g,p.order.dish,mode);
  if(!work||tour&&!visitors.active(g,p.order))return null;
  // 同一帧也能先派人、再手动起另一锅。记下此时已出多少桌，读档才能复原先后。
  repeat[k]=again===true&&state.next<orders.length?mode:null;
  work.startRow=state.receipts.length;
  p.taste=p.order.fav;p.opened=state.time;p.assist=work;p.stage='hot';
  return {type:'started',order:p.order,assist:work}
 }
 function season(k){
  const stove=state.stoves[k];
  if(!active()||![0,1].includes(k)||!stove||stove.assist)return false;
  stove.taste=stove.taste==='light'?'spicy':'light';
  return true
 }
 function use(k){
  const stove=state.stoves[k];
  if(!active()||![0,1].includes(k)||!stove)return null;
  const o=stove.order;
  if(tour&&!visitors.active(g,o))return null;
  if(stove.stage==='cold'){
   stove.stage='hot';stove.opened=state.time;
   return {type:'started',order:o}
  }
  if(stove.heat<.12||stove.assist&&Math.abs(state.time-stove.opened-stove.assist.seconds)>1e-8)return null;
  const raw=stove.assist?.quality??quality(stove.heat);
  const effect=state.limit?wait.assess(g,raw,state.time-stove.since,burnt(state,stove)):null;
  const q=effect?.quality??raw,spoiled=effect?.reason==='burnt';
  const reserved=scheduled?g.rush.queue?.indexOf(slots[o.id-1]):-1;
  if(scheduled&&!(reserved>=0))return null;
  // 熟客赏钱已计入这份菜的实收。连桌小费另记，不能再加一次赏钱。
  const result=Chef.finish(g,stove.assist,()=>regular?regulars.serve(g,P,o.regular,o.dish,o.fish,q,stove.taste,o.when,spoiled):P.serve(g,o.dish,o.fish,q,stove.taste,o.fav,false,false,spoiled),true);
  if(!result)return null;
  if(effect){wait.commit(g,effect);state.free=!wait.remaining(g);result.wait=effect}
  if(scheduled){
   g.rush.queue.splice(reserved,1);
   if(!g.rush.queue.length)delete g.rush.queue
  }
  const {tip:loyal=0,...meal}=result;
  const good=q===3&&meal.matched,prev=state.receipts.at(-1);
  state.chain=good?state.chain+1:0;
  state.best=Math.max(state.chain,state.best);
  const pair=Boolean(good&&prev?.good&&!prev.paired&&prev.pot!==k&&state.time-prev.at<=pairTime+1e-10);
  const baseTip=Math.min(5,state.chain)*2+(pair?6:0),tip=baseTip+(!trial?revival.extraTip(g,baseTip):0);
  if(pair){prev.paired=true;state.pairs++;g.rush.pairs++}
  const bill={type:'served',order:o,pot:k,at:state.time,opened:stove.opened,heat:stove.heat,tip,baseTip,loyal,good,pair,paired:pair,...meal};
  if(tour){bill.bonus=visitors.mark(g,bill);bill.earned+=bill.bonus}
  // quality 始终表示压线火候，wait.quality 是实际记入账本和口碑的星级。
  bill.quality=raw;
  if(bill.assist)bill.assist.startRow=stove.assist.startRow;
  if(bill.assist?.fee)state.fees=(state.fees||0)+bill.assist.fee;
  state.receipts.push(bill);state.earned+=tip+bill.earned;state.tips+=tip;state.loyal+=loyal;
  ledger.cash(g,'rush',baseTip);
  const book=g.rush;
  book.served++;book.tips+=baseTip;book.bonus=(book.bonus||0)+tip-baseTip;book.chain=Math.max(book.chain,state.best);
  if(good)book.gold++;
  prep(k);
  // 每份都重查菜品熟练度、工钱、现金与厨师占用。遇到未熟练菜品、缺钱或没有下一桌即停。
  if(repeat[k]&&!delegate(k,repeat[k],true))repeat[k]=null;
  if(state.next>=orders.length)repeat.fill(null);
  if(state.receipts.length===orders.length){
   state.ended=true;
   if(orders.length>=2){
    book.completed++;
    if(custom||scheduled)book.menu=orders.map(item=>item.dish)
   }
  }
  return bill
 }
 function close(){state.closed=true;repeat.fill(null)}
 return {state,pause,update,season,use,close,offer,delegate,repeating,stopRepeat}
}
const rating=m=>m.wait?.quality??m.quality;
const api={rating,burnt,resume,setTime,practice,greenAt,greenEnd,fresh,read,plan,compose,reservations,quality,create,signals,pairTime,allowed,schedule,reserve};
if(typeof module!=='undefined')module.exports=api;else host.TideRush=api
})(globalThis);
