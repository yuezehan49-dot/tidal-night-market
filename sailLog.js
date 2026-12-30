/* 航行中的断点只记操舵和技能。用当天同一条航道重演，货、礁、船体和冷却均由实战生成。 */
((root)=>{
'use strict';
const Channel=typeof module!=='undefined'?require('./channel'):root.TideChannel;
const L=typeof module!=='undefined'?require('./living'):root.TideLiving;
const hz=90;
// 最慢全程不足 23 秒。步数和同一时刻能留下的指令都有上界。
const limit=23*hz;
function fail(){throw TypeError('航行进度与当日航线不符')}
function check(g,route){
 if(!['B','C'].includes(route)||!g.route||!L.isOpen(g,route))fail()
}
function create(g,route,{slow=false,hints=slow,bg,still=false,sound,onFinish}={},saved=null){
 check(g,route);
 const stamp=route==='B'&&g.bonds.turtle.done;
 const settled=L.paid(g,route)?g.paper[route].last:0;
 let active=!saved,tick=0,part=0;
 const log=[];
 const ship=Channel.create({route,day:g.day,stamp,steady:slow,bg,still,
  sound:id=>{if(active)sound?.(id)},onFinish:r=>{if(active)onFinish?.(r)}});
 const s=ship.state;
 function run(end){
  while(tick<end&&s.active){tick++;ship.update(1/hz)}
 }
 function update(dt){
  if(!s.active||!Number.isFinite(dt)||dt<=0)return;
  const elapsed=part+Math.min(40,dt)*hz,whole=Math.floor(elapsed);
  part=elapsed-whole;run(tick+whole)
 }
 // 拖动时同一步的多次改道只看最终目标。技能不和转向互相覆盖。
 function remember(used=false){
  const last=log.at(-1);
  if(last?.[0]===tick){
   last[1]=s.lane;if(used)last[2]=1;
   if(!last[2]&&(log.at(-2)?.[1]??1)===s.lane)log.pop()
  }else log.push([tick,s.lane,Number(used)])
 }
 function move(kind){return value=>{
  const old=s.lane;ship[kind](value);
  if(old!==s.lane)remember()
 }}
 function special(){
  if(!ship.special())return false;
  remember(true);return true
 }
 if(saved){
  if(saved.day!==g.day||saved.route!==route||typeof slow!=='boolean'||typeof hints!=='boolean'||
   saved.stamp!==stamp||saved.settled!==settled||!Number.isSafeInteger(saved.tick)||saved.tick<0||saved.tick>limit||
   !Number.isFinite(saved.part)||saved.part<0||saved.part>=1||
   !Array.isArray(saved.log)||saved.log.length>saved.tick+1)fail();
  for(const e of saved.log){
   if(!Array.isArray(e)||e.length!==3||!e.every(Number.isSafeInteger))fail();
   const [at,lane,used]=e;
   if(at<0||at<=(log.at(-1)?.[0]??-1)||at>saved.tick||lane<0||lane>2||used<0||used>1||!used&&lane===s.lane)fail();
   run(at);if(!s.active)fail();
   ship.shift(lane);if(used&&!ship.special())fail();
   log.push([at,lane,used])
  }
  run(saved.tick);part=saved.part;
  if(!s.active||s.score!==saved.score||s.hp!==saved.hp||Math.floor(s.progress*100)!==saved.percent)fail();
  active=true
 }
 function record(){
  if(!s.active)fail();
  return {route,day:g.day,slow,stamp,hints:boat.hints,settled,tick,part,log:log.map(e=>e.slice()),
   score:s.score,hp:s.hp,percent:Math.floor(s.progress*100)}
 }
 const boat={state:s,draw:ship.draw,update,steer:move('steer'),shift:move('shift'),point:move('point'),special,hints,record};
 return boat
}
function resume(g,mark,options={}){
 if(!mark||Array.isArray(mark)||typeof mark!=='object')fail();
 const {route,slow,hints}=mark;
 if(typeof slow!=='boolean'||typeof hints!=='boolean')fail();
 return create(g,route,{...options,slow,hints},mark)
}
function read(raw,g){
 const data=resume(g,raw).record();
 if(Object.keys(raw).length!==Object.keys(data).length)fail();
 return data
}
function label(mark){
 const d=L.descriptions[mark.route];
 return d.name+' · '+mark.score+' '+d.item+' · '+mark.percent+'%'
}
const api={create,resume,read,label};
if(typeof module!=='undefined')module.exports=api;else root.TideSailLog=api
})(globalThis);
