/* 每日效果和长期记录。由游戏里的天数推进，离线时不依赖设备时间。 */
((root)=>{
'use strict';
const ledger=typeof module!=='undefined'?require('./ledger.js'):root.TideLedger;
const books=typeof module!=='undefined'?require('./gazette.js'):root.TideGazette;
const actors=typeof module!=='undefined'?require('./acts.js'):root.TideActs;
const sailing=()=>typeof module!=='undefined'?require('./channel.js'):root.TideChannel;
const routes=['A','B','C'];
const descriptions={
 A:{name:'晚市头盘',icon:'dish0',item:'道',act:'掌勺',title:'红棚晚市'},
 B:{name:'邮灯快船',icon:'turtle',item:'袋',act:'送信',title:'海上邮路'},
 C:{name:'珊瑚湾巡航',icon:'anchor',item:'件',act:'清湾',title:'净海船队'}
};
function fresh(){
 return Object.fromEntries(routes.map(k=>[k,{day:0,count:0,collected:0,best:0,stars:0,last:0,record:0}]))
}
const scoreLimit=k=>k==='A'?3:14;
function read(data,day,endings){
 const bad=()=>{throw TypeError('晚报进度不正确')};
 const value=fresh();
 for(const k of routes){
  const src=data?.[k];if(!src||Array.isArray(src))bad();
  for(const key in value[k]){
   if(!Number.isSafeInteger(src[key])||src[key]<0||src[key]>1e9)bad();
   value[k][key]=src[key]
  }
  const r=value[k];
  if(r.day>day||r.count>r.day||r.best>scoreLimit(k)||r.last>r.best||r.record>r.best||r.record<r.last)bad();
  if(r.collected>r.count*scoreLimit(k)||r.collected<r.last||r.stars>r.count*3||r.stars<r.count)bad();
  if(!r.count&&(r.day||r.record||r.best)||r.count&&(!r.last||!endings?.includes(k)))bad();
  if(Object.hasOwn(src,'chart'))r.chart=sailing().openChart(k,r.day,r.last,src.chart).log
 }
 return value
}
const isOpen=(g,k)=>routes.includes(k)&&!!g.endings.includes(k);
const paid=(g,k)=>isOpen(g,k)&&g.paper[k].day===g.day;
const newsId=(k,i)=>k+(1+i%6);
function news(g,k){
 if(!isOpen(g,k))return [];
 const r=g.paper[k];
 return Array.from({length:Math.min(r.count,6)},(_,i)=>books[newsId(k,r.count-i-1)])
}
// 只给已赚得的近六期配上演出编号。第七期起题材轮换，期号继续累加。
function issue(g,k,offset=0){
 if(!isOpen(g,k)||!Number.isInteger(offset)||offset<0||offset>=Math.min(g.paper[k].count,6))return null;
 const n=g.paper[k].count-offset,key=newsId(k,n-1);
 return {n,key,article:books[key]}
}
function pages(g,k,offset=0){
 const page=issue(g,k,offset);
 if(!page)return [];
 return page.article.lines.map(([who,text],i)=>[who,text,'晚报'+page.key,i,page.n])
}
function menu(g,P,plain=false){
 // 晚市日常只使用已解锁的食谱，缺宝箱图纸也能每天开张。
 const idx=g.paper.A.count%6;
 const dish=[1,3,0,0,5,2][idx];
 const recipe=!plain&&g.prep?.A?g.prep.A.dish:P.recipes(g)[dish]?dish:0;
 const spicy=[false,false,true,false,true,true][idx];
 // 甲线第三期的客人当场交代不要葱。额外配料留到下一单。
 const omitHerbs=idx===2,client=['食客','老摊主','食客','木匠','守灯人','老摊主'][idx];
 return {dish:recipe,plate:omitHerbs?'免葱煎鱼':P.food[recipe],omitHerbs,fish:P.fishFor(g,recipe,'A'),client,
  request:omitHerbs?'晚市头盘，香辣，不放葱。':spicy?'晚市头盘，我要香辣的。':'晚市头盘，清淡点。',fav:spicy?'spicy':'light',role:actors.roles[client]}
}
function stars(k,amount){
 if(!routes.includes(k)||!Number.isInteger(amount)||amount<1||amount>scoreLimit(k))return 0;
 return k==='A'?amount:amount>=12?3:amount>=8?2:amount>=4?1:0
}
function pay(k,amount){
 const rating=stars(k,amount);
 return rating?(k==='A'?8:20)+rating*(k==='A'?5:12):0
}
function lastChart(g,k){
 const r=g.paper?.[k];
 if(!isOpen(g,k)||!r?.chart||k==='A')return null;
 return sailing().openChart(k,r.day,r.last,r.chart)
}
function finish(g,k,amount,voyage=null){
 if(!isOpen(g,k))return null;
 const rating=stars(k,amount);if(!rating)return null;
 const r=g.paper[k],record=amount>r.best;
 const chart=voyage&&!paid(g,k)?sailing().saveChart(voyage,k,g.day,amount):null;
 r.best=Math.max(r.best,amount);
 if(paid(g,k)){r.record=Math.max(r.record,amount);return {rating,record,payment:0,article:null}}
 r.record=r.last=amount;r.day=g.day;
 if(chart)r.chart=chart;else delete r.chart;
 if(k==='A'&&g.prep)delete g.prep.A;
 const article=books[newsId(k,r.count)];
 r.count++;r.collected+=amount;r.stars+=rating;
 const payment=pay(k,amount);
 ledger.cash(g,'daily',payment);
 // 按实际回收到岸的件数累计，试玩重跑不会反复入账。
 if(k==='C')g.clean+=amount;
 return {rating,record,payment,article}
}
function scoreDish(quality,matched){
 if(![1,2,3].includes(quality))return 0;
 return Math.max(1,quality-(matched?0:1))
}
const api={descriptions,routes,fresh,read,isOpen,paid,menu,stars,pay,lastChart,finish,news,issue,pages,scoreDish};
if(typeof module!=='undefined')module.exports=api;else root.TideLiving=api
})(globalThis);

