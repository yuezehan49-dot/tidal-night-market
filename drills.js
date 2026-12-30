/* 船坞的终战演练。成绩独立于主线战斗记录，只有完成指定场次后才写入本地存档。 */
((root)=>{
'use strict';
const pace=typeof module!=='undefined'?require('./pace.js'):root.TidePace;
const titles=['三阶段连战','机械臂','拖网锁扣','排污核心'],types=['standard','relaxed'];
const fresh=()=>({standard:titles.map(()=>null),relaxed:titles.map(()=>null)});
const column=relaxed=>relaxed?'relaxed':'standard';
const validRun=g=>!!(g.route&&g.trial&&g.heart&&g.endings.includes(g.route));
const positive=n=>Number.isSafeInteger(n)&&n>0&&n<=999999999;
function read(o,g){
 const invalid=()=>{throw TypeError('船坞演练记录无效')};
 const out=fresh();
 if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==types.length)invalid();
 for(const type of types){
  const rows=o[type];
  if(!Array.isArray(rows)||rows.length!==titles.length)invalid();
  for(const [i,record] of rows.entries()){
   if(record===null)continue;
   if(!validRun(g)||!record||typeof record!=='object'||Array.isArray(record))invalid();
   const {ms,harm,clean,count}=record;
   const possible=(type==='standard'?6:9)*(i?1:3);
   if(!positive(ms)||!positive(count)||!Number.isInteger(harm)||harm<0||harm>possible)invalid();
   if(!(clean===0||positive(clean))||clean&&clean<ms||!harm&&clean!==ms||harm&&clean===ms||count===1&&harm&&clean)invalid();
   out[type][i]={ms,harm,clean,count};
   if(record.route!==undefined)out[type][i].route=pace.read(record.route,i,record)
  }
 }
 return out
}
function clock(n){
 if(!Number.isFinite(n)||n<0)return '—';
 const centis=Math.floor(n/10);
 const pad=v=>String(v).padStart(2,'0');
 return pad(Math.floor(centis/6000))+':'+pad(Math.floor(centis/100)%60)+'.'+pad(centis%100)
}
function start(g,index,relaxed=false){
 if(!validRun(g)||!Number.isInteger(index)||index<0||index>=titles.length)return null;
 const ghost=g.drills?.[column(relaxed)]?.[index]?.route??null;
 return {index,ghost,racing:false,parts:[],stage:index?index-1:0,relaxed:!!relaxed,tank:g.tank,elite:g.elite,phase:'ready',splits:[],ms:0,harm:0}
}
function launch(run){
 if(!run||run.phase!=='ready')return false;
 run.reel=pace.begin(run.stage);
 run.phase='fighting';return true
}
function next(run){
 if(!run||run.phase!=='break'||run.stage>=2||run.index)return false;
 run.stage++;run.phase='ready';return true
}
function lose(run,stage){
 if(run?.phase!=='fighting'||run.stage!==stage)return false;
 run.phase='lost';return true
}
function settle(g,run,s){
 if(!validRun(g)||run?.phase!=='fighting'||s.stage!==run.stage||s.remaining||s.hp<=0||!s.clearedAt||
    !Number.isFinite(s.clearedAt)||s.clearedAt<0||s.clearedAt>999999)return null;
 const ms=Math.max(1,Math.round(s.clearedAt*100)*10),harm=s.maxHp-s.hp;
 if(!Number.isInteger(harm)||harm<0||harm>(run.relaxed?9:6)||!positive(run.ms+ms))return null;
 run.parts.push(pace.end(run.reel,s,ms));run.reel=null;
 run.ms+=ms;run.harm+=harm;run.splits.push({stage:s.stage,ms,harm});
 if(!run.index&&s.stage<2){run.phase='break';return {done:false}}
 run.phase='finished';
 g.drills??=fresh();
 const row=g.drills[column(run.relaxed)],prev=row[run.index];
 const record=!prev||run.ms<prev.ms||run.ms===prev.ms&&run.harm<prev.harm;
 const clean=!run.harm&&(!prev?.clean||run.ms<prev.clean);
 const best={ms:record?run.ms:prev.ms,harm:record?run.harm:prev.harm,
  clean:clean?run.ms:prev?.clean||0,count:Math.min(999999999,(prev?.count||0)+1)};
 if(run.parts.every(Boolean)&&(!prev?.route||run.ms<pace.total(prev.route)||record&&run.ms===pace.total(prev.route)))best.route=run.parts;
 else if(prev?.route)best.route=prev.route;
 row[run.index]=best;
 return {done:true,best,record,clean,prev}
}
const api={titles,fresh,read,clock,column,start,launch,next,lose,settle};
if(typeof module!=='undefined')module.exports=api;else root.TideDrills=api
})(globalThis);
