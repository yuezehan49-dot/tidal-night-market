/* 对白阅读。计时器最多换一句，永远不能完成一段戏、做决定或代按互动。 */
((host)=>{
'use strict';
const rates=[.75,1,1.5,2];
function pace(text,rate=1){
 const symbols=Array.from(text);
 const emphasis=symbols.filter(ch=>/[。！？…]/.test(ch)).length;
 const pauses=symbols.filter(ch=>/[，、：；]/.test(ch)).length;
 const length=symbols.filter(ch=>!/[\s。！？…，、：；“”「」]/.test(ch)).length;
 const duration=1.48+length*.168+Math.min(.94,emphasis*.22+pauses*.12);
 return Math.max(1.32,Math.min(18,duration/(rates.includes(rate)?rate:1)))
}
function create(lines,start=0,rate=1){
 if(!Array.isArray(lines)||!lines.length||!Number.isInteger(start)||start<0||start>=lines.length)return null;
 let index=start,read=start,blocked=false,playing=false,progress=0,duration=1,speed=rates.includes(rate)?rate:1;
 function enter(i,wait=false){
  if(!Number.isInteger(i)||i<0||i>=lines.length)return false;
  index=i;read=Math.max(read,i);progress=0;
  duration=pace(lines[index][1],speed);
  blocked=wait||index===lines.length-1;
  if(blocked)playing=false;
  return true
 }
 function tick(dt,visible=true){
  if(!visible)playing=false;
  if(!playing||blocked||progress>=1||!Number.isFinite(dt)||dt<=0)return false;
  progress=Math.min(1,progress+Math.min(dt,.125)/duration);
  if(progress>=1){blocked=true;return true}
  return false
 }
 enter(start);
 return {
  enter,tick,
  toggle(){if(!blocked)playing=!playing;return playing},
  pause(){playing=false},
  faster(){speed=rates[(rates.indexOf(speed)+1)%rates.length];duration=pace(lines[index][1],speed);return speed},
  pages(n=0){
   const size=3,total=Math.ceil((read+1)/size),part=Math.min(total-1,Math.max(0,Number.isInteger(n)?n:0)),first=part*size;
   return {total,part,first,entries:lines.slice(first,Math.min(read+1,first+size)).map(([who,text],j)=>({i:first+j,who,text}))}
  },
  get current(){return index},get farthest(){return read},get blocked(){return blocked},
  get playing(){return playing},get speed(){return speed},get progress(){return progress}
 }
}
const api={create,pace,rates};
if(typeof module!=='undefined')module.exports=api;else host.TideReader=api
})(globalThis);
