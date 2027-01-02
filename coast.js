/* 三片海域各自保留固定清理点。活动漂浮物按游戏内的天数换位，不覆盖修复记录。 */
((root)=>{
'use strict';
const cycle=typeof module!=='undefined'?require('./marketCycle'):root.TideMarketCycle;
const neighbors=typeof module!=='undefined'?require('./neighbors.js'):root.TideNeighbors;
const zones=['D','B','C'];
const sites={
 D:[[367,144],[195,274],[448,392],[302,542],[483,704],[197,910]],
 B:[[289,220],[380,378],[323,714]],
 C:[[175,184],[341,282],[467,387],[224,471],[345,602],[474,756],[188,820],[350,933]]
};
const currents={D:[[288,108],[432,163],[196,193]],B:[[162,237]],C:[[224,341],[393,706]]};
const tags={D:'旧街桥桩',B:'邮灯站浅滩',C:'珊瑚湾礁群'};
const fresh=()=>Object.fromEntries(zones.map(z=>[z,{trips:0,maxDepth:0,caught:[0,0,0,0],fixed:[],first:0,loose:0,tide:0,taken:[]}]));
const done=(g,z)=>z==='D'?g.waste:g.coast[z].fixed;
const open=(g,z)=>zones.includes(z)&&(z==='D'||g.endings.includes(z));
const restored=(g,z)=>done(g,z).length===sites[z].length;
function read(raw,g){
 const fail=()=>{throw TypeError('海域记录不完整')};
 const natural=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999;
 const ids=(v,max)=>Array.isArray(v)&&new Set(v).size===v.length&&v.length<=max&&v.every(i=>natural(i)&&i<max);
 const book=fresh();
 if(!raw||typeof raw!=='object'||Array.isArray(raw))fail();
 let trips=0,recovered=0;const caught=[0,0,0,0];
 for(const z of zones){
  const d=raw[z],copy=book[z];
  if(!d||typeof d!=='object'||Array.isArray(d))fail();
  for(const k of ['trips','maxDepth','first','loose','tide']){
   if(!natural(d[k]))fail();
   copy[k]=d[k]
  }
  if(d.maxDepth>48||d.first>g.day||d.tide>g.day||!!d.tide!==!!d.trips||
     d.trips&&(!open(g,z)||d.maxDepth<4)||!d.trips&&(d.maxDepth||d.loose||d.first))fail();
  if(!ids(d.fixed,z==='D'?0:sites[z].length)||!ids(d.taken,currents[z].length)||
     !Array.isArray(d.caught)||d.caught.length!==4||!d.caught.every(natural))fail();
  if(d.taken.length>d.loose||d.loose>d.trips*currents[z].length)fail();
  copy.fixed=d.fixed.slice();copy.caught=d.caught.slice();copy.taken=d.taken.slice();
  if(d.first&&(z==='D'?g.waste:d.fixed).length!==sites[z].length||d.first>d.tide)fail();
  if(z!=='D'&&(d.fixed.length&&!d.trips||d.loose&&!d.first||!d.first&&d.fixed.length===sites[z].length))fail();
  for(let i=0;i<4;i++){caught[i]+=d.caught[i];if(d.caught[i]&&!d.trips)fail()}
  trips+=d.trips;recovered+=d.loose+d.fixed.length
 }
 if(trips>g.visits||recovered>g.clean||caught.some((n,i)=>n>g.caught[i]))fail();
 return book
}
function drift(z,day,trial=false){
 if(trial)return currents.D.map(a=>a.slice());
 return currents[z].map(([x,y],i)=>{
  const dx=((day*47+i*79)%111)-55,dy=((day*23+i*31)%71)-35;
  return [x+dx,y+dy]
 })
}
const pressure=g=>!g.heart&&g.lampsAt>0&&g.day>g.lampsAt&&g.waste.length<clearLine;
// 水色、照片和桥桩旁的回游演出只看本区固定点。外海与漂流物只增加回收总数。
const clearLine=5;
const crossed=(z,before,after)=>z==='D'&&before<clearLine&&after>=clearLine;
function clarity(s,heart=false){
 const fixed=s.coast?.fixed.length??0;
 if(s.zone!=='D')return Number(fixed===s.coast?.n);
 if(heart||fixed>=clearLine)return 1;
 return s.coast?.pressure?2:0
}
function shore(g){
 if(pressure(g))return {grey:true,fish:1+(g.waste.length>=3?1:0)};
 return {grey:false,fish:g.heart||g.waste.length===sites.D.length?10:g.waste.length>=clearLine?6:3}
}
function survey(g,z){
 if(!open(g,z))return null;
 const log=g.coast[z],fixed=done(g,z).slice(),n=sites[z].length;
 const full=fixed.length===n;
 const active=z==='D'?g.heart:full&&log.first<g.day;
 const loose=active?drift(z,g.day,z==='D'&&!g.trial):[];
 const taken=active&&log.tide===g.day?log.taken.slice():[];
 const shoals=z==='D'?[...neighbors.shoals(g),...cycle.shoals(g)]:[];
 return {z,fixed,n,full,active,loose,taken,...(shoals.length?{shoals}:{}),more:n-fixed.length+loose.length-taken.length,
  pressure:z==='D'&&pressure(g)}
}
// 手记和鱼群图鉴按实际入水的日期预报。潮汐之心的初试跟在终战之后，当天仍能出海。
const overnight=g=>g.period!=='day'&&(!g.heart||g.trial);
function forecast(g,z){
 if(!open(g,z))return null;
 const later=overnight(g),at=later?{...g,day:g.day+1,period:'day'}:g;
 return {day:at.day,later,weather:neighbors.weather(at)||'晴',water:survey(at,z)}
}
// 用实际的入水日期分别读街坊线索与日历，避免把潮汐加鱼说成街坊送的。
function fishNote(g,departure,names){
 const {day,water}=departure,notes=[];
 if(water.pressure)notes.push('浅层银鳞减少');
 if(water.z==='D'){
  const at=day===g.day?g:{...g,day,period:'day'};
  const surge=cycle.shoals(at);
  if(surge.length)notes.push('潮汐 '+names[surge[0][0]]+' +'+surge.length);
  if(neighbors.shoals(at).length)notes.push('街坊指点鱼群')
 }
 return notes.join(' · ')
}
function commit(g,s){
 const z=s.zone||'D';
 if(!open(g,z)||!s.coast)return;
 const log=g.coast[z],state=s.coast;
 if(z!=='D')log.fixed=state.fixed.slice();
 log.trips++;log.maxDepth=Math.max(log.maxDepth,s.maxDepth||4);
 s.bag.forEach((n,i)=>log.caught[i]+=n);
 log.loose+=Math.max(0,state.taken.length-(log.tide===g.day?log.taken.length:0));
 log.taken=state.taken.slice();log.tide=g.day;
 if(!log.first&&restored(g,z)&&state.repaired>0){
  log.first=g.day;return tags[z]
 }
}
const driftBottle=(z,i)=>i===2||z!=='D'&&i===0;
function make(z,options){
 const plan=options.coast;
 const initial=plan?.fixed||(z==='D'?(options.waste||[]):[]);
 const fixed=initial.slice(),taken=plan?.taken.slice()||[];
 const loose=plan?.loose||(options.ultimate&&z==='D'?currents.D:[]);
 const waste=sites[z].map(([x,y],point)=>({x,y,point,id:z==='D'?point:-1,bottle:point%2===0})).filter(p=>!fixed.includes(p.point));
 for(const [drift,[x,y]] of loose.entries())if(!taken.includes(drift))waste.push({x,y,drift,id:-1,bottle:driftBottle(z,drift)});
 return {waste,state:{fixed,taken,repaired:0,n:sites[z].length,pressure:!!plan?.pressure}}
}
function collect(state,item){
 if(item.point!=null){
  if(!state.fixed.includes(item.point)){state.fixed.push(item.point);state.repaired++}
 }else if(item.drift!=null&&!state.taken.includes(item.drift))state.taken.push(item.drift)
}
const api={zones,sites,overnight,forecast,fishNote,tags,clarity,crossed,fresh,read,survey,done,open,restored,pressure,shore,commit,make,collect,driftBottle};
if(typeof module!=='undefined')module.exports=api;else root.TideCoast=api
})(globalThis);
