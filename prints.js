/* 画册只读本局已经发生的事件。挂画保存一个图名，不把图片数据写入存档。 */
((root)=>{
'use strict';
const titles=['章节封面','海港风景','人物立绘'];
const plates=['first','second','third','fourth','boss','fifth'];
function collection(g,P){
 const n=P.chapter(g);
 const has=k=>g.said.includes(k);
 const scenes=[
  ['kitchen','雨夜里的老屋',has('1.1')||g.sold>0,'走出老屋'],
  ['market','潮汐夜市',true,'来到码头'],
  ['wreck','海底旧街',g.visits>0||g.letter,'下海一次'],
  ['storm','锈潮号逼近',g.traced,'循线追查'],
  ['banquet','码头长桌宴',g.feast,'办完宴席'],
  ['counter','柜台里的两碗面',g.endings.includes('A'),'留店之后']
 ];
 const people=[
  ['hero','你',true,'回到老家'],
  ['chef','老摊主',g.sold>0||has('1.2'),'卖第一条鱼'],
  ['owner',g.traced?'钱万顺':'清运老板',has('2.3')||g.served>0||g.traced,'开张接客'],
  ['family','阿海和老周',!!g.family||has('3.1'),'找船工聊聊'],
  ['keeper','老罗和阿葱',!!g.soup||g.room.owned.includes('cat')||has('3.4')||!!g.neighbors.choices['3B']||g.feast,'见老罗或收养猫'],
  ['friends','海王和海龟邮差',g.king&&g.letter,'海底遇见两位朋友']
 ];
 const groups=[plates.map((id,i)=>[id,P.chapterNames[i],i<=n,'抵达'+P.labels[i]]),scenes,people];
 return groups.map((rows,t)=>rows.map(([id,title,open,hint],i)=>({
  id,title:open||g.memory?.prints.includes(id)?title:'尚未收录',open:!!(open||g.memory?.prints.includes(id)),hint,t,i,tag:t===0?P.labels[i]:titles[t]
 })))
}
function find(g,P,id){
 return collection(g,P).flat().find(r=>r.id===id&&r.open)
}
function valid(g,P,id){
 return id===''||!!(g.home&&g.room.owned.includes('frame')&&find(g,P,id))
}
function hang(g,P,id){
 if(!g.home||!g.room.owned.includes('frame')||id===g.room.picture&&!g.room.photo&&!g.room.portrait||!valid(g,P,id))return false;
 g.room.picture=id;g.room.photo=null;g.room.portrait=null;return true
}
function samePhoto(g,p){
 return !!(p&&g.room.photo&&JSON.stringify(g.room.photo)===JSON.stringify(p))
}
function samePortrait(g,p){
 return !!(p&&g.room.portrait&&JSON.stringify(g.room.portrait)===JSON.stringify(p))
}
function onlyCopy(g){
 if(g.room.portrait)return !g.portraits.some(p=>samePortrait(g,p));
 return !!g.room.photo&&!g.photos.some(p=>samePhoto(g,p))
}
function framePortrait(g,T,i){
 if(!g.home||!g.room.owned.includes('frame')||!Number.isInteger(i)||i<0||i>=g.portraits.length||samePortrait(g,g.portraits[i]))return false;
 g.room.portrait=T.read([g.portraits[i]],g)[0];g.room.picture='';g.room.photo=null;return true
}
function framePhoto(g,L,i){
 if(!g.home||!g.room.owned.includes('frame')||!Number.isInteger(i)||i<0||i>=g.photos.length||samePhoto(g,g.photos[i]))return false;
 // 相册满时会换片。把拍摄数据独立冲印一张，避免床头跟随格号悄悄变成另一张。
 g.room.photo=L.read([g.photos[i]],g)[0];g.room.picture='';g.room.portrait=null;return true
}
// 从只剩一张的床头冲印照找回历史底片。旧日的街坊名单无需在今天重新到齐。
function recover(g,T,L,i){
 if(!g.home||!g.room.owned.includes('frame')||!onlyCopy(g))return false;
 const pier=!!g.room.portrait,list=pier?g.portraits:g.photos,api=pier?T:L;
 const target=i??list.length;
 if(!Number.isInteger(target)||target<0||target>list.length||target>=api.limit||target<list.length&&list.length<api.limit)return false;
 const p=pier?g.room.portrait:g.room.photo;
 list[target]=api.read([p],g)[0];return true
}
function step(rows,index,dir){
 const n=rows.length;
 for(let k=1;k<=n;k++){
  const i=(index+dir*k+n)%n;
  if(rows[i]?.open)return i
 }
 return -1
}
const api={titles,collection,find,valid,hang,step,recover,framePhoto,samePhoto,framePortrait,samePortrait,onlyCopy};
if(typeof module!=='undefined')module.exports=api;else root.TidePrints=api
})(globalThis);
