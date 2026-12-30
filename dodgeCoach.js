/* 本局受击复盘。暂停画面来自原战斗，自己练时另启一份同阶段物理状态。 */
((host)=>{
'use strict';
const {max,min,round,abs}=Math;
const clamp=(n,a,b)=>max(a,min(n,b));
const gates=['中闸','左闸','右闸'],mines=['废铁箱','齿轮','铁管'];
function describe(clip){
 const {kind,source:q,frames}=clip;
 const start=frames[0].state;
 const name=kind==='gate'?gates[q.gate]+'黑水':kind==='wave'?'核心冲击':'下沉的'+mines[q.kind];
 const hint=kind==='gate'?'红灯亮后，横游到红线外，别急着追关节。':kind==='wave'?'红灯记住了原来的位置。横移到两条水柱之间，等黑水散尽。':
  start.trapped?'先往右钻出金色网口，再绕开下沉的废铁。':'看准废铁的下沉方向，从侧面绕开。';
 return {name,hint,loss:clip.before-clip.after}
}
function sample(clip,t){
 const list=clip.frames;
 let lo=0,hi=list.length-1;
 while(lo<hi){
  const mid=(lo+hi+1)>>1;
  if(list[mid].state.time<=t)lo=mid;else hi=mid-1
 }
 return list[lo]
}
// 只给出在本次受击条件下实际游得过去的提示点。二次模拟也不触发任何主线回调。
function recommend(b,clip){
 const first=clip.frames[0],s=first.state;
 const points=[];
 function add(x,y){
  x=clamp(round(x),38,602);y=clamp(round(y),s.trapped?242:s.stage===2?183:119,285);
  if(abs(s.x-x)+abs(s.y-y)<42||points.some(p=>p.x===x&&p.y===y))return;
  points.push({x,y})
 }
 if(s.trapped)add(495,252);
 const away=s.x<clip.source.x?-1:1;
 for(const d of [102,-102,144,-144,68,-68]){
  add(s.x+d*away,s.y);
  if(s.stage===1)add(s.x+d*away,130)
 }
 if(s.stage===1){add(170,115);add(475,120);add(325,289)}
 for(const point of points){
  let ok=true;
  for(const rate of [60,20]){
   const trial=b.dodge(first),dt=1/rate;
   while(trial.state.time+1e-7<clip.until&&trial.state.hp===clip.before){
    trial.update(min(dt,clip.until-trial.state.time),{target:point})
   }
   if(trial.state.hp!==clip.before){ok=false;break}
  }
  if(ok)return point
 }
 return null
}
function open(b){
 if(!b?.impacts?.length)return null;
 const clips=b.impacts,points=[],r={index:clips.length-1,count:clips.length,speed:.5,paused:false,mode:'watch',guided:true};
 function select(index){
  if(!Number.isInteger(index)||index<0||index>=clips.length)return false;
  const clip=clips[index];
  r.index=index;r.clip=clip;r.time=clip.start;r.paused=false;r.mode='watch';r.focus=null;r.test=null;
  r.note=describe(clip);
  if(!(index in points))points[index]=recommend(b,clip);
  r.point=points[index];return true
 }
 function seek(fraction){
  if(!Number.isFinite(fraction))return;
  r.mode='watch';r.paused=true;r.focus=null;r.test=null;
  const c=r.clip;
  r.time=fraction>=1?c.at:c.start+(c.at-c.start)*clamp(fraction,0,1)
 }
 function prepare(){
  r.mode='ready';r.paused=false;r.focus=null;r.time=r.clip.start;
  r.test=b.dodge(r.clip.frames[0])
 }
 function aim(x,y){
  if(!['ready','try'].includes(r.mode)||!Number.isFinite(x)||!Number.isFinite(y))return false;
  r.focus={x:clamp(x,26,614),y:clamp(y,110,293)};
  r.mode='try';r.paused=false;return true
 }
 function move(){
  if(r.mode!=='ready'&&r.mode!=='try')return false;
  r.focus=null;r.mode='try';r.paused=false;return true
 }
 function toggle(){
  if(r.mode==='ready')r.mode='try';
  else if(r.mode==='won'||r.mode==='lost'){prepare();return}
  else if(r.mode==='watch'&&r.time>=r.clip.at){r.time=r.clip.start;r.paused=false}
  else r.paused=!r.paused
 }
 function pause(){if(r.mode==='watch'||r.mode==='try')r.paused=true}
 function speed(){r.speed=r.speed===.5?1:r.speed===1?.25:.5}
 function tick(dt,dx=0,dy=0){
  if(r.paused||!Number.isFinite(dt)||dt<=0)return false;
  const step=min(.1,dt)*r.speed;
  if(r.mode==='watch'){
   r.time=min(r.time+step,r.clip.at);
   if(r.time>=r.clip.at)r.paused=true
  }else if(r.mode==='try'){
   r.test.update(min(step,r.clip.until-r.time),{dx,dy,target:r.focus});
   r.time=r.test.state.time;
   if(r.test.state.hp<r.clip.before)r.mode='lost';
   else if(r.time>=r.clip.until-1e-7)r.mode='won'
  }else return false;
  return true
 }
 function current(){
  const live=r.mode!=='watch',duration=(live?r.clip.until:r.clip.at)-r.clip.start;
  const f=live?null:sample(r.clip,r.time);
  return {live,f,s:live?r.test.state:f.state,progress:clamp((r.time-r.clip.start)/duration,0,1),duration}
 }
 select(r.index);return {r,select,seek,prepare,aim,move,toggle,pause,speed,tick,current}
}
const api={open,describe,recommend};
if(typeof module!=='undefined')module.exports=api;else host.TideDodgeCoach=api
})(globalThis);
