/* 先看单灶的一张客单。选鱼和估价走正式厨房的规则，试做只读取客单。 */
((host)=>{
'use strict';
const C=typeof module==='undefined'?host.TideCounter:require('./counter');
const R=typeof module==='undefined'?host.TideRegulars:require('./regulars');
const P=typeof module==='undefined'?host.Port:require('./model');
const L=typeof module==='undefined'?host.TideLiving:require('./living');
const fixed=i=>i===1||i===2||i===3;
const sources=['给老摊主交两次鱼','自家摊位开张一次','取回沉船宝箱里的图纸','到浅海拜访海王','替船工父子捎话','自家摊位开张一次'];
function unlock(g,i){
 const [spot,,tip]=P.objective(g);
 if(i===0)return {spot,hint:tip};
 if(i===1||i===5)return {spot,hint:g.shop?'在自己的红棚下，先给一位客人做葱香煎鱼。':'先学会煎鱼，修好楼下灶台再招待第一位客人。'};
 if(i===2)return {spot:'chest',hint:'旧街约 20 米，沉船宝箱里藏着图纸。做面还要月光鱿，10 XP 可用鱼叉。'};
 if(i===3)return g.gift?{spot:'king',hint:'旧街约 10 米，找到海王后交谈。金灯鱼要 30 XP 解锁声波炮。'}:
  {spot,hint:'船工离港后，去旧街约 10 米的浅海拜访海王。'};
 if(g.route)return {spot:'shop',hint:'去红棚小摊，在菜牌下请船工父亲补教一次。'};
 if(g.family==='skip')return {spot,hint:'船已开走。散席后可在自家摊位请船工父亲补教。'};
 return {spot:g.served?'guest':spot,hint:'开张后去长凳帮父子捎句话。这个选择可跳过，散席后还能补学。'}
}
function card(g,i,selected=-1,source=''){
 if(!Number.isInteger(i)||i<0||i>=P.food.length)return null;
 const known=!!P.recipes(g)[i],free=!fixed(i),stock=C.pantry(g,source);
 const item=C.ingredient(g,i,-1,source);
 const fish=free&&Number.isInteger(selected)&&selected>=0&&selected<4?selected:item.used<0?0:item.used;
 const available=g.stock[fish]>0,held=available&&stock.extra[fish]===0;
 const guest=R.patrons[i===5?4:g.served%4];
 const top=P.dishQuote(g,i,3,true),low=P.dishQuote(g,i,1,false);
 return {i,name:P.food[i],known,source:i===4&&g.family==='skip'?'散席后找船工父亲补学':sources[i],
   link:!known?unlock(g,i):null,free,stock,fish,available,held,ready:known&&g.shop&&available,
   guest,top,low,raw:P.price[fish],margin:top.earned-P.price[fish]}
}
// 单灶菜牌与手记共用食谱。指定鱼已耗尽时，摊位会和正式掌勺一样改用其他余货。
function board(g,preferred=-1){
 const wanted=Number.isInteger(preferred)&&preferred>=0&&preferred<4&&g.stock[preferred]?preferred:-1;
 const current=C.ingredient(g,0,wanted).used;
 const dishes=P.food.map((_,i)=>card(g,i,wanted)).sort((a,b)=>Number(b.known)-Number(a.known));
 const guest=R.patrons[g.served%4],soup=P.recipes(g)[5]?R.patrons[4]:null;
 return {dishes,guest,soup,wanted,current,held:C.pantry(g).held}
}
function trial(g,i,selected,result){
 const v=card(g,i,selected);
 if(!v?.known||!result||![1,2,3].includes(result.quality)||!['light','spicy'].includes(result.taste))return null;
 const matched=result.taste===v.guest.fav;
 const bill=P.dishQuote(g,i,result.quality,matched);
 return {matched,bill,missed:v.top.earned-bill.earned}
}
// 头盘的口味按当日班表。火候决定菜价，失配另扣一颗当班星，最低一星。
function headline(g,selected=-1){
 if(!g.route||!L.isOpen(g,'A')||L.paid(g,'A'))return null;
 const {dish,client,role,fav,request,plate,omitHerbs}=L.menu(g,P);
 const v=card(g,dish,selected,'A');
 if(!v?.known)return null;
 const guest={name:client,role,id:role,fav,request,plate};
 if(omitHerbs){
  v.top=P.dishQuote(g,dish,3,true,false,true);
  v.low=P.dishQuote(g,dish,1,false,false,true)
 }
 const pays=[1,2,3].map(n=>L.pay('A',n));
 return {...v,guest,name:plate,omitHerbs,pays,minimum:v.low.earned+pays[0],maximum:v.top.earned+pays[2]}
}
function previewHeadline(g,selected,result){
 const v=headline(g,selected);
 if(!v||!result||![1,2,3].includes(result.quality)||!['light','spicy'].includes(result.taste))return null;
 const matched=result.taste===v.guest.fav;
 const bill=P.dishQuote(g,v.i,result.quality,matched,false,v.omitHerbs);
 const rating=L.scoreDish(result.quality,matched);
 const payment=L.pay('A',rating),total=bill.earned+payment;
 return {matched,bill,rating,payment,total,missed:v.maximum-total}
}
const api={card,board,trial,headline,previewHeadline};
if(typeof module!=='undefined')module.exports=api;else host.TideCookbook=api
})(globalThis);
