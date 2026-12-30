/* 只记录玩家在演练中的位置和有效命中。航迹是不可碰撞的参照物，没有攻击、寻路或结算能力。 */
((root)=>{
'use strict';
const need=[14,15,18],limit=240,clock=t=>Math.round(t*100)*10;
const valid=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const total=parts=>parts.reduce((n,q)=>n+q.ms,0);
function begin(stage){
 return {stage,points:[[0,320,267]],marks:[],aim:[],interval:100}
}
function watch(rec,s){
 if(!rec||s.stage!==rec.stage||!Number.isFinite(s.x)||!Number.isFinite(s.y))return;
 const ms=clock(s.clearedAt??s.time);
 if(s.hits>rec.marks.length&&s.hits<=need[rec.stage]){
  rec.marks.push(ms);
  if(Number.isInteger(s.hitId))rec.aim.push([s.hitId,Math.round(s.x),Math.round(s.y)])
 }
 if(s.stage===1&&s.escapedAt!=null)rec.exit=clock(s.escapedAt);
 const prev=rec.points.at(-1);
 if(s.clearedAt&&ms===prev[0]&&ms>0){prev[1]=Math.round(s.x);prev[2]=Math.round(s.y);return}
 if(ms<=prev[0]||!s.clearedAt&&ms-prev[0]<rec.interval)return;
 // 很长的练习自动降低采样频率，首尾与每次命中时刻单独保留。
 if(rec.points.length>=limit){
  rec.points=rec.points.filter((_,i)=>i%2===0);
  rec.interval*=2
 }
 rec.points.push([ms,Math.round(s.x),Math.round(s.y)])
}
function end(rec,s,ms){
 if(!rec||rec.stage!==s.stage)return null;
 watch(rec,s);
 const {marks,points}=rec;
 if(marks.length!==need[rec.stage]||marks.at(-1)!==ms||points.at(-1)[0]!==ms)return null;
 const part={stage:s.stage,ms,marks,points};
 if(rec.exit!=null)part.exit=rec.exit;
 if(rec.aim.length===marks.length)part.aim=rec.aim;
 return part
}
// 老档仅有成绩，可继续练。带航迹的档逐关校验坐标、时间和命中次数。
function read(raw,index,score){
 const invalid=()=>{throw TypeError('演练航迹无效')};
 if(!Array.isArray(raw)||raw.length!==(index?1:3))invalid();
 const out=Array.from(raw,(part,i)=>{
  if(!part||typeof part!=='object'||Array.isArray(part))invalid();
  const {stage,ms,points,marks}=part;
  if(stage!==(index?index-1:i)||!valid(ms,10,999999999)||ms%10||
    !Array.isArray(points)||points.length<2||points.length>limit||
    !Array.isArray(marks)||marks.length!==need[stage]||marks.at(-1)!==ms)invalid();
  let old=-1;
  const coords=Array.from(points,row=>{
   if(!Array.isArray(row)||row.length!==3)invalid();
   const [at,x,y]=row;
   if(!valid(at,old+1,ms)||at%10||!valid(x,26,614)||!valid(y,stage===2?180:112,293))invalid();
   if(old<0&&(at!==0||x!==320||y!==267))invalid();
   old=at;return [at,x,y]
  });
  if(old!==ms)invalid();
  let prior=-1;
  const hits=Array.from(marks,at=>{
   if(!valid(at,prior+1,ms)||at%10)invalid();
   prior=at;return at
  });
  const partOut={stage,ms,marks:hits,points:coords};
  if(part.exit!==undefined){
   if(stage!==1||!valid(part.exit,0,hits[0])||part.exit%10)invalid();
   partOut.exit=part.exit
  }
  if(part.aim!==undefined){
   if(!Array.isArray(part.aim)||part.aim.length!==hits.length)invalid();
   const health=Array([2,3,1][stage]).fill([7,5,18][stage]);
   partOut.aim=Array.from(part.aim,line=>{
    if(!Array.isArray(line)||line.length!==3)invalid();
    const [id,x,y]=line;
    if(!valid(id,0,health.length-1)||--health[id]<0||!valid(x,26,614)||!valid(y,stage===2?180:112,293))invalid();
    return [id,x,y]
   });
   const end=partOut.aim.at(-1);
   if(end[1]!==coords.at(-1)[1]||end[2]!==coords.at(-1)[2])invalid()
  }
  return partOut
 });
 const value=total(out);
 if(value<score.ms||score.count===1&&value!==score.ms||value>999999999)invalid();
 return out
}
function piece(run){
 return run?.ghost?.find(q=>q.stage===run.stage)||null
}
function sample(part,time){
 if(!part||!Number.isFinite(time)||time<0||time>part.ms)return null;
 const rows=part.points;
 let lo=0,hi=rows.length-1;
 while(hi-lo>1){
  const mid=(lo+hi)>>1;
  if(rows[mid][0]<=time)lo=mid;else hi=mid
 }
 const [start,x,y]=rows[lo],[stop,u,v]=rows[hi],ratio=(time-start)/(stop-start);
 let dir=Math.sign(u-x);
 for(let i=lo;!dir&&i>0;i--)dir=Math.sign(rows[i][1]-rows[i-1][1]);
 return {x:x+(u-x)*ratio,y:y+(v-y)*ratio,dir:dir||1}
}
function delta(run,s){
 const part=piece(run);
 if(!part)return null;
 const elapsed=clock(s.clearedAt??s.time);
 const past=run.ghost.filter(p=>p.stage<run.stage).reduce((v,a)=>v+a.ms,0);
 const last=run.reel?.marks.length||0;
 if(run.phase==='break'||run.phase==='finished')return run.ms-past-part.ms;
 const base=run.ms-past;
 if(elapsed>=part.ms)return base+elapsed-part.ms;
 if(!last)return base||null;
 const target=part.marks[last-1];
 return base+run.reel.marks[last-1]-target
}
function lead(ms){
 if(ms===null)return '等待首击';
 if(Math.abs(ms)<10)return '持平';
 return (ms<0?'快 ':'慢 ')+(Math.abs(ms)/1000).toFixed(2)+' 秒'
}
function draw(c,run,s,art,steady){
 const part=run?.racing&&run.phase==='fighting'&&piece(run);
 if(!part||s.status!=='active')return;
 const ms=clock(s.time),p=sample(part,ms);
 if(!p)return;
 const near=Math.hypot(s.x-p.x,s.y-p.y)<34;
 c.save();c.imageSmoothingEnabled=false;
 if(!steady){
  for(let j=1;j<7;j++){
   const q=sample(part,ms-j*72);if(!q||Math.hypot(q.x-p.x,q.y-p.y)<9)continue;
   c.globalAlpha=.85-j*.115;c.fillStyle='#9ef3ff';c.fillRect(Math.round(q.x),Math.round(q.y),3,2)
  }
 }
 if(!near){
  c.globalAlpha=.44;art.diver(c,p.x,p.y,p.dir,steady?0:s.time,.94);
  const x=Math.round(p.x),y=Math.round(p.y)-27;
  c.globalAlpha=.93;
  c.fillStyle='#112d48';c.fillRect(x-12,y-8,24,13);c.fillRect(x-2,y+5,5,2);
  c.fillStyle='#99efff';c.font='9px "Fusion Pixel 12px Proportional SC",sans-serif';c.textAlign='center';c.fillText('航迹',x,y+2)
 }
 c.restore()
}
const api={begin,watch,end,read,limit,total,piece,sample,delta,lead,draw};
if(typeof module!=='undefined')module.exports=api;else root.TidePace=api
})(globalThis);
