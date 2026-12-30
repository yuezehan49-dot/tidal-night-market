/* 珊瑚扣、航海日志和铜怀表的短程打捞。航标顺序由任务决定，结算只提交一件指定失物。 */
((root)=>{
'use strict';
const node=typeof module!=='undefined',F=node?require('./bonds'):root.TideBonds;
const S=node?require('./street'):root.TideStreet;
const Y=node?require('./revival'):root.TideRevival;
const {hypot,cos,sin,max,min,round}=Math;
const routes={
 supper:[[137,71],[302,197],[487,149]],king:[[174,203],[339,74],[504,189]],turtle:[[152,76],[337,193],[502,113]],keeper:[[155,145],[326,69],[502,214]]
};
const limit=(n,a,b)=>Math.min(b,Math.max(a,n));
function begin(g,key,{relaxed=false,steady=false,change=()=>{}}={}){
 const meal=key==='supper';
 if(!Object.hasOwn(routes,key)||(meal?!S.available(g,1):F.goal(g,key).type!=='search'))return null;
 const job=meal?{item:'墨汁面 × 2',depth:1}:F.jobs[key],air=(relaxed?90:55)+(g.tank?15:0)+(Y.has(g,1)?18:0);
 const s={key,job,meal,t:0,day:g.day,stage:0,air,maxAir:air,relaxed,steady,held:false,hold:0,marker:null,auto:false,paused:false,done:'',
  target:routes[key].map(([x,y])=>({x,y})),p:{x:56,y:129,dir:1},status:'',cool:0,eddies:[],near:false};
 const anchor=()=>s.target[s.stage]||null;
 const range=()=>s.stage===2?(Y.has(g,2)?47:33):26;
 const alive=()=>!s.done&&!s.paused;
 const cancel=()=>{s.held=false;s.hold=0};
 const message=(m,ttl=1.1)=>{s.status=m;s.cool=ttl};
 function close(result='返航'){
  if(s.done)return false;s.done=result;s.marker=null;s.auto=false;s.paused=false;cancel();return true
 }
 function pause(flag=true){
  if(s.done)return false;s.paused=!!flag;s.held=false;return true
 }
 function guide(){
  if(!alive())return false;s.marker=null;s.auto=true;return true
 }
 function point(x,y){
  if(!alive()||!Number.isFinite(x)||!Number.isFinite(y))return false;
  const a=anchor();if(hypot(x-a.x,y-a.y)<38)return guide();
  s.auto=false;s.marker={x:limit(x,25,551),y:limit(y,37,237)};return true
 }
 function press(flag){
  if(!flag){s.held=false;return false}
  if(!alive())return false;
  if(!s.near){guide();return false}
  s.held=true;return true
 }
 function raise(dt){
  if(!alive()||!s.near||!Number.isFinite(dt)||dt<=0)return false;
  s.hold=min(1,s.hold+dt/(s.relaxed?.74:1.18));
  if(s.hold<1)return true;
  if(s.day!==g.day||!(meal?S.complete(g,1,0,s.day,'dive'):F.found(g,key,'search'))){close('任务已更新');return false}
  close(meal?'已送达':'已打捞');change('found',s);return true
 }
 function step(dt,input={}){
  if(!alive()||!Number.isFinite(dt)||dt<=0)return;
  dt=min(dt,.085);s.t+=dt;s.cool=max(0,s.cool-dt);s.air=max(0,s.air-dt);
  if(!s.air){close('氧气用完');return}
  const p=s.p,a=anchor();let x=Number.isFinite(input.x)?input.x:0,y=Number.isFinite(input.y)?input.y:0;
  if(x||y){s.auto=false;s.marker=null}
  const target=s.auto?a:s.marker;
  if(target){
   const gap=target===a?range()*.52:2;
   if(hypot(target.x-p.x,target.y-p.y)>gap){x=target.x-p.x;y=target.y-p.y}else if(!s.auto)s.marker=null
  }
  s.eddies=[0,1].map(i=>({x:243+i*169,y:132+(steady?36:68)*sin(s.t*(.86+.27*i)+i*2.6),r:26}));
  const whirl=s.eddies.find(e=>hypot(e.x-p.x,e.y-p.y)<e.r+9);
  const scale=(147+(g.fishBook.suit||0)*10)*(whirl&&!relaxed?.57:1)/max(1,hypot(x,y));
  if(whirl&&!relaxed){p.y+=dt*35*cos(s.t*4);message('涡流减速，沿航标前进',.42)}
  p.x=limit(p.x+x*scale*dt,24,552);p.y=limit(p.y+y*scale*dt,34,232);
  if(absX(x))p.dir=x>0?1:-1;
  const near=hypot(a.x-p.x,a.y-p.y)<=range();
  if(s.stage<2&&near){
   s.stage++;s.marker=null;message(s.stage===2?meal?'到了 15 米礁石，把两份面交给海王':'线索齐了，去打捞发光的失物':'找到第一处，再跟下一道光',1.24);change('mark',s)
  }
  s.near=s.stage===2&&near&&a===anchor();
  if(!s.near)cancel();
  else if(s.held)raise(dt)
 }
 return {s,anchor,step,guide,point,press,pause,close,range,raise}
}
const absX=x=>Math.abs(x)>.02;
const api={routes,begin};
if(node)module.exports=api;else root.TideRecovery=api
})(globalThis);
