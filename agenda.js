/* 今日清单是委托、回信、预订和差事的只读视图。只列已经开放的内容。 */
((root)=>{
'use strict';
const V=typeof module!=='undefined'?require('./voyages'):root.TideVoyages;
const R=typeof module!=='undefined'?require('./regulars'):root.TideRegulars;
const L=typeof module!=='undefined'?require('./living'):root.TideLiving;
const Y=typeof module!=='undefined'?require('./revival'):root.TideRevival;
const C=typeof module!=='undefined'?require('./counter'):root.TideCounter;
const Meetings=typeof module!=='undefined'?require('./meetings'):root.TideMeetings;
const tabs={now:'待办',letters:'信箱',guests:'熟客',shifts:'差事',new:'新委托',meet:'见面'};
const size=4;
function list(g,P){
 const work=V.priority(g).map(id=>{
  const q=V.entries[id],stage=V.status(g,id);
  const [badge,verb]=({offer:['可接','听一听'],taken:['在办','去办'],ready:['可交','交委托'],done:['明早','等回信'],mail:['新信','拆信'],read:['已读','回顾']})[stage];
  const who=V.groups[q.group]+' · '+(V.sender(g,id)||q.client);
  const detail=stage==='read'?'第 '+g.jobs.events[id].day+' 天交付　'+q.options[g.jobs.events[id].pick].text:
   stage==='done'?'已交付，明早收到回信':stage==='mail'?'回信已到，随时可拆':V.routeHint(g,id,P);
  return {kind:'job',id,stage,icon:q.icon,title:q.title,who,detail,verb,badge}
 });
 const guests=R.list(g).map(q=>{
  const {client,id,fish,dish,due,stocked}=q;
  const detail=(client.fav==='light'?'清淡':'香辣')+' · '+P.fish[fish]+'　家里有 '+g.stock[fish]+' 尾';
  return {kind:'guest',id,stage:due?'due':'soon',title:P.food[dish],icon:'dish'+dish,
   who:client.name+' · 第 '+q.day+' 天约饭',detail,verb:!due?'看预约':stocked?'掌勺':'去备菜',badge:!due?'明晚':stocked?'候餐':'缺鱼'}
 });
 const shifts=L.routes.filter(k=>L.isOpen(g,k)).map(id=>{
  const paid=L.paid(g,id),meta=L.descriptions[id],stats=g.paper[id];
  const order=id==='A'?L.menu(g,P):null;
  const prize=paid?L.pay(id,stats.last):0;
  const item=order?C.ingredient(g,order.dish,-1,'A'):null;
  const target=order?(order.fav==='light'?'清淡':'香辣')+' · '+order.plate+'　'+(item.held?'只剩预订':item.enough?'有食材':'待备菜'):
    (id==='B'?'接住邮袋，开盾避礁':'展开拖网，清理废网')+'　4 '+meta.item+'起';
  // 重跑可刷新最高分，当天发放的报酬只看首次达标。
  const result=(id==='A'?'头盘 '+stats.last+' 星':'首趟达标 '+stats.last+' / 14 '+meta.item)+'　差事 +'+prize+' 枚';
  return {kind:'shift',id,stage:paid?'paid':'open',title:meta.name,icon:meta.icon,
   who:P.routes[id]+' · 已完成 '+stats.count+' 次',detail:paid?result:target,verb:paid?'看晚报':'查看',badge:paid?'已领':'当班',prize}
 });
 const select=(states)=>work.filter(it=>states.includes(it.stage));
 const now=[...select(['mail','ready']),...guests.filter(it=>it.stage==='due'),...select(['taken']),...shifts.filter(it=>it.stage==='open')];
 if(g.rush?.queue){
  const seats=g.rush.queue,used=g.stock.map(()=>0);
  let price=0;const served=Array(6).fill(0);
  for(const [i,{dish,fish}] of seats.entries()){used[fish]++;price+=P.menuPrice(g,dish,served[dish]++,i)}
  const missing=P.total(used.map((n,i)=>Math.max(0,n-g.stock[i])));
  const shared=P.total(C.spent(g,seats,'rush'));
  now.push({kind:'supper',id:'rush',stage:'planned',icon:'dish'+seats[0].dish,
   title:'双灶备货单 · '+seats.length+' 桌',who:'首桌 '+P.food[seats[0].dish]+' · '+P.fish[seats[0].fish],
   badge:missing?'缺 '+missing+' 尾':shared?'另有预订':'材料齐',verb:'看菜单',
   detail:'菜价 '+price+' 枚起 · 上桌扣料'})
 }
 const prep=Y.prepNote(g);
 if(prep){
  const {title,detail,icon,who}=prep;
  const badge=prep.soon?'节庆菜':prep.ready?'可上灶':prep.fishGap||prep.gap?'待备料':'已留料';
  now.unshift({kind:'signature',id:'prep',stage:'planned',title,detail,icon,who,badge,verb:'看备菜'})
 }
 const groups={now,letters:select(['mail','done','read']),guests,shifts,new:select(['offer']),meet:Meetings.list(g,P)};
 const pay=shifts.reduce((n,e)=>n+e.prize,0),paid=shifts.filter(e=>e.prize).length;
 const missing=C.demand(g).map((n,i)=>Math.max(0,n-g.stock[i]));
 const recorded=g.ledger?.find(p=>p.day===g.day)?.money.daily||0;
 const prior=Math.max(0,pay-recorded);
 return {groups,pay,paid,prior,missing,waiting:select(['done']).length,mail:select(['mail']).length}
}
function page(data,tab='now',index=0){
 if(!Object.hasOwn(tabs,tab))tab='now';
 const items=data.groups[tab],pages=Math.max(1,Math.ceil(items.length/size));
 const n=Number.isInteger(index)?Math.max(0,Math.min(index,pages-1)):0;
 return {tab,pages,n,rows:items.slice(size*n,size*(n+1))}
}
const api={tabs,size,list,page};
if(typeof module!=='undefined')module.exports=api;else root.TideAgenda=api
})(globalThis);
