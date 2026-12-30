/* 二楼由原本的安家选项开放。陈设、鱼缸、收葱互不占据关键道具。 */
((root)=>{
'use strict';
const ledger=typeof module!=='undefined'?require('./ledger.js'):root.TideLedger;
const catalogue={
 cat:{title:'阿葱',price:0,icon:'bowl',x:77,y:254,tagY:198,desc:'给楼下的小橘猫留个窝。每天可以摸摸它。'},
 green:{title:'搪瓷葱盆',price:18,icon:'dish0',x:207,y:243,tagY:185,desc:'每天剪一把，收费做菜多赚 5 枚。修齐两层后免费种上，也可提前育苗。'},
 tank:{title:'窗边鱼缸',price:54,icon:'fish0',x:405,y:227,tagY:151,desc:'每种鱼各养一尾，随时都能放回家里的鱼篓。'},
 rug:{title:'织花地毯',price:26,icon:'shell',x:246,y:303,tagY:293,desc:'给地板铺块软垫，三种花色可以随时更换。'},
 frame:{title:'老照片',price:12,icon:'lamp',x:147,y:149,tagY:103,desc:'把相册里三个人的合影放回床头。'},
 mail:{title:'小信箱',price:24,icon:'book',x:475,y:161,tagY:101,desc:'有信时会升起小红旗。在家就能拆信、查看委托。'}
};
const ids=Object.keys(catalogue);
const fresh=()=>({owned:[],fish:[],picture:'',photo:null,portrait:null,rug:0,herbs:0,cut:0,petDay:0,petCount:0,seen:[]});
const owned=(g,k)=>ids.includes(k)&&g.room.owned.includes(k);
function read(value,day,home){
 const bad=()=>{throw TypeError('二楼物件不完整')};
 if(!value||typeof value!=='object')bad();
 const r=fresh();
 if(value.picture!==undefined){
  if(typeof value.picture!=='string'||value.picture.length>16)bad();
  r.picture=value.picture
 }
 for(const k of ['owned','fish','seen']){
  const list=value[k];
  if(!Array.isArray(list)||new Set(list).size!==list.length||!list.every(v=>k==='fish'?[0,1,2,3].includes(v):k==='owned'?ids.includes(v):['upstairs',...ids].includes(v)))bad();
  if(list.length&&!home)bad();r[k]=list.slice()
 }
 for(const k of ['rug','herbs','cut','petDay','petCount']){
  const n=value[k];if(!Number.isSafeInteger(n)||n<0)bad();r[k]=n
 }
 if(r.rug>2||r.herbs>3||r.cut>day||r.petDay>day||r.petCount>r.petDay)bad();
 if((r.fish.length&&!r.owned.includes('tank'))||(r.rug&&!r.owned.includes('rug'))||((r.cut||r.herbs)&&!r.owned.includes('green'))||(r.petDay&&!r.owned.includes('cat')))bad();
 return r
}
function finishHome(g){
 if(!g.home||!g.shop||owned(g,'green'))return false;
 g.room.owned.push('green');return true
}
function buy(g,key){
 if(!g.home||!ids.includes(key)||owned(g,key)||g.coins<catalogue[key].price)return false;
 ledger.cash(g,'room',catalogue[key].price);g.room.owned.push(key);return true
}
function mark(g,key){
 if(!g.home||g.room.seen.includes(key)||key!=='upstairs'&&!owned(g,key))return false;
 g.room.seen.push(key);return true
}
function fish(g,id,moveIn){
 if(!g.home||!owned(g,'tank')||![0,1,2,3].includes(id))return false;
 const a=g.room.fish,index=a.indexOf(id);
 if(moveIn===true&&index===-1&&g.stock[id]>0){a.push(id);ledger.move(g,'toTank',id);return true}
 if(moveIn===false&&index!==-1){a.splice(index,1);ledger.move(g,'fromTank',id);return true}
 return false
}
function pet(g){
 const r=g.room;
 if(!owned(g,'cat')||r.petDay===g.day)return '';
 r.petDay=g.day;return 'pet'+(1+(r.petCount++%3))
}
function cut(g){
 const r=g.room;
 if(!owned(g,'green')||r.cut>=g.day||r.herbs>=3)return false;
 r.herbs++;r.cut=g.day;return true
}
function change(g,id){
 if(!owned(g,'rug')||![0,1,2].includes(id))return false;
 g.room.rug=id;return true
}
const api={fresh,ids,catalogue,read,owned,finishHome,buy,mark,fish,pet,cut,change};
if(typeof module!=='undefined')module.exports=api;else root.TideLoft=api
})(globalThis);

