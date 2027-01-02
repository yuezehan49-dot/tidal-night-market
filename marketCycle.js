/* 预报、备料、散客排菜和小票只读同一份经营日历。计划不占用鱼、不预收钱。 */
((root)=>{
'use strict';
const night=typeof module!=='undefined'?require('./nightEvents'):root.TideNight;
const rates=[
 {name:'薄利',coins:-4,traffic:2},
 {name:'平价',coins:0,traffic:0},
 {name:'精选',coins:12,traffic:-2}
];
const layers=['3–8 米','8–13 米','17–22 米','29–34 米'];
const valid=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const object=o=>o&&typeof o==='object'&&!Array.isArray(o);
const allowed=(g,P,id)=>valid(id,0,5)&&!!P.recipes(g)[id]&&(id!==5||!!g.soup);
const active=g=>!!g.tide&&g.day>=g.tide.start;
const candidates=(g,P)=>[0,1,2,3,4,5].filter(i=>allowed(g,P,i));
const plates=g=>g.ledger?.[0]?.day===g.day?g.ledger[0].plates:null;
const sum=nums=>nums?.reduce((a,b)=>a+b,0)||0;
const locked=g=>sum(plates(g))>0||['singleStove','doubleStove'].includes(g.passage?.step);
function mix(v){
 v=Math.imul(v^(v>>>16),0x7feb352d);
 v=Math.imul(v^(v>>>15),0x846ca68b);
 return (v^(v>>>16))>>>0
}
// 在开张后首次进入港口时建立日历。老版正在烹饪的存档先按原价结清。
function begin(g){
 if(g.tide||!g.shop||!g.served||['singleStove','doubleStove'].includes(g.passage?.step))return false;
 g.tide={start:g.day,seed:mix(g.day*137+g.firstFish*17+g.visits*31+g.xp*7+g.served)};
 return true
}
function read(raw,g,P){
 const fail=()=>{throw new TypeError('潮汐日历数据与当前营业日不符')};
 if(!object(raw)||!g.shop||!g.served||!valid(raw.start,1,g.day)||!valid(raw.seed,0,0xffffffff))fail();
 const out={start:raw.start,seed:raw.seed};
 for(const [key,day] of [['today',g.day],['next',g.day+1]]){
  if(!Object.hasOwn(raw,key))continue;
  const p=raw[key];
  if(!object(p)||Object.keys(p).length!==4||p.day!==day||!allowed(g,P,p.dish)||!valid(p.rate,0,2)||!valid(p.qty,1,6))fail();
  out[key]={day,dish:p.dish,rate:p.rate,qty:p.qty}
 }
 if(Object.hasOwn(raw,'reply')){
  if(!valid(raw.reply,0,1)||!night.night({...g,tide:out}))fail();
  out.reply=raw.reply
 }
 if(Object.keys(raw).length!==Object.keys(out).length)fail();
 return out
}
function roll(g){
 if(!g.tide)return;
 const t=g.tide;delete t.today;delete t.reply;
 if(t.next?.day===g.day)t.today=t.next;
 delete t.next
}
function intended(g,day=g.day){
 const t=g.tide;
 return t?.today?.day===day?t.today:t?.next?.day===day?t.next:null
}
function plan(g,P,day,p){
 if(!active(g)||![g.day,g.day+1].includes(day)||day===g.day&&locked(g))return false;
 const key=day===g.day?'today':'next';
 if(p===null){delete g.tide[key];return true}
 if(!object(p)||p.day!==day||!allowed(g,P,p.dish)||!valid(p.rate,0,2)||!valid(p.qty,1,6))return false;
 g.tide[key]={day,dish:p.dish,rate:p.rate,qty:p.qty};
 return true
}
const signed=n=>(n>0?'+':'')+n;
function forecast(g,day=g.day,selected=intended(g,day)){
 const seed=g.tide?.seed||0;
 const roll=mix(day+seed);
 const fish=(day+(seed%4)+2*Math.floor(day/5))%4;
 const moon=day%7===0,base=moon?6:3+roll%3;
 const p=selected?.day===day&&valid(selected.rate,0,2)?selected:null;
 const popular=!!p&&p.dish===fish;
 const change=day===g.day?night.effect(g)?.traffic||0:0;
 const traffic=(p?rates[p.rate].traffic:0)+change;
 const seats=Math.min(6,Math.max(2,base+traffic));
 const target=p?Math.min(p.qty,seats):0;
 const delta=p?rates[p.rate].coins+(popular?6:0):0;
 return {day,moon,fish,layer:layers[fish],base,seats,traffic,popular,delta,target}
}
function shoals(g){
 if(!active(g))return [];
 const {fish}=forecast(g),y=[128,232,420,672][fish];
 return [[fish,139,y],[fish,305,y+47],[fish,492,y+90]]
}
// 用已经入账的盘数扣除今日推广份额。取消、试做和读档重演没有额外消耗。
function left(g,dish,offset=0){
 const p=intended(g);
 if(!p||p.dish!==dish)return 0;
 return Math.max(0,forecast(g).target-(plates(g)?.[dish]||0)-offset)
}
function adjust(g,dish,pricing,offset=0,slot=0,quality=0,matched=false){
 if(!active(g)||!valid(dish,0,5))return pricing;
 const tide=left(g,dish,offset)?forecast(g).delta:0;
 const event=night.amount(g,slot,quality,matched);
 if(!tide&&!event)return pricing;
 return {...pricing,...(tide?{tide}:{}),...(event?{event}:{}),total:pricing.total+tide+event}
}
function prep(g,p,stock){
 const needs=p.dish>=1&&p.dish<=3?p.dish:-1;
 const report=forecast(g,p.day,p);
 const took=p.day===g.day?plates(g)?.[p.dish]||0:0;
 const remaining=Math.max(0,report.target-took);
 const free=needs<0?sum(stock):stock[needs];
 return {...report,needs,took,remaining,free,missing:Math.max(0,remaining-free)}
}
function pick(g,stock,index){
 const p=intended(g);
 if(!p||!left(g,p.dish,index))return null;
 const id=p.dish,used=id>=1&&id<=3?id:stock.findIndex(n=>n>0);
 return stock[used]?{dish:id,fish:used}:null
}
// 先补足同种鱼的欠单，才算主打可用库存。任意鱼优先找旧单缺口最少的可捕鱼种。
function shopping(g,p,pantry,rank){
 const {need,held,extra}=pantry,q=prep(g,p,extra);
 const debt=need.map((n,i)=>Math.max(0,n-held[i]));
 const targetFish=q.needs>=0?q.needs:[0,1,2,3].filter(i=>i<=rank)
  .sort((a,b)=>debt[a]-debt[b]||Number(b===q.fish)-Number(a===q.fish))[0];
 const owed=q.missing?debt[targetFish]:0;
 return {...q,targetFish,canCatch:targetFish<=rank,owed,catchCount:q.missing+owed}
}
// 海图只读取已经确定的当晚计划。鱼篓与返港时到货的伙计鱼一起试算，不写入库存。
function atSea(g,P,pantry,s){
 const p=intended(g);
 if(!active(g)||!p||!s?.bag)return null;
 const crew=g.period==='day'?P.crewManifest(g):null;
 const view={...g,xp:s.xp,stock:g.stock.map((n,i)=>n+s.bag[i]+(crew?.[i]||0))};
 const goal=shopping(view,p,pantry(view),s.rank);
 if(!goal.remaining)return null;
 return {dish:p.dish,id:goal.targetFish,missing:goal.catchCount,locked:!goal.canCatch}
}
// 使用当天或过夜副本的真实菜单算法。每档先试排现货，再假设按单留够鱼、只补齐主打缺口。
// 每份基础菜钱取第一次上桌的相同计价路径，按同菜前序份数扣减推广名额，不含操作表现及工钱。
function compare(g,P,p,pantry,arrange){
 if(!active(g)||!p||p.day!==g.day||!allowed(g,P,p.dish)||!valid(p.qty,1,6)||!valid(p.rate,0,2))return null;
 const lock=locked(g),stored=intended(g);
 if(lock&&(!stored||['rate','qty','dish'].some(k=>stored[k]!==p[k])))return null;
 const {extra}=pantry,rank=P.rank(g.xp);
 const choices=rates.map((rate,k)=>{
  if(lock&&k!==p.rate)return null;
  const draft={...p,rate:k},view={...g,tide:{...g.tide,today:draft}};
  const q=shopping(view,draft,pantry,rank),target=q.targetFish;
  function schedule(added){
   const pool=extra.slice(),stock=g.stock.slice();
   if(added){pool[target]+=q.missing;stock[target]+=q.catchCount}
   const preview={...view,stock};
   const done=[0,0,0,0,0,0],rows=(arrange?.(preview,P,6,pool)||[]).map((o,slot)=>{
    const offset=done[o.dish]++,main=o.dish===p.dish&&offset<q.remaining;
    return {dish:o.dish,fish:o.fish,main,price:P.menuPrice(preview,o.dish,offset,slot)}
   });
   const count=rows.length,base=sum(rows.map(row=>row.price)),featured=rows.filter(row=>row.main).length;
   return {rows,count,base,featured}
  }
  const current=schedule(false),filled=q.missing?schedule(true):current;
  return {rate:k,unit:P.menuPrice(view,p.dish),...q,current,filled}
 });
 return {choices,picked:choices[p.rate],fullQty:choices[p.rate].seats,
  stockQty:Math.min(choices[p.rate].seats,choices[p.rate].free)}
}
const api={compare,shopping,atSea,begin,active,read,roll,plan,locked,intended,candidates,forecast,shoals,left,adjust,prep,pick,rates,signed};
if(typeof module!=='undefined')module.exports=api;else root.TideMarketCycle=api
})(globalThis);
