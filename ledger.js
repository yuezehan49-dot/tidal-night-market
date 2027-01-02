/* 只记已完成的业务。流水按游戏内日期汇总，当前余额倒推日初余额，旧存档不补造交易。 */
((root)=>{
'use strict';
const shallow=typeof module!=='undefined'?require('./shallow.js'):root.TideShallow;
const income={games:'港湾小赛',seaFind:'海货与巧捕',streetGift:'港口小事',tourist:'游客加价',gratitude:'街坊感谢礼',signature:'招牌菜',streetTip:'夜市加赏',pearl:'海王珍珠',freshFish:'深潜鲜货',fishMedal:'图鉴奖金',sale:'隔壁收鱼',meal:'收费菜品',loyal:'熟客小费',rush:'双灶连单',job:'海图委托',daily:'今日差事',pack:'邻桌打包'};
const spend={chef:'厨师工钱',neighborGift:'街坊赠礼',workshop:'工作台',spices:'后院香料',deepSuit:'深潜装备',shop:'修一楼灶台',home:'修二楼屋顶',crew:'招募伙计',tank:'备用气瓶',bag:'加宽鱼篓',room:'二楼陈设',fittings:'摊位布置'};
const labels={...income,...spend},windowSize=7;
const cargo={sea:'自己捕捞',crew:'伙计送来',fromTank:'鱼缸取出',sold:'面摊卖出',cook:'下厨用鱼',job:'委托交鱼',toTank:'放入鱼缸'};
const gains=['sea','crew','fromTank'];
const counts=n=>Array(n).fill(0),sum=a=>a.reduce((s,n)=>s+n,0);
function blank(day){
 return {day,deepGift:0,deepUsed:0,special:counts(6),deepSold:0,deepIn:0,money:Object.fromEntries(Object.keys(labels).map(k=>[k,0])),
  fish:Object.fromEntries(Object.keys(cargo).map(k=>[k,counts(4)])),plates:counts(6),takings:counts(6),gifts:0,barter:0}
}
function open(g){
 const pages=g.ledger??=[];
 if(!pages.length||pages[0].day!==g.day){
  pages.unshift(blank(g.day));
  while(pages.length>windowSize||pages.at(-1).day<=g.day-windowSize)pages.pop()
 }
 return pages[0]
}
function cash(g,key,amount){
 if(!Object.hasOwn(labels,key)||!Number.isSafeInteger(amount)||amount<0)throw RangeError('无效的收支项');
 if(!amount)return;
 const out=Object.hasOwn(spend,key);
 if(out&&amount>g.coins)throw RangeError('本次支出超出余额');
 open(g).money[key]+=amount;
 g.coins+=out?-amount:amount;
 if(!out)g.revenue+=amount
}
function move(g,key,id,count=1){
 if(!Object.hasOwn(cargo,key)||!Number.isInteger(id)||id<0||id>3||!Number.isSafeInteger(count)||count<0)throw RangeError('无效的渔获变动');
 if(!count)return;
 const inbound=gains.includes(key);
 if(!inbound&&count>g.stock[id])throw RangeError('本次用鱼超出库存');
 open(g).fish[key][id]+=count;
 g.stock[id]+=inbound?count:-count
}
function serve(g,dish,used,amount,gift=false){
 const now=open(g);
 if(used!==null)move(g,'cook',used);
 if(gift)now.gifts++;
 else if(used===null)now.barter++;
 else{
  now.plates[dish]++;now.takings[dish]+=amount;
  cash(g,'meal',amount)
 }
}
function roll(g){if(g.ledger?.length)open(g)}
function delta(row,id){
 let n=0;
 for(const k of Object.keys(cargo))n+=row.fish[k][id]*(gains.includes(k)?1:-1);
 return n
}
function page(row,coins,stock){
 const gain=sum(Object.keys(income).map(k=>row.money[k]));
 const cost=sum(Object.keys(spend).map(k=>row.money[k]));
 const net=gain-cost,begin=coins-net;
 const before=stock.map((n,i)=>n-delta(row,i));
 const quantities=Object.fromEntries(Object.entries(row.fish).map(([k,v])=>[k,sum(v)]));
 const sold=sum(row.plates),served=sold+row.gifts+row.barter;
 const lead=row.plates.reduce((best,n,i)=>n>0&&(best<0||n>row.plates[best]||n===row.plates[best]&&row.takings[i]>row.takings[best])?i:best,-1);
 return {...row,begin,coins,stock,before,gain,cost,net,quantities,sold,served,lead}
}
function report(g){
 const dates=new Map((g.ledger||[]).map(e=>[e.day,e]));
 const history=[],first=Math.max(1,g.day-windowSize+1,Math.min(g.day,...dates.keys()));
 let coin=g.coins,stock=g.stock.slice();
 for(let d=g.day;d>=first;d--){
  const item=page(dates.get(d)||blank(d),coin,stock);
  history.push(item);coin=item.begin;stock=item.before
 }
 return history
}
// 红棚摊只显示家常与招牌菜钱，按同一口径打开「上菜」页。小费与游客加价另列。
function plateDays(g){
 return report(g).reverse().map(r=>({day:r.day,count:r.sold+r.deepUsed,total:r.money.meal+r.money.signature}))
}
function weekly(g){
 const history=report(g),row=blank(g.day);
 for(const d of history){
  for(const k of Object.keys(labels))row.money[k]+=d.money[k];
  for(const k of Object.keys(cargo))for(let i=0;i<4;i++)row.fish[k][i]+=d.fish[k][i];
  for(let i=0;i<6;i++){row.plates[i]+=d.plates[i];row.takings[i]+=d.takings[i];row.special[i]+=d.special[i]}
  row.deepGift+=d.deepGift;row.deepUsed+=d.deepUsed;row.gifts+=d.gifts;row.barter+=d.barter;row.deepIn+=d.deepIn;row.deepSold+=d.deepSold
 }
 return {...page(row,g.coins,g.stock.slice()),first:history.at(-1).day,history}
}
function read(src,g,prices){
 if(src==null)return null;
 const fail=()=>{throw new TypeError('夜市账本记录不完整')};
 const integer=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999;
 if(!Array.isArray(src)||src.length>windowSize||!src.length)fail();
 const vector=(v,n)=>{if(!Array.isArray(v)||v.length!==n||!v.every(integer))fail();return v.slice()};
 let previous=g.day+1;
 const rows=src.map(raw=>{
  if(!raw||!integer(raw.day)||!raw.day||raw.day>=previous||raw.day<=g.day-windowSize)fail();
  previous=raw.day;
  const row=blank(raw.day);
  for(const k of Object.keys(labels)){
   if(['games','chef','seaFind','streetGift','tourist','neighborGift','gratitude','workshop','spices','signature','streetTip','pearl','fittings','freshFish','fishMedal','deepSuit'].includes(k)&&!Object.hasOwn(raw.money||{},k))continue;
   if(!integer(raw.money?.[k]))fail();row.money[k]=raw.money[k]
  }
  for(const k of Object.keys(cargo))row.fish[k]=vector(raw.fish?.[k],4);
  for(const k of ['plates','takings'])row[k]=vector(raw[k],6);
  for(const k of ['gifts','barter']){if(!integer(raw[k])||raw[k]>1)fail();row[k]=raw[k]}
  for(const k of ['deepSold','deepIn','deepGift'])if(Object.hasOwn(raw,k)){
   if(!integer(raw[k])||k==='deepSold'&&raw[k]>row.money.freshFish)fail();
   row[k]=raw[k]
  }
  if(Object.hasOwn(raw,'deepUsed')||Object.hasOwn(raw,'special')){
   row.special=vector(raw.special,6);
   if(!integer(raw.deepUsed)||sum(row.special)!==raw.deepUsed||!!raw.deepUsed!==!!row.money.signature)fail();
   row.deepUsed=raw.deepUsed
  }else if(row.money.signature)fail();
  if(prices&&row.money.sale!==sum(row.fish.sold.map((n,i)=>n*prices[i])))fail();
  if(row.money.meal!==sum(row.takings)||sum(row.plates)+row.gifts!==sum(row.fish.cook))fail();
  if(row.plates.some((n,i)=>Boolean(n)!==Boolean(row.takings[i])))fail();
  return row
 });
 const history=report({...g,ledger:rows});
 if(history.some(item=>item.begin<0||item.before.some(n=>n<0))||
    sum(history.map(item=>item.gain))>g.revenue)fail();
 return rows
}
function matchesLanding(base,next,load,crew,extra=0){
 if(extra&&!next.ledger)return false;
 if(!base.ledger&&!next.ledger)return true;
 const check={day:base.day,stock:base.stock.slice(),ledger:base.ledger?JSON.parse(JSON.stringify(base.ledger)):null};
 load.forEach((n,i)=>move(check,'sea',i,n));
 if(extra)open(check).money.seaFind+=extra;
 if(crew)shallow.cargo(base).forEach((n,i)=>move(check,'crew',i,n));
 if(next.day!==base.day){check.day=next.day;roll(check)}
 return JSON.stringify(check.ledger)===JSON.stringify(next.ledger)
}
const api={matchesLanding,labels,cargo,gains,income,spend,windowSize,open,cash,move,serve,roll,delta,report,plateDays,weekly,read};
if(typeof module!=='undefined')module.exports=api;else root.TideLedger=api
})(globalThis);
