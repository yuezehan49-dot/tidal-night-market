/* 每种香料各有一个加工罐。下料只动未预留部分，节庆菜在实际成交时自动用一份。 */
((root)=>{
'use strict';
const S=typeof module!=='undefined'?require('./signature'):root.TideSignature;
const recipes=[
 {name:'葱油',days:1,dish:3,price:12},
 {name:'腌姜',days:2,dish:4,price:18},
 {name:'辣椒酱',days:2,dish:4,price:20}
];
const fresh=()=>recipes.map(()=>({day:0,stock:0,used:0}));
const good=i=>Number.isInteger(i)&&i>=0&&i<recipes.length;
const spent=v=>v?2*(v.stock+v.used+Number(!!v.day)):0;
function read(g,raw){
 const fail=()=>{throw TypeError('加工罐与后院原料不符')};
 const r=g.revival;
 if(!r.start||!Array.isArray(raw)||raw.length!==3)fail();
 return recipes.map((q,i)=>{
  const v=raw[i];
  if(!v||Array.isArray(v)||Object.keys(v).length!==3||![v.day,v.stock,v.used].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=999999999))fail();
  if(v.day&&(v.day<r.start||v.day>g.day)||v.used>r.made[q.dish]||
   (v.stock+v.used)*q.days>(v.day||g.day)-r.start||v.used&&r.last[q.dish]<r.start+q.days)fail();
  return {day:v.day,stock:v.stock,used:v.used}
 })
}
function info(g,i){
 if(!good(i))return null;
 const r=g.revival,q=recipes[i],slot=r.preserves?.[i]||fresh()[i];
 const free=S.plan(g).free[i],due=slot.day&&slot.day+q.days;
 const left=Math.max(0,due-g.day),ready=!!due&&!left;
 return {...q,i,herb:S.crops[i].short,free,stock:slot.stock,due,left,ready,can:!!r.start&&!due&&free>=2}
}
function start(g,i){
 if(!info(g,i)?.can)return false;
 const r=g.revival;
 r.preserves??=fresh();r.stock[i]-=2;r.preserves[i].day=g.day;return true
}
function collect(g,i){
 if(!info(g,i)?.ready)return false;
 const v=g.revival.preserves[i];v.stock++;v.day=0;return true
}
function topping(g,dish){
 const r=g.revival,d=S.dishes[dish];
 if(!r?.preserves||!d?.fest||g.day%d.fest!==0||r.lanterns!==g.day)return null;
 const ids=recipes.flatMap((v,i)=>v.dish===dish&&r.preserves[i].stock?[i]:[]);
 if(!ids.length)return null;
 return {ids,price:ids.reduce((n,i)=>n+recipes[i].price,0),name:ids.map(i=>recipes[i].name).join('、')}
}
function use(g,topping){
 for(const i of topping.ids){
  const v=g.revival.preserves[i];v.stock--;v.used++
 }
}
const api={info,recipes,read,spent,start,collect,topping,use};
if(typeof module!=='undefined')module.exports=api;else root.TidePreserves=api
})(globalThis);
