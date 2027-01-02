/* 港湾小赛。局内仅保留计时与得分，完整五轮后才更新纪录，重试只补当天最高档差额。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined',L=node?require('./ledger'):root.TideLedger;
const titles={shore:'退潮赶海',relay:'夜市传菜'},rounds=5,maxScore=30;
const ranks=[[6,2],[12,5],[20,8],[26,12]];
const reward=score=>ranks.reduce((v,[at,n])=>score>=at?n:v,0);
const unlocked=(g,id)=>id==='shore'?!!g.visits:id==='relay'&&!!g.served;
const best=(g,id)=>g.pastimes?.[id]?.best||0;
const today=(g,id)=>g.pastimes?.[id]?.day===g.day?g.pastimes[id].points:0;
function read(raw,g){
 const fail=()=>{throw TypeError('港湾小赛纪录不符')};
 const stats={};
 if(raw!=null){
  if(typeof raw!=='object'||Array.isArray(raw)||!Object.keys(raw).length)fail();
  for(const [id,v] of Object.entries(raw)){
   if(!unlocked(g,id)||!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==3)fail();
   const {day,points,best}=v;
   if(!Number.isInteger(day)||day<1||day>g.day||!Number.isInteger(points)||!Number.isInteger(best)||points<0||points>best||best>maxScore)fail();
   stats[id]={day,points,best}
  }
 }else if(raw===null)fail();
 const rows=Object.values(stats),current=rows.reduce((n,r)=>n+(r.day===g.day?reward(r.points):0),0);
 if(current!==(g.ledger?.[0]?.day===g.day?g.ledger[0].money.games||0:0))fail();
 for(const page of g.ledger||[]){
  let low=0,high=0;
  for(const r of rows){
   if(r.day===page.day){low+=reward(r.points);high+=reward(r.points)}
   else if(r.day>page.day)high+=reward(r.best)
  }
  if((page.money.games||0)<low||(page.money.games||0)>high)fail()
 }
 return raw===undefined?undefined:stats
}
function shuffle(a,rand){
 for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function build(id,seed){
 let value=seed>>>0;
 const rand=()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296};
 return Array.from({length:rounds},(_,r)=>{
  if(id==='shore'){
   const limit=4.8-.3*r;
   // 普通贝分批露出，最后一枚珍珠和回浪之间留出至少 0.95 秒收篓。
   const items=shuffle([{type:'shell',at:0},{type:'shell',at:.47+rand()*.25},
    {type:'shell',at:1.02+rand()*.32},{type:'crab',at:.3+rand()*.2},
    {type:'pearl',at:limit-1.43+.09*r+rand()*.11}],rand);
   return {items,limit}
  }
  const n=[3,3,4,5,5][r],order=shuffle([0,1,2],rand);
  while(order.length<n){
   const k=Math.floor(rand()*3);
   order.push(k===order.at(-1)&&k===order.at(-2)?(k+1)%3:k)
  }
  // 后三桌可连续点同一种，短单先让玩家认清三份菜。
  if(r>=2)shuffle(order,rand);
  return {order,limit:1.6+n*.68,study:1.05+.42*n}
 })
}
function phase(s,id,seconds){s.phase=id;s.age=0;s.limit=seconds}
function startRound(s){
 s.pot=0;s.at=0;s.hit=[];s.peek=false;s.misses=0;s.message='';s.fault=false;s.taken=0;
 const row=s.plan[s.round];
 if(s.id==='shore')phase(s,'shore',row.limit);
 else phase(s,'study',row.study)
}
function begin(g,id,{seed=1,relaxed=false}={}){
 if(!unlocked(g,id))return null;
 const s={id,day:g.day,pace:relaxed?1.45:1,plan:build(id,seed),round:0,score:0,clean:0,
  paused:false,settled:false,drops:[],clock:0};
 startRound(s);return s
}
function pause(s,value){
 if(s.phase==='done'||s.settled)return false;
 s.paused=!!value;return true
}
function pool(s,i){
 if(s.id!=='shore'||!Number.isInteger(i)||i<0||i>=5)return null;
 if(s.taken&(1<<i))return 'empty';
 const v=s.plan[s.round].items[i];
 return s.phase==='shore'&&s.age>=v.at?v.type:'water'
}
function bank(s,why){
 const beach=s.id==='shore',count=beach?0:s.plan[s.round].order.length;
 const all=beach?s.pot===6:s.at===count&&!s.misses;
 const bonus=!beach&&all&&!s.peek?2:0;
 const lost=why==='crab'||why==='wave';
 const points=lost?0:s.pot+bonus;
 if(!lost&&all&&!s.peek)s.clean++;
 s.score+=points;s.drops.push(points);s.message=why;s.fault=lost||why==='miss';
 phase(s,'wash',.88)
}
function play(s,key){
 if(!s||s.paused||s.settled)return false;
 const main=key==='main';
 if(s.phase==='shore'){
  if(main){
   if(!s.pot)return false;
   bank(s,'bag');return true
  }
  const item=pool(s,key);
  if(!item||item==='empty'||item==='water')return false;
  if(item==='crab'){bank(s,'crab');return true}
  s.taken|=1<<key;s.pot+=item==='pearl'?3:1;s.message=item;
  return true
 }
 if(s.phase!=='serve')return false;
 if(main){
  if(s.peek)return false;
  s.peek=true;s.saved=s.age;phase(s,'peek',1.35);return true
 }
 if(!Number.isInteger(key)||key<0||key>2)return false;
 const order=s.plan[s.round].order,ok=key===order[s.at];
 s.hit.push(ok);s.at++;
 if(ok)s.pot++;else s.misses++;
 s.message=ok?'right':'wrong';s.fault=!ok;
 if(s.at===order.length)bank(s,s.misses?'miss':s.peek?'helped':'clean');
 return true
}
function advance(s,dt){
 if(!s||s.paused||s.settled||s.phase==='done'||!Number.isFinite(dt)||dt<=0)return;
 let left=dt/s.pace;
 while(left>0&&s.phase!=='done'){
  const delta=Math.min(left,Math.max(0,s.limit-s.age));
  s.age+=delta;s.clock+=delta;left-=delta;
  if(s.limit-s.age>1e-9)break;
  switch(s.phase){
   case 'shore':bank(s,'wave');break;
   case 'serve':bank(s,'miss');break;
   case 'study':case 'peek':{
    const t=s.phase==='peek'?s.saved:0;
    phase(s,'serve',s.plan[s.round].limit);s.age=t;break
   }
   case 'wash':
    if(s.round+1===rounds)phase(s,'done',0);
    else{s.round++;startRound(s)}
    break;
   default:throw TypeError('未知的港湾小赛阶段')
  }
 }
}
function settle(g,s){
 if(!s||s.settled||s.phase!=='done'||s.day!==g.day||!unlocked(g,s.id)||s.drops.length!==rounds||
    !Number.isInteger(s.score)||s.score<0||s.score>maxScore||s.score!==s.drops.reduce((a,b)=>a+b,0))return null;
 const id=s.id,old=best(g,id),prior=today(g,id),points=Math.max(prior,s.score);
 const coins=reward(points)-reward(prior);
 if(Math.max(g.coins,g.revenue)+coins>999999999)return null;
 if(coins)L.cash(g,'games',coins);
 const result={day:g.day,points,best:Math.max(old,points)};
 (g.pastimes??={})[id]=result;
 s.settled=true;
 return {...result,coins,record:s.score>old}
}
const api={titles,rounds,maxScore,ranks,reward,unlocked,best,today,read,begin,pause,pool,play,advance,settle};
if(node)module.exports=api;else root.TidePastimes=api
})(globalThis);
