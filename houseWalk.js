/* 老屋是两条独立的横向步行线。位置只属于本次进屋，不覆盖外面的码头坐标。 */
((root)=>{
'use strict';
const {min,max,abs,round,sign}=Math;
const left=38,right=600,limit=x=>max(left,min(right,x));
const start=()=>({x:319,dir:1,walking:false,stride:0,goal:null});
const keys={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1,ShiftLeft:0,ShiftRight:0};
function nearest(x,spots){
 let match=null,d=51;
 for(const spot of spots){
  const dist=abs(x-spot.x);
  if(dist<d){match=spot;d=dist}
 }
 return match
}
function motion(actor){
 const down=new Map();
 function aim(x){
  if(!Number.isFinite(x))return;
  down.clear();actor.goal=limit(x)
 }
 function cancel(){
  down.clear();actor.walking=false;actor.goal=null
 }
 function press(code,axis){
  if(![-1,0,1].includes(axis)||down.has(code))return;
  if(axis)actor.goal=null;
  down.set(code,{axis,used:false})
 }
 function release(code,aborted=false){
  const k=down.get(code);if(!k)return;
  down.delete(code);
  // 很短的轻点可能完全落在两次动画帧之间。
  if(!aborted&&k.axis&&!k.used&&!down.size){
   actor.x=limit(actor.x+k.axis*7);actor.dir=k.axis
  }
 }
 function tick(dt){
  if(!Number.isFinite(dt)||dt<=0)return;
  let axis=0,fast=false;
  for(const cmd of down.values()){
   axis+=cmd.axis;cmd.used=true;if(!cmd.axis)fast=true
  }
  const dest=actor.goal,pace=dest!=null?205:fast?243:151;
  const step=min(.09,dt)*pace,x=actor.x;
  if(dest!=null){
   const dist=dest-x;
   actor.x=x+sign(dist)*min(abs(dist),step);
   if(abs(dist)<=step){actor.x=dest;actor.goal=null}
  }else actor.x=limit(x+sign(axis)*step);
  actor.walking=x!==actor.x;
  if(actor.walking){actor.dir=sign(actor.x-x);actor.stride+=abs(actor.x-x)/149}
 }
 return {tick,aim,cancel,press,release}
}
function bind(el,canvas,actor){
 const player=motion(actor),hint=el.querySelector('.rw-use'),text=hint?.querySelector('b'),mark=el.querySelector('.rw-mark');
 const anchors=[...el.querySelectorAll('.room-spot')].map(v=>({x:parseFloat(v.style.left)*6.4,
  button:v.querySelector('button'),node:v}));
 function add(x,query){
  const button=el.querySelector(query);
  if(button)anchors.push({x,button,node:button})
 }
 add(40,'footer .action:last-child');
 add(569,'.room-coins .action');
 if(!nearest(319,anchors))add(319,'footer .action:first-child');
 if(!nearest(570,anchors))add(559,'footer .action:nth-last-child(2)');
 let near,last=-1,goal=-1;
 function paint(){
  const x=round(actor.x);
  if(x!==last){
   last=x;el.dataset.x=x;
   const spot=nearest(actor.x,anchors);
   if(near!==spot){
    near?.node.classList.remove('rw-near');
    near=spot;near?.node.classList.add('rw-near');
    if(hint){
     hint.disabled=!near;
     text.textContent=near?near.button.textContent.trim():'点地面走动'
    }
   }
  }
  if(mark&&goal!==actor.goal){
   goal=actor.goal;mark.hidden=goal===null;
   if(!mark.hidden)mark.style.left=goal/6.4+'%'
  }
 }
 const use=()=>{if(near){player.cancel();near.button.click()}};
 if(hint)hint.addEventListener('click',use);
 el.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const btn=e.target.closest('[data-room-move]');
  if(btn){
   e.preventDefault();btn.setPointerCapture(e.pointerId);
   player.press(e.pointerId,+btn.dataset.roomMove);return
  }
  if(e.target.closest('button,footer,.room-heading,.room-coins,.rw-instruction,.room-spot'))return;
  e.preventDefault();
  const x=root.TidePad.point(e,canvas).x*640;
  player.aim(x);paint()
 });
 for(const k of ['pointerup','pointercancel','lostpointercapture']){
  el.addEventListener(k,e=>{player.release(e.pointerId,k!=='pointerup');paint()})
 }
 paint();
 return {
  room:true,pause(){player.cancel();paint()},
  keydown(e){
   if(Object.hasOwn(keys,e.code)){
    if(!e.repeat)player.press(e.code,keys[e.code]);return true
   }
   if(e.code==='KeyU'&&el.querySelector('.room-coins .action')){
    if(!e.repeat)el.querySelector('.room-coins .action').click();return true
   }
   if(hint&&(e.code==='KeyE'||(['Space','Enter'].includes(e.code)&&!e.target?.closest?.('button')))){
    if(!e.repeat)use();return true
   }
   return false
  },
  keyup(e){player.release(e.code);paint()},
  tick(dt){if(el.isConnected){player.tick(dt);paint()}}
 }
}
function controls(){
 return '<div class="rw-instruction"><span class="keys-only">A D 走动</span>'+
  '<button class="rw-use" type="button"><span class="keys-only">E　</span><b></b></button></div>'+
  '<button type="button" data-room-move="-1" aria-label="向左走" class="touch-only rw-dir">◀</button>'+
  '<button type="button" data-room-move="1" aria-label="向右走" class="touch-only rw-dir">▶</button>'+
  '<span class="rw-mark" aria-hidden="true" hidden></span>'
}
const api={start,nearest,motion,left,right,bind,controls};
if(typeof module!=='undefined')module.exports=api;else root.TideHouseWalk=api
})(globalThis);
