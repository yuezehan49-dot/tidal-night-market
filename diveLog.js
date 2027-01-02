/* 潜水日志。坐标是下潜者的实际位置，记时与氧气共用水下时钟。
   地图上的旧位置只用于导航，不生成鱼群或任务物品。 */
((host)=>{
'use strict';
const keys=['银鳞鱼','晚霞鲷','月光鱿','金灯鱼','回收废物','存入照片','宝箱图纸','旧鱼灯','解救刺豚','解救巨鱼','首发潮波','海王的消息','奶奶的信','锈红网扣','委托进展','损失氧气','气泡泉补氧','海货采集'];
const quest={6:'chest',7:'lamp',8:'elite',9:'rescued',10:'heart',11:'king',12:'letter',13:'buckle'};
const cap=[16,16,16,16,12,9,1,1,1,1,1,1,1,1,6,157,3,9];
const zones=['D','B','C'],labels=['back','pier','full','oxygen','pending','live'];
const number=(v,max,min=0)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const depth=y=>Math.round((y-60)/21);
const damage=(s,seconds)=>Math.max(0,Math.round(100-(100*seconds/s.airTime)-s.oxygen));
const time=s=>Math.min(22500,Math.round(s*100));
const sample=(s,t)=>[t,Math.round(s.x),Math.round(s.worldY),Math.ceil(s.oxygen*10)];
function counters(s,seconds){
 const clues=s.clues||[];
 return [...s.bag,s.trash,s.photoSlots?.filter(Boolean).length||0,
   +!!s.chest,+!!s.found,+!!s.elite,+!!s.boss,+!!s.pulses,
   +clues.includes('king'),+clues.includes('letter'),+clues.includes('buckle'),s.cargo?.length||0,
   s.run?(s.run.damage||0):damage(s,seconds),s.run?.springs||0,s.run?.earned.samples.reduce((a,b)=>a+b,0)||0]
}
function start(s,day){
 s.diveLog={day,points:[sample(s,0)],events:[],counts:counters(s,0),time:0,max:4};
 return s.diveLog
}
function watch(s,seconds){
 const d=s.diveLog;
 if(!d)return;
 const t=d.time=Math.max(d.time,time(seconds),seconds>0||s.run?.usedLine?1:0);
 const last=d.points.at(-1),changes=[];
 const counts=counters(s,seconds);
 for(let k=0;k<counts.length;k++){
  const n=counts[k]-d.counts[k];
  if(n>0){changes.push([k,n]);d.counts[k]=counts[k]}
 }
 const lower=s.depth>d.max;
 if(t-last[0]<(s.run?42:34)&&!changes.length&&!lower)return;
 d.max=Math.max(d.max,s.depth);
 const p=sample(s,t);
 if(last[0]===t)Object.assign(last,p);
 else d.points.push(p);
 for(const [kind,n] of changes)d.events.push([d.points.length-1,kind,n])
}
function close(s,reason='pending'){
 const log=s.diveLog;
 if(!log)return null;
 const points=log.points.map(p=>p.slice()),events=log.events.map(e=>e.slice());
 const p=sample(s,log.time);
 if(p[0]===points.at(-1)[0])Object.assign(points.at(-1),p);
 else points.push(p);
 return {day:log.day,reason:labels.includes(reason)?reason:'back',points,events}
}
function collect(events,through=Infinity){
 const counts=keys.map(()=>0);
 for(const [i,k,n] of events){if(i>through)break;counts[k]+=n}
 return counts
}
function info(route){
 const v=collect(route.events);
 const end=route.points.at(-1);
 return {length:end[0],air:Math.ceil(end[3]/10),deep:Math.max(...route.points.map(p=>depth(p[2]))),
   fish:v.slice(0,4),caught:v[0]+v[1]+v[2]+v[3],trash:v[4],photos:v[5],loss:v[15]}
}
function store(g,s,reason){
 const entry=close(s,reason);
 if(!entry||entry.reason==='live')return false;
 if(entry.points.at(-1)[0]<200&&!entry.events.length&&g.traces[s.zone])return false;
 g.traces[s.zone]=entry;
 return true
}
function read(input,g){
 const fail=()=>{throw new TypeError('下潜航迹不完整')};
 const out={};
 if(!input||typeof input!=='object'||Array.isArray(input))fail();
 for(const [zone,r] of Object.entries(input)){
  if(!zones.includes(zone)||!r||typeof r!=='object')fail();
  const log=g.coast[zone];
  if(!log.trips||!number(r.day,log.tide,1)||!labels.slice(0,5).includes(r.reason)||
    !Array.isArray(r.points)||r.points.length<1||r.points.length>660||
    !Array.isArray(r.events)||r.events.length>150)fail();
  let t=-1,oxygen=1000;
  const springs=new Map();
  for(const e of r.events)if(Array.isArray(e)&&e[1]===16&&number(e[2],3,1))springs.set(e[0],e[2]);
  const points=r.points.map((p,index)=>{
   if(!Array.isArray(p)||p.length!==4)fail();
   const [at,x,y,o]=p;
   if(!number(at,springs.size?22500:14400,t+1)||!number(x,612,28)||!number(y,1056,62)||!number(o,Math.min(1000,oxygen+190*(springs.get(index)||0)))||
     depth(y)>log.maxDepth+1||t<0&&(at||x!==286||y!==144||o!==1000))fail();
   t=at;oxygen=o;
   return p.slice()
  });
  let prev=0;
  const events=r.events.map(e=>{
   if(!Array.isArray(e)||e.length!==3)fail();
   const [i,k,n]=e;
   if(!number(i,points.length-1,prev)||!number(k,keys.length-1)||!number(n,cap[k],1)||
     (k>=6&&k<=9||k>=11&&k<=13||k===15)&&zone!=='D'||quest[k]&&!g[quest[k]])fail();
   prev=i;
   return e.slice()
  });
  const counts=collect(events);
  if(counts.some((v,i)=>v>cap[i]||i<4&&v>log.caught[i])||
    counts.slice(0,4).reduce((a,b)=>a+b,0)>16||counts[4]>g.clean||counts[5]>g.photos.length||
    counts[15]>100+19*counts[16]-Math.floor(oxygen/10))fail();
  out[zone]={day:r.day,reason:r.reason,points,events}
 }
 return out
}
function matches(a,b,z){
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 if(zones.some(k=>k!==z&&!same(a.traces?.[k],b.traces?.[k])))return false;
 const r=b.traces?.[z];
 if(same(a.traces?.[z],r))return true;
 if(!r||r.day!==a.day||r.reason!=='pending')return false;
 const {fish,trash}=info(r);
 return trash===b.clean-a.clean&&fish.every((v,i)=>v===b.caught[i]-a.caught[i])
}
function at(route,t){
 const ps=route.points;
 t=Math.max(0,Math.min(ps.at(-1)[0],Number.isFinite(t)?t:0));
 let lo=0,hi=ps.length;
 while(hi-lo>1){
  const mid=(hi+lo)>>1;
  if(ps[mid][0]<=t)lo=mid;else hi=mid
 }
 const a=ps[lo],b=ps[hi]||a,k=a===b?0:(t-a[0])/(b[0]-a[0]);
 const f=i=>Math.round(a[i]+k*(b[i]-a[i]));
 return {i:lo,t,x:f(1),y:f(2),o:f(3),depth:depth(f(2))}
}
// 点击折线中间也可取到原来的行进时刻。只在交汇处取最近一次经过。
function nearest(route,x,y){
 const ps=route.points;
 let best=Infinity,t=0;
 for(let i=0;i<ps.length-1;i++){
  const a=ps[i],b=ps[i+1],dx=b[1]-a[1],dy=b[2]-a[2],q=dx*dx+dy*dy;
  const k=q?Math.min(1,Math.max(0,((x-a[1])*dx+(y-a[2])*dy)/q)):1;
  const d=(a[1]+k*dx-x)**2+(a[2]+k*dy-y)**2;
  if(d<=best){best=d;t=a[0]+k*(b[0]-a[0])}
 }
 return Math.round(t)
}
function marks(route){
 const ps=route.points,end=ps.length-1;
 const list=[{i:0,kinds:[],start:true}];
 for(const [i,k,n] of route.events){
  if(i!==list.at(-1).i)list.push({i,kinds:[]});
  list.at(-1).kinds.push([k,n])
 }
 const deepest=ps.reduce((j,p,i)=>p[2]>ps[j][2]?i:j,0);
 if(deepest&&deepest!==end){
  const m=list.find(m=>m.i===deepest);
  if(m)m.deep=true;else list.push({i:deepest,kinds:[],deep:true})
 }
 list.sort((a,b)=>a.i-b.i);
 if(list.at(-1).i!==end)list.push({i:end,kinds:[]});
 list.at(-1).end=true;
 return list.map(m=>({...m,t:ps[m.i][0],depth:depth(ps[m.i][2])}))
}
function anchor(route,t){
 const p=at(route,t);
 return {key:'trace',x:p.x,y:p.y,rank:1,range:5,depth:p.depth,name:'航迹落点',tip:'已到 '+p.depth+' 米附近 · 鱼群会游动，按 M 找鱼'}
}
const api={start,watch,close,store,info,read,matches,at,nearest,marks,anchor,collect,keys,depth};
if(typeof module!=='undefined')module.exports=api;else host.TideDiveLog=api
})(globalThis);

