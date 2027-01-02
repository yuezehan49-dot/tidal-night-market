/* 跨周目只留下收藏记录。保存在独立页的通关旅程不参与新局的任何条件或经济计算。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined';
const B=node?require('./fishBook'):root.TideFishBook,F=node?require('./bonds'):root.TideBonds;
const prints=node?require('./prints'):root.TidePrints;
function carry(g,branch,P){
 if(!g?.route||!g.feast||!g.endings.includes(g.route)||!F.keys.includes(branch))return null;
 const atlas={};
 for(const {id} of B.list){
  const {n,best}=B.record(g,id);
  if(n)atlas[id]={n:Math.min(n,999999999),best}
 }
 return {branch,atlas,people:F.people.filter(p=>F.known(g,p.i)).map(p=>p.i),wall:F.tokens(g),
  prints:prints.collection(g,P).flat().filter(p=>p.open).map(p=>p.id)}
}
function read(v,P){
 const bad=()=>{throw TypeError('潮汐记忆的收藏记录无效')};
 const record=q=>q&&typeof q==='object'&&!Array.isArray(q);
 if(!record(v)||Object.keys(v).length!==5||!F.keys.includes(v.branch)||!record(v.atlas))bad();
 const list=(a,keys)=>{
  if(!Array.isArray(a)||a.length>keys.length||a.length!==new Set(a).size||a.some(x=>!keys.includes(x)))bad();
  return keys.filter(k=>a.includes(k))
 };
 const atlas={};
 for(const [k,q] of Object.entries(v.atlas)){
  const i=Number(k);
  if(!B.valid(i)||String(i)!==k||!record(q)||Object.keys(q).length!==2||
   !Number.isSafeInteger(q.n)||q.n<=0||q.n>999999999||!(q.best===0&&B.regular.includes(i)||B.sizeOK(i,q.best)))bad();
  atlas[i]={n:q.n,best:q.best}
 }
 const art=prints.collection(P.newGame(),P).flat().map(p=>p.id);
 const out={branch:v.branch,atlas,people:list(v.people,F.people.map(p=>p.i)),wall:list(v.wall,F.keys),prints:list(v.prints,art)};
 if(!out.prints.includes('banquet')||!out.prints.includes('fifth'))bad();
 return out
}
function restart(g,branch,P){
 const data=carry(g,branch,P);if(!data)return null;
 const p=P.newGame();
 p.memory=data;
 if(B.count(p)>=8)p.fishBook.reward=true;
 Object.assign(p.bonds[branch],{done:true,step:3});
 return P.readProgress(p)
}
function matches(g,source,P){
 return !!g.memory&&JSON.stringify(g.memory)===JSON.stringify(carry(source,g.memory.branch,P))
}
const api={carry,read,restart,matches};
if(node)module.exports=api;else root.TideMemory=api
})(globalThis);
