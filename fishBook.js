/* 四种家常鱼仍走原鱼篓。深潜鲜箱逐尾记录尺寸、时段，卖出和入菜不会抹去图鉴。 */
(function(root){
'use strict';
const node=typeof module!=='undefined';
const {fish,medals}=node?require('./fieldNotes.js'):root.TideFieldNotes;
const prep=node?require('./signature'):root.TideSignature;
const ledger=node?require('./ledger.js'):root.TideLedger;
const neighbors=node?require('./neighbors.js'):root.TideNeighbors;
const layers=[
 {name:'潮间带',from:0,to:15,need:'渔网',xp:0},
 {name:'浅海珊瑚带',from:15,to:35,need:'鱼叉 · 10 XP',xp:10},
 {name:'深海暗礁带',from:35,to:65,need:'声波炮 · 30 XP',xp:30},
 {name:'海沟沉船区',from:65,to:100,need:'完成任一归宿或穿深潜服',xp:null}
];
const suits=[['轻潜衣',72,'开放浅海珊瑚带'],['抗压衣',168,'开放深海暗礁带'],['深潜服',320,'开放海沟与幻影鳐']];
const periods=['day','dusk','night'],periodNames=['白天','黄昏','夜晚'],regular=[0,4];
const list=fish.map((f,id)=>({...f,id,layer:Math.floor(id/8)}));
const maxBox=48;
const fresh=()=>({regular:[0,0],records:{},box:[],wood:false,reward:false,suit:0,casts:0,trips:0});
const valid=id=>Number.isInteger(id)&&id>=0&&id<list.length;
const mark=(day,period)=>3*(day-1)+periods.indexOf(period);
const now=g=>mark(g.day,g.period);
const light=g=>periodNames[periods.indexOf(g.period)];
function record(g,id){
 if(!valid(id))return null;
 const k=regular.indexOf(id),d=g.fishBook?.records?.[id],old=g.memory?.atlas[id];
 return {n:(old?.n||0)+(d?.n||0)+(k===-1?0:g.caught[k]),best:Math.max(old?.best||0,d?.best||0,k===-1?0:g.fishBook?.regular[k]||0)}
}
const count=g=>list.reduce((n,f)=>n+Number(record(g,f.id).n>0),0);
const open=(g,k)=>Number.isInteger(k)&&k>=0&&k<4&&(g.fishBook?.suit>=k|| (k===3?!!g.route:g.xp>=layers[k].xp));
const festival=(g)=>g.day%14===0?'海王诞':g.day%7===0?'潮汐之夜':'';
function when(g,id){
 if(!valid(id))return false;
 const time=list[id].time,part=g.period;
 if(time.includes('全天'))return true;
 if(time==='白天')return part==='day';
 if(time==='夜晚')return part==='night';
 if(time.endsWith('/夜')&&time!=='满月/夜')return part==='night'||part==='dusk';
 if(time==='满月/夜')return g.day%7===0&&part==='night';
 if(time==='晴天/祭典')return g.day%14===0||part==='day'&&!neighbors.weather(g);
 return time==='祭典/深海'&&g.day%14===0
}
function next(g,id){
 if(!valid(id))return null;
 const n=now(g);
 for(let i=0;i<=42;i++){
  const day=1+Math.floor((n+i)/3),period=periods[(n+i)%3];
  if(when({...g,day,period},id))return {day,period,label:i?'第 '+day+' 天 '+periodNames[(n+i)%3]:'此刻出没'}
 }
 return null
}
const visible=(g,id)=>valid(id)&&open(g,list[id].layer)&&when(g,id)&&(id!==30||!!g.heart||g.fishBook?.suit>=3);
const route=(g,k)=>list.filter(f=>f.layer===k&&visible(g,f.id));
const boxAge=g=>count(g)>=8?23:20;
function price(g,item){
 if(!item||!valid(item.id)||!Number.isSafeInteger(item.at)||item.at>now(g))return null;
 const f=list[item.id],age=now(g)-item.at;
 const base=f.price,bonus=age<boxAge(g)?Math.max(1,Math.round(base*.1)):0;
 return {base,bonus,total:base+bonus,left:Math.max(0,boxAge(g)-age)}
}
// 支持先在鲜箱选好几尾再操作。校验对象身份，防止连点时误售移动到同一格的下一尾。
function sell(g,items){
 if(!Array.isArray(items)||!items.length||new Set(items).size!==items.length||
  !items.every(x=>g.fishBook.box.includes(x)))return false;
 if(g.revival?.prep?.length){
  const p=prep.plan(g);
  if(items.some(item=>p.owner(item)))return false
 }
 const amount=items.reduce((v,item)=>v+price(g,item).total,0);
 if(g.coins+amount>999999999||g.revenue+amount>999999999)return false;
 g.fishBook.box=g.fishBook.box.filter(item=>!items.includes(item));ledger.cash(g,'freshFish',amount);ledger.open(g).deepSold+=items.length;
 return amount
}
const crowned=g=>!!g.fishBook&&(g.memory||Object.keys(g.fishBook.records).length>=30)&&count(g)===32;
function frame(g){
 if(!crowned(g)||!g.home)return false;
 if(!g.room.owned.includes('frame')){g.room.owned.push('frame');g.fishBook.wood=false}
 else g.fishBook.wood=!g.fishBook.wood;
 return true
}
function claim(g){
 if(count(g)<8||g.fishBook.reward||g.coins+80>999999999||g.revenue+80>999999999)return false;
 g.fishBook.reward=true;ledger.cash(g,'fishMedal',80);return true
}
function upgrade(g,level){
 if(!Number.isInteger(level)||level<1||level>3||g.fishBook.suit+1!==level||g.coins<suits[level-1][1]||g.sold<2)return false;
 ledger.cash(g,'deepSuit',suits[level-1][1]);g.fishBook.suit=level;return true
}
function milestones(g){
 const n=count(g);
 return medals.slice(0,4).map((m,i)=>({...m,need:(i+1)*8,unlocked:n>=(i+1)*8}))
}
const menuBonus=(g,price)=>g.fishBook&&(g.memory||Object.keys(g.fishBook.records).length>=22)&&count(g)>=24?Math.round(price*.1):0;
const sizeOK=(id,cm)=>valid(id)&&Number.isInteger(cm)&&cm>=list[id].lo&&cm<=list[id].hi;
// 普通潜水在返航时量鱼。同一趟的临时返航和实际返港必须给出相同数字。
function measure(g,bag){
 const out=g.fishBook.regular.slice();
 for(let q=0;q<2;q++){
  const f=list[regular[q]];
  for(let j=0;j<Math.min(bag[q],32);j++){
   const cm=f.lo+(g.day*13+g.visits*7+g.caught[q]*11+q*19+j*5)%(f.hi-f.lo+1);
   out[q]=Math.max(out[q],cm)
  }
 }
 return out
}
function sameLanding(a,b,bag){
 if(!a.fishBook||!b.fishBook)return !a.fishBook&&!b.fishBook;
 const same=part=>JSON.stringify({...a.fishBook,regular:part})===JSON.stringify(b.fishBook);
 // 旧版暂存的两页都没有量鱼记录。
 return same(measure(a,bag))||!a.fishBook.regular.some(Boolean)&&same([0,0])
}
function read(v,g){
 const bad=()=>{throw TypeError('深潜图鉴或鲜箱记录不完整')};
 const natural=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999;
 if(!v||typeof v!=='object'||Array.isArray(v)||!Array.isArray(v.regular)||v.regular.length!==2||
    v.regular.some((cm,i)=>cm!==0&&(!g.caught[i]||!sizeOK(regular[i],cm)))||
    !Array.isArray(v.box)||v.box.length>maxBox||typeof v.reward!=='boolean'||!natural(v.casts)||!natural(v.trips)||
    !natural(v.suit)||v.suit>3||v.suit&&g.sold<2||!v.records||typeof v.records!=='object'||Array.isArray(v.records))bad();
 const h=fresh();h.regular=v.regular.slice();h.suit=v.suit;h.casts=v.casts;h.trips=v.trips;h.reward=v.reward;
 const p={...g,fishBook:h};
 let total=0;
 for(const [s,r] of Object.entries(v.records)){
  const id=Number(s);
  if(!valid(id)||String(id)!==s||!r||!natural(r.n)||!r.n||!sizeOK(id,r.best)||!open(p,list[id].layer)||
   id===30&&!g.heart&&h.suit<3||id===29&&g.day<14||[14,23].includes(id)&&g.day<7)bad();
  h.records[id]={n:r.n,best:r.best};total+=r.n
 }
 if(g.memory&&Object.keys(g.memory.atlas).length>=8&&!h.reward||total!==v.casts||total>(g.bag?6:4)*v.trips||h.reward&&count(p)<8)bad();
 if(v.wood!==undefined){
  if(typeof v.wood!=='boolean'||v.wood&&(!crowned(p)||!g.home||!g.room.owned.includes('frame')))bad();
  h.wood=v.wood
 }
 if(g.ledger?.reduce((n,r)=>n+r.deepSold,0)>total-v.box.length||g.ledger?.reduce((n,r)=>n+r.deepIn,0)>total)bad();
 const stock={};
 for(const item of v.box){
  if(!item||!sizeOK(item.id,item.cm)||!natural(item.at)||item.at>now(g))bad();
  const {id,cm,at}=item,d=h.records[id];
  const phase={...p,day:1+Math.floor(at/3),period:periods[at%3]};
  // 海王之战后到选归宿前港口放晴，历史天气须允许这段晴天。
  if(!when(phase,id)&&!(id===15&&phase.period==='day'&&g.heart))bad();
  stock[id]=(stock[id]||0)+1;
  if(!d||stock[id]>d.n||cm>d.best)bad();
  h.box.push({id,cm,at})
 }
 return h
}
const api={crowned,frame,list,layers,suits,periods,periodNames,regular,maxBox,fresh,valid,mark,now,light,record,count,open,festival,when,next,visible,route,boxAge,price,sell,claim,upgrade,milestones,menuBonus,measure,sameLanding,read,sizeOK};
if(node)module.exports=api;else root.TideFishBook=api
})(globalThis);
