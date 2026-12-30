/* 航迹复盘使用独立的播放时钟。只读本次或最快路线，拖动、倍速和逐击查看都不进入战斗循环。 */
((host)=>{
'use strict';
const T=typeof module==='undefined'?host.TidePace:require('./pace');
const rates=[1,2,.5],clamp=(t,hi)=>Math.max(0,Math.min(t,hi));
function track(part){
 if(!part.aim)return part;
 const rows=new Map(part.points.map(p=>[p[0],p]));
 part.marks.forEach((at,i)=>{
  const [,x,y]=part.aim[i];rows.set(at,[at,x,y])
 });
 return {...part,points:[...rows.values()].sort((a,b)=>a[0]-b[0])}
}
function make(parts){
 if(!Array.isArray(parts)||!parts.length||parts.some(p=>!p))return null;
 return {tracks:parts.map(track),index:0,ms:0,speed:1,playing:false}
}
function current(r){return r.tracks[r.index]}
function finished(r){return r.index===r.tracks.length-1&&r.ms>=current(r).ms}
function select(r,index,ms=0){
 if(!Number.isInteger(index)||!r.tracks[index]||!Number.isFinite(ms))return false;
 r.index=index;r.ms=clamp(ms,current(r).ms);r.playing=false;return true
}
function jump(r,fraction){
 return select(r,r.index,Math.round(fraction*current(r).ms/10)*10)
}
function step(r,sign){
 const part=current(r);
 if(sign>0){
  const next=part.marks.find(m=>m>r.ms);
  if(next!=null)return select(r,r.index,next);
  const after=r.tracks[r.index+1];
  return after?select(r,r.index+1,after.marks[0]):false
 }
 const prev=[...part.marks].reverse().find(m=>m<Math.floor(r.ms/10)*10);
 if(prev!=null)return select(r,r.index,prev);
 if(r.ms>0)return select(r,r.index,0);
 return r.index>0&&select(r,r.index-1,r.tracks[r.index-1].ms)
}
// 每个关节最后一次中弹即击破，按实际击破顺序列出。核心每六击破一层。
function moments(part){
 const {marks,stage,aim}=part;
 if(!aim)return [0,Math.floor(marks.length/2),marks.length-1].map(i=>({at:marks[i],hit:i+1}));
 if(stage===2)return [5,11,17].map((i,n)=>({at:marks[i],layer:n+1}));
 const last=new Map();
 aim.forEach(([id],i)=>last.set(id,marks[i]));
 const keys=Array.from(last,([id,at])=>({id,at})).sort((a,b)=>a.at-b.at);
 if(stage===0)keys.unshift({at:marks[0],hit:1});
 return keys
}
function toggle(r){
 if(finished(r))select(r,0);
 r.playing=!r.playing
}
function speed(r){r.speed=rates[(rates.indexOf(r.speed)+1)%rates.length]}
function elapse(r,dt){
 if(!r.playing||!Number.isFinite(dt)||dt<=0)return false;
 let time=r.ms+dt*r.speed;
 while(time>=current(r).ms){
  const length=current(r).ms;
  if(r.index>=r.tracks.length-1){r.ms=length;r.playing=false;return true}
  time-=length;r.index++
 }
 r.ms=time;return true
}
function frame(r){
 const part=current(r),ms=Math.floor(r.ms/10)*10;
 const count=part.marks.filter(t=>t<=ms).length;
 const mark=part.marks[count-1],id=part.aim?.[count-1]?.[0]??null;
 const offset=T.total(r.tracks.slice(0,r.index));
 return {part,count,id,mark,ms,elapsed:offset+ms,total:T.total(r.tracks),
  gap:count?mark-(part.marks[count-2]||0):null,...T.sample(part,ms)}
}
function trail(c,f){
 c.save();
 const rows=f.part.points,at=rows.findIndex(row=>row[0]>f.ms);
 const k=at<0?rows.length:at;
 const path=(list,color,dash,width)=>{
  c.beginPath();c.lineWidth=width;c.setLineDash(dash);
  for(const [,x,y] of list)c.lineTo(Math.round(x),Math.round(y));
  c.strokeStyle=color;c.stroke()
 };
 const cursor=[f.ms,f.x,f.y],past=[...rows.slice(0,k),cursor];
 path([cursor,...rows.slice(k)],'#fff2bcbb',[5,6],2);
 path(past,'#12304d',[],5);path(past,'#77ffe9',[],2.5);
 c.setLineDash([]);
 for(let i=0;i<f.count;i++){
  const m=T.sample(f.part,f.part.marks[i]);
  c.fillStyle='#1b2f44';c.fillRect(Math.round(m.x)-3,Math.round(m.y)-3,7,7);
  c.fillStyle='#ffd66d';c.fillRect(Math.round(m.x)-2,Math.round(m.y)-2,5,5)
 }
 c.restore()
}
const api={make,current,select,jump,step,moments,toggle,speed,elapse,finished,frame,trail};
if(typeof module!=='undefined')module.exports=api;else host.TideReel=api
})(globalThis);
