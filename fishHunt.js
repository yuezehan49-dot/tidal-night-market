/* 鱼群自身的观察、预兆与换气窗口。网圈预览和收招共用判定，不另掷一次命中率。 */
((root)=>{
'use strict';
const Run=typeof module!=='undefined'?require('./tideRun'):root.TideRun;
const {cos,sin,abs,max,min,hypot,round,floor}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
const forms=['school','patrol','ambush','flight'];
const names={school:'群游',patrol:'巡游',ambush:'伏击',flight:'逃跑'};
const deepKinds=[0,0,1,2,1,0,1,2,0,2,0,2,2,1,3,3,1,3,2,1,0,3,2,3,2,1,2,1,3,1,3,2];
const words={gather:'合群',turn:'折返',rest:'换气',dash:'冲刺',warn:'蓄势',stalk:'潜伏',flee:'脱逃',swim:'巡游',slow:'缓游',stun:'震停'};
const types=['','渔网','鱼叉','声波炮','潮汐之心'];
const isOpen=f=>!!(f?.stun>0||f?.window);
// 第一叉压中绿区，留两秒连刺。第二叉开始瞄准时冻结绿区，避免蓄力过程中突然收窄。
const bands=[{lo:.42,hi:.78},{lo:.29,hi:.91},{lo:.21,hi:.87},{lo:.14,hi:.95}];
const linked=s=>s.charging?!!s.linkAim:s.linkTime>0;
const green=s=>bands[(s.run?.relaxed?1:0)+(linked(s)?2:0)];
const charged=s=>s.weapon===2&&s.charging&&s.charge>=green(s).lo&&s.charge<=green(s).hi;
const surround=s=>s.hunting&&s.weapon===1&&(s.mark?.ref?.stun>0||s.mark?.ref?.ai?.move==='gather');
const toNet=s=>s.hunting&&s.weapon===3&&s.mark?.ref?.stun>0;
const counter=f=>f?.ai?.move==='warn'||f?.ai?.move==='dash';
const suggest=f=>({school:1,patrol:2,ambush:3,flight:3})[f?.ai?.type]||1;
function timing(f,r){
 const a=f?.ai;if(!a)return null;
 const pulse=(name,remain,span,ready=false)=>{
  const left=clamp(remain,0,span);
  return {name,left,span,ready,fill:ready?left/span:1-left/span}
 };
 if(f.stun>0)return pulse('震停',f.stun,a.stunTime||1.68,true);
 if(a.move==='slow')return r.calm>0?pulse('平静',r.calm,12,true):null;
 if(a.move==='flee')return f.spook>0?pulse('受惊',f.spook,.54):null;
 // 合群与折返直接读本帧的正弦相位，不在玩家开表时另起一个计时器。
 const speed=(r.relaxed?.8:1)*(r.pool?1.08:1);
 if(a.type==='school'||a.type==='patrol'){
  if(!Number.isFinite(a.phase))return null;
  const school=a.type==='school',period=school?2*Math.PI:Math.PI,half=school?Math.acos(.58):Math.asin(.32);
  const pos=(a.phase+half+period*.5)%period,rate=(school?1.72:.86)*speed;
  const name=school?'合群':'折返';
  return pos<2*half?pulse(name,(2*half-pos)/rate,2*half/rate,true):
   pulse('等'+name,(period-pos)/rate,(period-2*half)/rate)
 }
 const ambush=a.type==='ambush';
 if(a.move==='warn')return pulse(ambush?'将扑来':abs(a.hy)>1?a.hy<0?'将上窜':'将下潜':'将逃走',a.wait,(ambush?.56:.35)*(r.relaxed?1.45:1));
 if(a.move==='dash')return pulse('冲刺',a.wait,ambush?.41:.51);
 if(a.move==='rest')return pulse('换气',a.wait,r.relaxed?1.35:.96,true);
 return null
}
const deepType=id=>forms[deepKinds[id]];
function init(r,fish,allowRare,rank=3){
 const rand=Run.rng(r.seed^0x123456),pods=[];
 for(const [i,f] of fish.entries()){
  if(f.first||f.lampIndex!=null||f.migrant!=null)continue;
  const type=r.pool?deepType(f.id):forms[f.id],origin=f.homeX??f.x,lane=f.homeY??f.home??f.y;
  const a=f.ai={type,origin,lane,theta:rand(0,6.28),wait:rand(.14,.49),move:'swim',age:0,flank:0};
  if(type==='school'){
   let group=pods.find(q=>abs(q.y-lane)<96&&abs(q.x-origin)<265&&q.members<4);
   if(!group){group={x:origin,y:lane,members:0,t:a.theta};pods.push(group)}
   a.pod=group;a.slot=group.members++
  }
  f.window=false;f.stun=0;f.spook=0
 }
 if(!allowRare||r.pool)return;
 // 每趟有一尾保底，另外两层各有独立机会。不会将送货鱼、领路鱼或救援目标改成稀有鱼。
 // 保底从当前等级可捕的水层抽，额外异色仍能预告高阶鱼种。
 const unlocked=fish.filter(f=>f.ai&&f.id<=rank);
 const bands=[0,1,2].filter(i=>unlocked.some(f=>Run.at(f.y)===i));
 const lucky=bands[floor(rand(0,bands.length))];
 for(let i=0;i<3;i++){
  if(i!==lucky&&rand()>[.15,.29,.47][i])continue;
  const eligible=(i===lucky?unlocked:fish).filter(f=>f.ai&&Run.at(f.y)===i);
  const f=eligible[floor(rand(0,eligible.length))];
  if(f)f.rare=true
 }
}
// 预警时定下方向。伏击鱼预判玩家的泳速，玩家改向可以骗过它。
// 逃跑鱼遇到礁壁会沿着有空隙的一侧窜开，避免顶在墙上反复空冲。
function commitDash(a,f,p,r){
 const ambush=a.type==='ambush',dir=ambush?1:-1;
 const dx=p.x-f.x+(ambush?clamp((p.vx||0)*.23,-30,30):0);
 const dy=p.y-f.y+(ambush?clamp((p.vy||0)*.23,-30,30):0);
 a.hx=abs(dx)<(ambush?2:12)?f.dir:dir*Math.sign(dx);a.hy=clamp(dir*dy/max(1,hypot(dx,dy)),-.67,.67);
 if(ambush||!r.rocks)return;
 const future=f.x+a.hx*70,open=x=>clamp(x,34,606);
 if(abs(future-open(Run.project(r,future,f.y,23)))<24)return;
 const room=side=>{
  const y=clamp(f.y+side*65,max(r.pool?60:62,a.lane-72),min(r.pool?282:1070,a.lane+72));
  return abs(y-f.y)-abs(future-open(Run.project(r,future,y,23)))+(dy*side<0?16:0)
 };
 a.hy=room(-1)>room(1)?-1.35:1.35;a.hx*=.28
}
// 每条鱼保有自己的追逃计时，被惊扰后重返原水层。

function swim(f,p,r,t,dt,quiet=false,slow=false){
 const a=f.ai;
 if(!a)return false;
 const dx=p.x-f.x,dy=p.y-f.y,d=hypot(dx,dy);
 const speed=f.speed*(f.rare?1.18:1),alarm=!quiet&&!r.calm&&d<(a.type==='flight'?131:106);
 let vx=0,vy=0,move='swim';
 const seek=(x,y,rate)=>{vx=clamp((x-f.x)*2,-rate,rate);vy=clamp((y-f.y)*2,-rate,rate)};
 const rate=(r.relaxed?.8:1)*(r.pool?1.08:1);
 f.spook=max(0,f.spook-dt);f.stun=max(0,f.stun-dt);
 const signal=a.move;a.age+=dt;
 if(f.stun>0){move='stun';a.wait=.28}
 else if(f.spook>0||f.run>0){
  vx=(f.run>0?f.dir:f.x<p.x?-1:1)*speed*3.6;vy=sin(a.theta+t)*21;move='flee'
 }else if(a.type==='school'){
  const b=a.pod,beat=t*1.72*rate+b.t,squeeze=(1+cos(beat))*.5;
  a.phase=beat;
  const center=b.x+sin(t*.51*rate+b.t)*99;
  const gap=27+44*squeeze,slot=a.slot-(b.members-1)/2;
  seek(center+slot*gap,b.y+slot*(9+12*squeeze)+12*sin(t*1.18+b.t+a.slot*.42),speed*3.1);
  if(squeeze<.21)move='gather'
 }else if(a.type==='patrol'){
  const phase=t*.86*rate+a.theta;
  a.phase=phase;
  const u=cos(phase),w=49+speed*1.67;
  seek(a.origin+sin(phase)*w,a.lane+sin(phase*2)*16,speed*2.05);
  if(abs(u)<.32)move='turn'
 }else{
  const ambush=a.type==='ambush';
  a.wait=max(0,a.wait-dt);
  if(!a.wait){
   if(signal==='warn'){a.wait=ambush?.41:.51;a.action='dash'}
   else if(signal==='dash'){a.wait=r.relaxed?1.35:.96;a.action='rest'}
   else if(signal==='rest'){a.wait=.49;a.action='swim'}
   else if(alarm){
    a.action='warn';a.wait=(ambush?.56:.35)*(r.relaxed?1.45:1);
    commitDash(a,f,p,r)
   }else a.action='swim'
  }
  move=a.action||'swim';
  if(move==='warn'){
   vx=sin(t*18)*4;vy=cos(t*18)*4
  }else if(move==='dash'){
   vx=a.hx*(ambush?175:148)*rate;vy=a.hy*98*rate
  }else if(move==='rest'){
   vx=f.dir*3;vy=sin(t*5)*8
  }else{
   const phase=t*(ambush?.66:1.26)*rate+a.theta;
   seek(a.origin+sin(phase)*(ambush?18:61),a.lane+cos(phase)*13,speed*1.61);
   if(ambush)move='stalk';
   else if(abs(cos(phase))<.32)move='turn'
  }
 }
 if((r.calm>0||slow)&&move!=='stun'){vx*=.48;vy*=.48;move='slow'}
 if(r.active?.[1]){vx*=.8;vy*=.8}
 if(move!==signal)a.age=0;
 a.move=move;
 f.surge=move==='dash'||move==='flee';
 f.window=['stun','rest','turn','gather','slow'].includes(move);
 if(abs(vx)>2.8&&move!=='warn')f.dir=Math.sign(vx);
 const low=r.pool?60:62,high=r.pool?282:1070;
 f.x=clamp(f.x+vx*dt,34,606);
 f.swimY=clamp((f.swimY==null||abs(f.swimY-f.y)>20?f.y:f.swimY)+vy*dt,max(low,a.lane-72),min(high,a.lane+72));
 f.y=f.swimY;
 return true
}
function available(s,f,hand=false,wide=false){
 if(!f?.ai)return true;
 if(hand)return wide||!f.rare&&!f.surge||isOpen(f);
 if(s.weapon===4&&s.charge>=.85||charged(s)||isOpen(f))return true;
 if(f.rare)return false;
 if(f.surge&&s.weapon===1&&!s.run?.relaxed)return false;
 return true
}
function choose(s,pool,count){
 if(!count||!pool.length)return [];
 if(!s.hunting)return pool.slice(0,count);
 // 锁定优先。目标躲开时保留空位，不让旁鱼顶掉追踪的订单。
 if((s.mark||s.sighting)&&!available(s,pool[0]))return [];
 if(s.weapon===3||s.weapon===2)return available(s,pool[0])?[pool[0]]:[];
 return pool.filter(f=>available(s,f)).slice(0,count)
}
function bonus(s,f,n,hand=false,wide=false){
 if(!s.hunting||!f.ai)return false;
 if(hand)return wide&&(n>=2||f.rare);
 if(s.weapon===4)return false;
 if(s.weapon===2)return charged(s)||f.ai.move==='turn';
 if(s.weapon===1)return n>=2&&(f.ai.move==='gather'||f.stun>0&&surround(s))||f.rare&&isOpen(f);
 return f.ai.move==='warn'||f.ai.move==='rest'||f.ai.move==='dash'||f.stun>0
}
function reaction(s,all,chosen,focus){
 if(!s.hunting||!focus)return 0;
 // 震波反制按发射当帧判定。先记下范围再遍历，焦点被震停不会改变后面鱼的判定。
 const timed=counter(focus),radius=timed?124:93,seconds=timed?2.4:1.68;
 let count=0;
 for(const f of all){
  if(!f.ai||f.caught||chosen.includes(f)||f.id>s.rank)continue;
  if(s.weapon===3&&hypot(f.x-focus.x,f.y-focus.y)<=radius){
   f.stun=f.ai.stunTime=seconds;f.window=true;f.spook=0;f.surge=false;
   f.ai.move='stun';f.ai.action='swim';f.ai.wait=.28;count++
  }else if(f===focus&&!available(s,f)&&!s.run.relaxed){
   f.spook=.54;f.window=false
  }else if(s.weapon===1&&f.ai.type==='school'&&!s.run.relaxed&&hypot(f.x-s.x,f.y-s.worldY)<108&&f.ai.move!=='gather'){
   f.spook=.36
  }
 }
 return count
}
function hint(s,f){
 if(!s.hunting||!f?.ai)return '';
 const lead=(f.rare?'★ 异色':'')+names[f.ai.type]+' · ';
 if(s.charging&&s.weapon===2)return (linked(s)?'连刺':'鱼叉')+(charged(s)?' · 现在松手':s.charge>green(s).hi?' · 已过绿区':' · 绿区松手');
 if(s.weapon===2&&linked(s))return '连刺绿区加宽 · '+(Math.ceil(s.linkTime*10)/10).toFixed(1)+' 秒';
 if(s.weapon===3&&counter(f))return lead+'现在反制';
 if(surround(s))return lead+'合围收网';
 if(toNet(s))return lead+'换网合围';
 if(f.stun>0)return lead+'震停 '+(Math.ceil(f.stun*10)/10).toFixed(1)+' 秒 · 可收';
 if(f.rare&&!available(s,f)){
  return lead+['','等绿环再收','压绿区松手','先震停再捕','长按蓄满'][s.weapon]
 }
 if(f.rare)return lead+'绿环亮起 · 可捕';
 if(s.weapon===2)return lead+(f.ai.move==='turn'?'折返 · 可快刺':'按住瞄准 · 绿区松手');
 if(s.weapon===3)return lead+(['dash','warn','rest'].includes(f.ai.move)?'震波巧捕':'震停邻鱼');
 if(s.weapon===1)return lead+(f.surge?'冲刺中 · 稍等':f.ai.move==='gather'?'合群 · 收网':'近身网捕');
 return ''
}
function rings(c,f,x,y,t,steady,focus){
 if(!f.ai)return;
 const blink=steady?0:sin(t*5+f.phase);
 const dot=(u,v,w,h,color)=>{c.fillStyle=color;c.fillRect(round(x+u),round(y+v),w,h)};
 if(f.rare){
  for(const d of [-1,1]){
   dot(13*d-1,-12-2*blink,3,1,'#ffdb61');dot(13*d,-13-2*blink,1,3,'#fff7c7')
  }
  for(let i=-4;i<=4;i++){
   const w=5-abs(i);dot(-w,-19+i,2*w+1,1,'#512c3c');dot(-w+1,-19+i,2*w-1,1,isOpen(f)?'#87ffc9':'#ffba37')
  }
  dot(-1,-21,2,4,'#fffedc')
 }
 if(f.stun>0){
  for(let n=-1;n<=1;n++)dot(n*6-1,-12+2*sin(n+blink),3,2,'#a9fffc')
 }else if(f.ai.move==='warn'){
  dot(-1,-16,3,5,'#ff986a');dot(-1,-10,3,2,'#ffe9a2');
  if((focus||f.rare)&&f.ai.hx){
   const dx=f.ai.hx*(f.ai.type==='ambush'?175:148),dy=f.ai.hy*98,d=max(1,hypot(dx,dy));
   const u=dx/d,v=dy/d;
   for(let i=16;i<42;i+=7){
    dot(u*i-2,v*i-2,5,5,'#412333');dot(u*i-1,v*i-1,3,3,'#ffb76f')
   }
   for(const k of [-1,1])dot(u*33-k*v*4-1,v*33+k*u*4-1,3,3,'#ffd39d')
  }
 }
 if((focus||f.rare)&&isOpen(f)){
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12,u=23*cos(a),v=14*sin(a);
   dot(u-2,v-1,5,3,'#0c4766');dot(u-1,v,3,1,'#8fffd0')
  }
 }
}
const api={names,words,types,forms,charged,green,linked,surround,toNet,counter,suggest,timing,deepType,isOpen,init,swim,available,choose,bonus,reaction,hint,rings};
if(typeof module!=='undefined')module.exports=api;else root.TideHunt=api
})(globalThis);
