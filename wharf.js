/* 栈桥上的人。绘制、触摸和靠近后的交谈使用同一份在场名单和脚下坐标。 */
((root)=>{
'use strict';
const NN=typeof module!=='undefined'?require('./neighbors.js'):root.TideNeighbors;
const R=typeof module!=='undefined'?require('./regulars.js'):root.TideRegulars;
const customers=['customer','sailor','chef','neighbor','keeper'];
function cast(g,t){
 const list=[];
 const add=(id,role,name,spot,x,y,face,size,talk=null,story='',motion='idle')=>{
  const scene=story&&NN.offer(g,story)?story:'';
  list.push({id,role,name,spot,x:Math.round(x),y,face,size,talk,scene,motion})
 };
 if(g.shop)add('customer','girl','食客','shop',257,209,1,1.01,null,'3C','eat');
 add('chef','chef','老摊主','chef',439,180,-1,1.19,0,'1A','cook');
 if(g.served){
  // 船工出港后留下父亲。没替他送饭时，甲板上的人到宴席才回来。
  if(!g.gift||g.reunion||g.heart)add('sailor','sailor','阿海','guest',120,209,1,1.2,2,'3A');
  add('father','father','老周','guest',191,210,-1,1.13,3)
 }else{
  const known=NN.offer(g,'1C')||g.visits===1&&g.neighbors?.choices?.['1C']?.day===g.day;
  add('walker',known?'father':'girl',known?'老食客':'食客','guest',141+13*Math.sin(t*.4),208,
   Math.cos(t*.4)>0?1:-1,1.08,known?6:null,'1C','walk')
 }
 if(!g.crewAway)add('crew','crew',g.served?'阿涛':'船坞伙计','ship',554,210,-1,1.2,5,'2B');
 if(g.home&&g.room?.owned.includes('cat'))add('cat','cat','阿葱','house',352,206,-1,1,10);
 // 有约才加座。船工离港期间不在栈桥上复制一个人，原预约仍保留在熟客簿。
 if(g.shop&&g.served&&g.regulars)for(let i=0;i<customers.length;i++){
  const order=R.get(g,i);if(!order?.due)continue;
  if(i===3)add('neighbor','neighbor','街坊','shop',503,208,-1,1.02);
  if(i===4)add('keeper','aunt','老罗','shop',318,209,-1,1.12,4,'3B');
  const a=list.find(w=>w.id===customers[i]);if(a)a.order=order
 }
 return list
}
const bubble=a=>({x:a.x+(a.id==='chef'?33:a.id==='cat'?-25:22),y:a.y-(a.id==='cat'?22:36)});
function ticket(a){
 if(!a?.order)return null;
 const dx=a.id==='chef'?34:a.id==='neighbor'?16:a.id==='customer'?-15:-17;
 return {x:a.x+dx,y:a.y-(a.id==='chef'?36:52)}
}
function pick(list,x,y,touch=false){
 if(!Number.isFinite(x)||!Number.isFinite(y))return null;
 for(const a of list){
  const box=ticket(a);
  if(box&&Math.abs(box.x-x)<=(touch?21:16)&&Math.abs(box.y-y)<=(touch?17:13))return a
 }
 let best=Infinity,actor=null;
 for(const a of list){
  const b=bubble(a);
  if(a.scene&&Math.abs(b.x-x)<=14&&Math.abs(b.y-y)<=10)return a;
  const w=(a.id==='cat'?25:16*a.size)+(touch?6:1);
  const h=(a.id==='cat'?29:39*a.size)+(touch?6:1);
  const dx=Math.abs(x-a.x),dy=a.y-y;
  if(dx>w||dy<-(touch?6:3)||dy>h)continue;
  const r=Math.hypot(dx/w,(dy-h*.46)/h);
  if(r<best){actor=a;best=r}
 }
 return actor
}
function nearby(list,x,reach=55){
 return list.filter(a=>Math.abs(a.x-x)<=reach).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))
}
// 停在人物旁边，避免主角与对方重叠。栈桥长凳上父子之间刚好能容下一人。
function landing(a){
 if(Number.isFinite(a.stand))return a.stand;
 const at={chef:407,customer:290,crew:589,cat:385,keeper:287,neighbor:472,sailor:154,father:157,walker:178};
 return at[a.id]??a.x
}
const api={cast,bubble,pick,nearby,landing,ticket};
if(typeof module!=='undefined')module.exports=api;else root.TideWharf=api
})(globalThis);
