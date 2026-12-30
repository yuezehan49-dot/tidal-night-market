/* 招牌备菜单只记菜号和顺序。按当前鲜箱和后院库存重新分配，一尾鱼至多承诺一次。 */
((root)=>{
'use strict';
const crops=[
 {name:'海风小葱',short:'小葱',days:1,cost:6},
 {name:'老姜',short:'老姜',days:2,cost:9},
 {name:'红海椒',short:'海椒',days:2,cost:10}
];
const dishes=[
 {name:'深海金汤鱼羹',kind:3,ids:[16,21,22,24,31],need:[1],fav:'light',guest:'老食客',speaker:'guest',fee:52},
 {name:'焦香葱油银鲷',kind:0,ids:[0,4,13,15],need:[0],fav:'light',guest:'老摊主',speaker:'chef',fee:41},
 {name:'海椒墨玉捞面',kind:2,ids:[11,18,22],need:[2],fav:'spicy',guest:'守灯人',speaker:'keeper',fee:55},
 {name:'月华金汤鱼面',kind:2,ids:[14,23],need:[0],fav:'light',guest:'放灯人',speaker:'aunt',fee:72,fest:7},
 {name:'海王御赐炙烤金鲷',kind:0,ids:[15],need:[1,2],fav:'spicy',guest:'神秘评委',speaker:'king',fee:98,fest:14},
 {name:'安神海带鱼汤',kind:5,ids:[0,3,4,8,13],need:[1],fav:'light',guest:'守灯人',speaker:'keeper',fee:60}
];
const limit=6;
const valid=i=>Number.isInteger(i)&&i>=0&&i<dishes.length;
const active=g=>!!(g.shop&&g.served&&g.revival?.start);
const checked=v=>Array.isArray(v)&&v.length<=limit&&Array.from(v).every(valid);
function read(v){
 if(!checked(v))throw TypeError('招牌备菜单不完整');
 return v.slice()
}
function change(g,list){
 if(!active(g)||!checked(list))return false;
 const saved=g.revival.prep;
 if(list.length===saved.length&&list.every((v,i)=>v===saved[i]))return false;
 g.revival.prep=list.slice();return true
}
function add(g,i){
 return active(g)&&valid(i)&&change(g,[...g.revival.prep,i])
}
function remove(g,slot){
 if(!active(g)||!Number.isInteger(slot)||slot<0||slot>=g.revival.prep.length)return false;
 return change(g,g.revival.prep.filter((_,j)=>j!==slot))
}
function first(g,slot){
 if(!active(g)||!Number.isInteger(slot)||slot<=0||slot>=g.revival.prep.length)return false;
 const order=g.revival.prep.slice();order.unshift(order.splice(slot,1)[0]);
 return change(g,order)
}
function plan(g,requests=g.revival?.prep||[]){
 if(!checked(requests))throw TypeError('招牌备菜单不完整');
 const stock=g.revival?.stock||[0,0,0],box=g.fishBook?.box||[];
 const orders=requests.map(i=>dishes[i]);
 const rows=orders.map((d,slot)=>({slot,i:requests[slot],d,item:null,held:[],missing:[],ready:false}));
 const sorted=box.slice().sort((a,b)=>a.at-b.at||a.cm-b.cm);
 const choices=orders.map(d=>sorted.filter(x=>d.ids.includes(x.id)));
 const use=new Map();
 // 优先空余食材，必要时把前一张单换成另一种可用鱼，给专用食材腾位置。
 function assign(k,seen=new Set()){
  for(const x of choices[k])if(!use.has(x)){use.set(x,k);return true}
  for(const x of choices[k]){
   if(seen.has(x))continue;
   seen.add(x);
   if(assign(use.get(x),seen)){use.set(x,k);return true}
  }
  return false
 }
 // 最多六份，共 64 个子集。先凑齐最多份，同样多时先照顾排在前面的菜。
 const n=orders.length,bit=k=>1<<(n-1-k),sets=[];
 for(let mask=(1<<n)-1;mask>=0;mask--){
  const selected=rows.filter(q=>mask&bit(q.slot));
  if(selected.length<=box.length)sets.push(selected)
 }
 sets.sort((a,b)=>b.length-a.length);
 const needs=[0,0,0],held=[0,0,0];
 for(const d of orders)for(const id of d.need)needs[id]++;
 let served=new Set();
 for(const chosen of sets){
  const cost=[0,0,0];
  for(const q of chosen)for(const id of q.d.need)cost[id]++;
  if(cost.some((v,i)=>v>stock[i]))continue;
  use.clear();
  if(!chosen.every(q=>assign(q.slot)))continue;
  served=new Set(chosen);break
 }
 for(const q of rows)if(!served.has(q))assign(q.slot);
 for(const [item,k] of use)rows[k].item=item;
 for(const q of [...served,...rows.filter(o=>!served.has(o))]){
  for(const id of q.d.need){
   if(held[id]<stock[id]){held[id]++;q.held.push(id)}
   else q.missing.push(id)
  }
  q.ready=!!q.item&&!q.missing.length
 }
 const free=stock.map((v,i)=>v-held[i]),gap=needs.map((v,i)=>v-held[i]);
 const loose=box.filter(x=>!use.has(x)),cost=gap.reduce((s,v,i)=>s+v*crops[i].cost,0);
 return {order:requests.join(','),rows,needs,held,free,gap,cost,loose,ready:served.size,total:n,kept:use.size,fishGap:n-use.size,
  owner:item=>use.has(item)?rows[use.get(item)]:null}
}
function available(g,i,x,allocation=plan(g)){
 if(!valid(i)||!x||!dishes[i].ids.includes(x.id)||!g.fishBook.box.includes(x))return false;
 const owner=allocation.owner(x);return !owner||owner.i===i
}
function booking(g,i,x,allocation=plan(g)){
 if(!available(g,i,x,allocation))return null;
 const row=allocation.owner(x)||allocation.rows.find(q=>q.i===i&&!q.missing.length);
 if(row?.missing.length||!row&&dishes[i].need.some(k=>allocation.free[k]<1))return null;
 return {slot:row?.slot??-1,plan:(g.revival.prep||[]).join(',')}
}
const api={crops,dishes,limit,valid,active,checked,read,change,add,remove,first,plan,available,booking};
if(typeof module!=='undefined')module.exports=api;else root.TideSignature=api
})(globalThis);
