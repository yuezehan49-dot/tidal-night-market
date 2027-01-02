/* 每四晚一批，批内两晚随机取一晚。由开张时记下的种子决定，读档、关菜单不会再抽。 */
((root)=>{
'use strict';
const entries=[
 {id:'weather',title:'天气突变',icon:'net',choices:[
  {name:'撑起雨棚',traffic:-1,price:-2},
  {name:'转做外带',traffic:-2,price:5}
 ]},
 {id:'critic',title:'美食家暗访',icon:'dish0',choices:[
  {name:'照常出餐',traffic:1,price:4},
  {name:'冲刺好评',traffic:2,price:12,perfect:true}
 ]},
 {id:'trouble',title:'醉汉闹事',icon:'bowl',choices:[
  {name:'请他离席',traffic:-2,price:-1},
  {name:'送茶安抚',traffic:-1,price:-5}
 ]}
];
const range=3;
function draw(seed,n){
 let x=seed^Math.imul(n+73,0x9e3779b1);
 x=Math.imul(x^(x>>>16),0x21f0aaad);
 return (x^(x>>>15))>>>0
}
function night(g,day=g.day){
 if(!g.tide||!g.shop||!g.served)return null;
 const {seed,start}=g.tide,n=day-start-3;
 if(n<0)return null;
 const block=Math.floor(n/4);
 if(n%4!==(draw(seed,block)&1))return null;
 // 每三批覆盖三种事件；每轮随机交换第二、三批，跨轮不重复。
 const index=block%3,step=(draw(seed^501,Math.floor(block/3))&1)+1;
 return entries[(seed%3+index*step)%3]
}
function effect(g){
 const n=g.tide?.reply;
 return n===0||n===1?night(g)?.choices[n]||null:null
}
function paid(g){
 return g.ledger?.[0]?.day===g.day?g.ledger[0].plates.reduce((sum,n)=>sum+n,0):0
}
const remaining=g=>effect(g)?Math.max(0,range-paid(g)):0;
function pending(g){
 if(g.tide?.reply!==undefined||paid(g)||g.passage?.step==='singleStove'||g.passage?.step==='doubleStove')return null;
 const q=night(g);
 return q?{...q,day:g.day}:null
}
function respond(g,ticket,choice){
 const e=pending(g);
 if(!e||e.day!==ticket?.day||e.id!==ticket?.id||![0,1].includes(choice))return false;
 g.tide.reply=choice;
 return true
}
function amount(g,slot=0,quality=0,matched=false){
 const r=effect(g);
 if(!r||paid(g)+slot>=range||r.perfect&&(quality!==3||!matched))return 0;
 return r.price
}
function rain(g){return g.period!=='day'&&!!effect(g)&&night(g).id==='weather'}
const api={entries,range,night,effect,paid,remaining,pending,respond,amount,rain};
if(typeof module!=='undefined')module.exports=api;else root.TideNight=api
})(globalThis);
