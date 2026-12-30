/* 单灶只记原订单和手上的步骤。证物、食材、客人的要求和菜价都从当前旅程核对。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
const R=node?require('./regulars'):root.TideRegulars;
const V=node?require('./voyages'):root.TideVoyages;
const L=node?require('./living'):root.TideLiving;
const names={stall:'红棚摊',regular:'熟客单',job:'委托菜',daily:'晚市头盘',gift:'船工饭盒',roof:'折饭补屋'};
function read(raw,g,P){
 const bad=()=>{throw TypeError('料理台与这份客单不符')};
 if(!raw||!P||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==9)bad();
 const {kind,dish,fish,day,served,count,ref,source,relaxed}=raw;
 if(!Object.hasOwn(names,kind)||typeof kind!=='string'||typeof source!=='string'||typeof relaxed!=='boolean'||
    !g.shop||g.day!==day||served!==g.served||!Number.isInteger(dish)||!P.recipes(g)[dish]||count!==g.dishes[dish]||
    !Number.isInteger(fish)||fish<0||fish>3||dish>=1&&dish<=3&&dish!==fish||
    kind!=='roof'&&!g.stock[fish])bad();
 switch(kind){
  case 'stall':
   if(ref!==''||!['','recipe'].includes(source)||dish===5&&!g.said.includes('3.4'))bad();
   break;
  case 'regular':{
   const item=R.get(g,ref);
   if(!Number.isInteger(ref)||!item?.due||!item.stocked||item.dish!==dish||item.fish!==fish||
      !['book','pier','list','fish'].includes(source))bad();
   break
  }
  case 'job':
   if(!V.ids.includes(ref)||V.entries[ref].dish!==dish||V.status(g,ref)!=='taken'||
      g.prep?.[ref]&&g.prep[ref].fish!==fish||!['','list'].includes(source))bad();
   break;
  case 'daily':
   if(!L.isOpen(g,'A')||L.paid(g,'A')||ref!==g.paper.A.count||L.menu(g,P).dish!==dish||
      !['','list'].includes(source))bad();
   break;
  case 'gift':
   if(!g.served||g.gift||!g.family||g.heart||dish!==4||ref!==''||source!=='')bad();
   break;
  case 'roof':{
   const item=P.roofOrder(g);
   if(!item?.ready||item.n!==ref||fish!==0||dish!==0||source!=='')bad();
   break
  }
 }
 return {kind,dish,fish,day,served,count,ref,source,relaxed}
}
function make(g,P,dish,fish,{job='',gift=false,daily=false,booking=null,roof=false,back=false,relaxed=false}={}){
 let kind='stall',ref='',source='';
 if(roof){kind='roof';ref=P.roofOrder(g)?.n}
 else if(gift)kind='gift';
 else if(booking){
  kind='regular';ref=booking.id;
  source=booking.fromPier?'pier':booking.fromFish?'fish':booking.fromList?'list':'book'
 }else if(job||daily){
  kind=job?'job':'daily';ref=job||g.paper.A.count;if(back)source='list'
 }else if(back)source='recipe';
 return read({kind,dish,fish,day:g.day,served:g.served,count:g.dishes[dish],ref,source,relaxed},g,P)
}
function booking(g,q){
 if(q.kind!=='regular')return null;
 return {...R.get(g,q.ref),fromPier:q.source==='pier',fromList:q.source==='list',fromFish:q.source==='fish'}
}
const api={read,make,booking,name:q=>names[q.kind]};
if(node)module.exports=api;else root.TideSingleOrder=api
})(globalThis);
