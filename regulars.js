/* 熟客簿。每人最多留一道预约，次日可做。可单灶或双灶履约，任务菜、折饭和散客不代签。 */
((root)=>{
'use strict';
const ledger=typeof module!=='undefined'?require('./ledger.js'):root.TideLedger;
const Y=typeof module!=='undefined'?require('./revival'):root.TideRevival;
const patrons=[
 {role:'girl',name:'食客',fav:'light',request:'少放辣，想尝尝鱼的鲜味。',fish:[1,0,2,3]},
 {role:'sailor',name:'船工',fav:'spicy',request:'多放辣！跑了一趟冷船。',fish:[0,2,1,3]},
 {role:'chef',name:'老摊主',fav:'light',request:'清淡些，先尝一口汤。',fish:[2,1,3,0]},
 {role:'neighbor',name:'街坊',fav:'spicy',request:'香辣的，照旧。',fish:[3,0,1,2]},
 {role:'aunt',name:'守灯人',fav:'spicy',request:'来点辣的，让我醒一宿！',fish:[0,1,3,2]}
];
const fresh=()=>patrons.map(()=>({visits:0,liked:0,repeats:0,tips:0,lastDay:0,lastDish:0,bonus:0,order:null}));
const valid=id=>Number.isInteger(id)&&id>=0&&id<patrons.length;
function canCatch(xp,i){return i===3?xp>=30:i===2?xp>=10:true}
function read(data,g){
 const fail=()=>{throw TypeError('熟客簿数据不完整')};
 const result=fresh(),natural=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999;
 if(!Array.isArray(data)||data.length!==result.length)fail();
 let total=0;
 for(let i=0;i<data.length;i++){
  const e=data[i];
  if(!e||typeof e!=='object'||Array.isArray(e))fail();
  for(const key of ['visits','liked','repeats','tips','lastDay','lastDish']){
   if(!natural(e[key]))fail();
   result[i][key]=e[key]
  }
  if(e.bonus!==undefined){if(!natural(e.bonus)||e.bonus>e.tips*(g.street?.tally?.[2]?.[0]?4:3))fail();result[i].bonus=e.bonus}
  total+=e.visits;
  if(e.liked>e.visits||e.repeats&&e.repeats>=e.visits||e.visits&&e.repeats>e.lastDay-1||
     e.lastDay>g.day||e.lastDish>5||e.tips>e.repeats*14||Boolean(e.visits)!==Boolean(e.lastDay))fail();
  if(e.order!==null){
   if(!e.order||!e.visits||Array.isArray(e.order))fail();
   const {day,dish,fish}=e.order;
   if(!natural(day)||day<2||day>e.lastDay+1||!natural(fish)||fish>3||!canCatch(g.xp,fish)||
      !natural(dish)||dish>5||dish>=1&&dish<=3&&fish!==dish||
      dish===2&&!g.chest||dish===3&&!g.king||dish===4&&!g.ginger&&(!g.family||g.family==='skip'))fail();
   result[i].order={day,dish,fish}
  }
 }
 if(total>g.served||total&&!g.shop)fail();
 return result
}
function get(g,id){
 if(!valid(id))return null;
 const card=g.regulars[id],q=card.order;
 if(!q)return null;
 return {...q,id,client:patrons[id],due:g.day>=q.day,stocked:g.stock[q.fish]>0}
}
function list(g){
 return patrons.map((_,i)=>get(g,i)).filter(Boolean).sort((a,b)=>a.day-b.day||a.id-b.id)
}
function demand(g){
 const counts=[0,0,0,0];
 for(const e of g.regulars)if(e.order)counts[e.order.fish]++;
 return counts
}
function forecast(g,P,id){
 const c=g.regulars[id],client=patrons[id];
 const i=client.fish.slice(c.repeats%4).concat(client.fish).find(n=>canCatch(g.xp,n));
 const menu=P.recipes(g);
 // 初次回头点晚霞鲷。深鱼已能捕而相应图纸未到手时，可用指定鱼做一道家常菜。
 const dish=i&&menu[i]?i:id===4&&menu[5]?5:id===1&&menu[4]?4:0;
 return {day:g.day+1,dish,fish:i}
}
function serve(g,P,id,dish,used,quality,taste,orderDay=0,burnt=false){
 if(!valid(id))return null;
 const c=g.regulars[id],guest=patrons[id],first=!g.served,request=get(g,id);
 if(orderDay&&(!request?.due||!request.stocked||orderDay!==request.day||request.dish!==dish||request.fish!==used))return null;
 const plate=P.serve(g,dish,used,quality,taste,guest.fav,false,false,burnt);
 if(!plate)return null;
 c.visits++;c.lastDish=dish;c.lastDay=g.day;
 if(plate.matched)c.liked++;
 let tip=0,loyalBase=0;
 if(orderDay){
  c.repeats++;c.order=null;
  if(plate.matched)tip=quality*3+Math.min(5,c.repeats);
  loyalBase=tip;c.tips+=tip;ledger.cash(g,'loyal',tip);
  const bonus=Y.extraTip(g,tip);c.bonus=(c.bonus||0)+bonus;tip+=bonus
 }
 let booked=null;
 if(!c.order&&(first||plate.matched&&quality>=2)){
  c.order=forecast(g,P,id);booked=get(g,id)
 }
 return {...plate,id,tip,loyalBase,booked,earned:plate.earned+tip}
}
const api={patrons,fresh,read,get,list,demand,forecast,serve};
if(typeof module!=='undefined')module.exports=api;else root.TideRegulars=api
})(globalThis);
