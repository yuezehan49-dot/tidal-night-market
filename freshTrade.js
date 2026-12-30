/* 鲜箱挑货只保存这次开窗时的引用。不改鲜箱排列，交货前重新核对每尾的价格、身份与预留。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
const S=node?require('./signature'):root.TideSignature;
const B=node?require('./fishBook'):root.TideFishBook;
const F=node?require('./bonds'):root.TideBonds;
const filters=['可卖','非菜料','菜料','能送礼','将降价','已勾'];
const sorts=['先降价','高价先','低价先','按鱼种','新鲜先'];
const sum=(list,key)=>list.reduce((n,row)=>n+row[key],0);
const byAge=(a,b)=>a.item.at-b.item.at||a.item.cm-b.item.cm||a.order-b.order;
const sortBy=[
 (a,b)=>(a.left||Infinity)-(b.left||Infinity)||b.bonus-a.bonus||byAge(a,b),
 (a,b)=>b.total-a.total||byAge(a,b),
 (a,b)=>a.total-b.total||byAge(a,b),
 (a,b)=>a.item.id-b.item.id||byAge(a,b),
 (a,b)=>byAge(b,a)
];
function view(g,selected=[],filter=0,sort=0){
 const plan=S.plan(g),marked=new Set(selected),give=new Map();
 for(const i of [2,8,10]){
  if(!F.gifts(g,i)[1]?.enabled)continue;
  for(const x of F.presents(g,i)){
   if(!give.has(x))give.set(x,[]);
   give.get(x).push(i)
  }
 }
 const rows=plan.loose.map(item=>{
  const recipes=S.dishes.filter(d=>d.ids.includes(item.id));
  return {item,order:g.fishBook.box.indexOf(item),recipes,forWhom:give.get(item)||[],picked:marked.has(item),...B.price(g,item)}
 });
 const groups=[rows,rows.filter(r=>!r.recipes.length),rows.filter(r=>r.recipes.length),rows.filter(r=>r.forWhom.length),
   rows.filter(r=>r.left>0&&r.left<=3),rows.filter(r=>r.picked)];
 const picked=groups[5],newest=new Map();
 for(const r of rows)if(!newest.has(r.item.id)||byAge(newest.get(r.item.id),r)<0)newest.set(r.item.id,r);
 const extra=rows.filter(r=>newest.get(r.item.id)!==r).map(r=>r.item);
 const list=(groups[filter]||rows).slice().sort(sortBy[sort]||sortBy[0]);
 return {list,counts:groups.map(group=>group.length),picked,extra,amount:sum(picked,'total'),bonus:sum(picked,'bonus'),
   meal:picked.filter(r=>r.recipes.length).length,gifts:picked.filter(r=>r.forWhom.length).length,held:plan.kept}
}
function ticket(g,selected){
 if(!Array.isArray(selected)||!selected.length||selected.length>B.maxBox)return null;
 const v=view(g,selected);
 if(selected.length!==v.picked.length)return null;
 const lines=v.picked.map(r=>({item:r.item,id:r.item.id,at:r.item.at,cm:r.item.cm,order:r.order,total:r.total,bonus:r.bonus}));
 return {lines,time:B.now(g),size:g.fishBook.box.length,held:v.held,amount:v.amount,bonus:v.bonus,meal:v.meal,gifts:v.gifts}
}
function settle(g,offer){
 if(!offer||!Array.isArray(offer.lines)||!offer.lines.length||offer.lines.length>B.maxBox)return false;
 const selected=offer.lines.map(r=>r?.item);
 const check=ticket(g,selected);
 if(!check||['time','held','size','amount','bonus','meal','gifts'].some(k=>offer[k]!==check[k]))return false;
 if(check.lines.some((r,i)=>Object.keys(r).some(k=>r[k]!==offer.lines[i]?.[k])))return false;
 return B.sell(g,selected)
}
const api={filters,sorts,view,ticket,settle};
if(node)module.exports=api;else root.TideFreshTrade=api
})(globalThis);
