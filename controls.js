/* 屏幕坐标、画布坐标和触屏摇杆都在这里换算。 */
((host)=>{
'use strict';
function local(rect,x,y,turned=false){
 const u=(x-rect.left)/Math.max(1,rect.width),v=(y-rect.top)/Math.max(1,rect.height);
 return turned?{x:v,y:1-u}:{x:u,y:v}
}
function point(event,elem){
 return local(elem.getBoundingClientRect(),event.clientX,event.clientY,document.body.classList.contains('turned'))
}
// 按当前界面上真实的按钮位置移动焦点。旋转显示时先把屏幕坐标还原到游戏方向。
function neighbor(rects,index,key,turned=false){
 if(!rects.length)return -1;
 if(index<0||!rects[index])return 0;
 const horizontal=key==='ArrowRight'||key==='ArrowLeft';
 const sign=key==='ArrowUp'||key==='ArrowLeft'?-1:1;
 const box=b=>{
  let x=b.left+b.width/2,y=b.top+b.height/2,w=b.width,h=b.height;
  if(turned){[x,y]=[y,-x];[w,h]=[h,w]}
  return horizontal?{a:x*sign,b:y,w,h}:{a:y*sign,b:x,w:h,h:w}
 };
 const here=box(rects[index]);let best=Infinity,target=index;
 rects.forEach((rect,i)=>{
  if(i===index)return;
  const r=box(rect);
  const ahead=r.a-here.a,offset=Math.abs(r.b-here.b);
  if(ahead<Math.max(1,Math.min(here.w,r.w)*.41))return;
  const gap=Math.max(0,ahead-(r.w+here.w)/2);
  const cross=Math.max(0,offset-(r.h+here.h)/2);
  if(cross>Math.max(ahead*1.1,here.h*.9))return;
  const score=gap+ahead*.36+offset*.44+cross*2.4;
  if(score<best){best=score;target=i}
 });
 return target
}
function vector(pos){
 const x=(pos.x-.5)*2,y=(pos.y-.5)*2,d=Math.hypot(x,y);
 if(d<.19)return {dx:0,dy:0,px:50,py:50};
 const reach=29/Math.max(d,1);
 let dx=x/d,dy=y/d;
 // 手指略偏仍可保持正向游动，斜向不额外提速。
 if(Math.abs(dx)<.17){dx=0;dy=Math.sign(dy)}else if(Math.abs(dy)<.17){dy=0;dx=Math.sign(dx)}
 return {dx,dy,px:50+x*reach,py:50+y*reach}
}
// 系统可能在按下和捕获之间撤销触点。先确认捕获，再改移动和出招状态。
function capture(e,element){
 if(e.pointerId==null||e.button>0)return false;
 try{element.setPointerCapture?.(e.pointerId);return true}catch{return false}
}
function make(elem,stop){
 const knob=elem.firstElementChild;
 const pad={id:null,dx:0,dy:0};
 function move(e){
  if(pad.id!==e.pointerId)return;
  const p=vector(point(e,elem));pad.dx=p.dx;pad.dy=p.dy;
  knob.style.left=p.px+'%';knob.style.top=p.py+'%'
 }
 function release(e){
  if(e&&pad.id!==e.pointerId)return;
  if(pad.id===null)return;
  pad.id=null;pad.dx=pad.dy=0;knob.style.left=knob.style.top='50%';
  elem.classList.remove('held');stop()
 }
 function start(e){
  if(pad.id!==null||!capture(e,elem))return;
  e.preventDefault();pad.id=e.pointerId;
  elem.classList.add('held');stop();move(e)
 }
 elem.addEventListener('pointermove',move);
 elem.addEventListener('lostpointercapture',release);
 return Object.assign(pad,{start,release})
}
// 出招和移动可以各占一根手指。第二次按在同一个出招键上不能接管第一根手指。
function grip(){
 let owner=null;
 return {
  get active(){return owner!==null},
  begin(e,element){
   if(owner!==null||!capture(e,element))return false;
   owner=e.pointerId;return true
  },
  end(e){
   if(owner===null||e.pointerId!==owner)return '';
   owner=null;
   return e.type==='pointerup'?'release':'cancel'
  },
  reset(){owner=null}
 }
}
// 只把菜牌上的现有按钮交给键盘。换料重绘、退出小摊或打开其他面板都会释放这一组键。
function stallKeys(board){
 const byCode=new Map();
 const bind=(key,button)=>{
  if(!button)return;
  button.setAttribute('aria-keyshortcuts',key);
  byCode.set((/[0-9]/.test(key)?'Digit':'Key')+key,button)
 };
 board.querySelectorAll('.stockpick').forEach((b,i)=>bind(String(i+1),b));
 const targets={O:'.ss-agenda',T:'.ss-rush',Y:'.ss-relay',G:'.reg-line .action',Z:'.ss-today',R:'.ss-recipe',V:'.ss-decor'};
 for(const [key,selector] of Object.entries(targets))bind(key,board.querySelector(selector));
 return {pause(){},tick(){},keydown({code,repeat}){
  const button=byCode.get(code);
  // 5 至 9 没有对应的鱼货，不能落到通用的数字选项上误开灶。
  if(!button)return /^Digit[0-9]$/.test(code);
  if(!repeat&&!button.disabled)button.click();
  return true
 }}
}
const api={local,point,vector,make,neighbor,stallKeys,grip,capture};
if(typeof module!=='undefined')module.exports=api;else host.TidePad=api
})(globalThis);
