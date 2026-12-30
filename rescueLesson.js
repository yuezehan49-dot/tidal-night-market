/* 旧街的救援练习。给出一个可抵达的落点，必须亲自选择移动、等窗口并出招。 */
((root)=>{
'use strict';
const {hypot,cos,sin,max,min,PI}=Math;
const valid=['puffer','giant'];
const names={puffer:'刺豚',giant:'灯笼鮟鱇'};
const dist=(s,p)=>hypot(p.x-s.x,p.y-s.worldY);
function gap(p,m){
 const dx=m.toX-m.fromX,dy=m.toY-m.fromY;
 const t=max(0,min(1,((p.x-m.fromX)*dx+(p.y-m.fromY)*dy)/(dx*dx+dy*dy||1)));
 return hypot(p.x-m.fromX-t*dx,p.y-m.fromY-t*dy)
}
// 还没捞灯时，优先级属于主动拾取。让躲避点和滑行到落点的整段路径都留在拾取圈外。
function clearLamp(s,p){
 const lamp=s.lampPickup;
 if(!lamp||s.found)return true;
 const dx=p.x-s.x,dy=p.y-s.worldY;
 if(hypot(p.x-lamp.x,p.y-lamp.y)<=lamp.range+14)return false;
 const t=max(0,min(1,((lamp.x-s.x)*dx+(lamp.y-s.worldY)*dy)/(dx*dx+dy*dy||1)));
 return hypot(lamp.x-s.x-t*dx,lamp.y-s.worldY-t*dy)>=min(dist(s,lamp),lamp.range+8)
}
function dodge(m,s){
 let chosen=null,cost=Infinity;
 if(!m.big){
  // 保留射程，避免把从右侧游来的玩家引到尖刺另一边。
  for(let i=0;i<48;i++){
   const a=2*PI*i/48,p={x:m.x+119*cos(a),y:m.y+119*sin(a)};
   if(p.x>608||p.y>1048||!clearLamp(s,p))continue;
   const d=dist(s,p);
   if(d<cost){chosen=p;cost=d}
  }
  return chosen
 }
 // 鱼灯可能挡住唯一一侧。在原圆周上无解时改查内外圈，不用固定的兜底坐标。
 for(const [radius,margin,edge] of [[111,78,1032],[126,78,1042],[96,74,1042],[141,72,1042],[125,66,1042],[154,68,1042],[110,62,1042],[86,60,1042]]){
  for(let i=0;i<40;i++){
   const a=2*PI*i/40;
   const p={x:m.homeX+radius*cos(a),y:m.homeY+radius*sin(a)};
   const d=dist(s,p);
   if(p.y>edge||gap(p,m)<margin||hypot(p.x-m.toX,p.y-m.toY)>193||!clearLamp(s,p))continue;
   if(d<cost){chosen=p;cost=d}
  }
  if(chosen)return chosen
 }
 return null
}
// 同一轮亮灯时只选一次落点，玩家游动、打开潜点图时目标不跳动。
// 限于玩家正在接近的救援对象。鱼群、净海路线、回港航向一律优先。
const rounds=new WeakMap();
function live(s,course='',enabled=false){
 if(!enabled||!s||s.zone!=='D'||s.mark||s.hand||s.charging||s.winding||s.entering)return null;
 const m=s.guard;
 if(!m?.hp||!['warn','dash','burst'].includes(m.phase))return null;
 if(course&&course!=='dodge'&&course!==(m.big?'giant':'puffer'))return null;
 let p=rounds.get(m);
 if(!p||p.round!==m.round){
  const point=dodge(m,s);
  if(!point)return null;
  p={...point,key:'dodge',range:4,name:'救援光圈',round:m.round};
  rounds.set(m,p)
 }
 return p
}
function screen(s,p){
 return {x:Math.round(p.x),y:max(25,min(329,Math.round(p.y-s.camera)))}
}
function onRing(s,p,x,y){
 if(!p||![x,y].every(Number.isFinite))return false;
 const spot=screen(s,p);return hypot(x-spot.x,y-spot.y)<=25
}
function create(id,{make=root.createDive,bg=null,steady=false,relaxed=false,slow=false,assist=true,notify=()=>{}}={}){
 if(!valid.includes(id)||typeof make!=='function')return null;
 const giant=id==='giant',weapon=giant?3:2,name=names[id];
 let paused=false,finished=null,mark=null,toward=null,phase='',beforeWindow=0,practiceTime=0,attempts=0,skips=0;
 const beep=()=>notify('good');
 const d=make({xp:giant?30:10,capacity:8,zone:'D',chest:true,hasLamp:true,relaxed,steady,bg,rescuePractice:id,
   onWarning:()=>notify('horn'),onReady:()=>notify('bell'),onBuckle:beep,onChain:beep,onRelease:()=>notify('stamp'),
   onExit:()=>finish()});
 const s=d.state,m=s.beacons[0];
 function finish(){
  if(finished)return;
  toward=null;
  finished={id,name,win:!m.hp,hits:m.broken,bumps:m.bumps,rounds:m.round,missed:skips,shots:attempts,
   seconds:Math.round(practiceTime*10)/10,air:Math.ceil(s.oxygen),slow,assist}
 }
 function observe(){
  if(m.phase===phase)return;
  if(m.phase==='warn')mark=dodge(m,s);
  if(m.phase==='drift')mark={x:m.homeX-116,y:m.homeY};
  if((m.phase==='return'||m.phase==='drift')&&phase==='rest'&&beforeWindow===m.broken)skips++;
  if(m.phase==='rest')beforeWindow=m.broken;
  if(m.phase==='free')mark=null;
  phase=m.phase
 }
 observe();
 const danger=()=>['warn','dash','burst'].includes(m.phase);
 const canFire=()=>!paused&&!finished&&m.hp>0&&s.guard===m&&m.opened&&s.weapon===weapon&&!s.cooldown&&!s.winding;
 function waypoint(){
  if(finished||!m.hp)return null;
  if(m.opened&&!s.guard)return {x:max(38,min(602,m.x+(s.x<m.x?-111:111))),y:m.y};
  if(danger())return mark;
  if(m.phase==='drift'&&dist(s,m)>138)return mark;
  return null
 }
 function point(x,y){
  if(finished||paused||!m.hp||![x,y].every(Number.isFinite))return false;
  toward={x:max(28,min(612,x)),y:max(62,min(1056,y+s.camera))};
  return true
 }
 function follow(){
  if(!assist||finished||paused)return false;
  const p=waypoint();
  if(!p)return false;
  toward={...p};return true
 }
 function change(){
  if(paused||finished||!m.hp||s.winding)return;
  return d.switchWeapon()
 }
 function fire(){
  if(!canFire())return false;
  if(!d.cast())return false;
  attempts++;return true
 }
 function pause(v){if(finished)return;paused=!!v;toward=null}
 function speed(){if(!finished)slow=!slow}
 function coach(){if(!finished){assist=!assist;toward=null}}
 function tick(dt,{dx=0,dy=0,held=false}={}){
  if(paused||finished||!Number.isFinite(dt)||dt<=0)return;
  let left=min(dt,110)*(slow ? .5 : 1);
  while(left>0&&!finished){
   const step=min(left,1/60);left-=step;
   const manual=dx||dy;
   if(manual)toward=null;
   let mx=dx,my=dy;
   if(toward){
    const length=dist(s,toward);
    if(length<3)toward=null;
    else{mx=(toward.x-s.x)/max(16,length);my=(toward.y-s.worldY)/max(16,length)}
   }
   if(held)fire();
   if(m.hp)practiceTime+=step;
   d.update(step,{dx:mx,dy:my,stop:true});
   observe();
   if(!m.hp&&m.timer>1.08)finish()
  }
 }
 function hint(){
  if(finished&&!finished.win)return '练习氧气用尽';
  if(!m.hp)return name+'已脱困';
  if(paused)return '练习已暂停';
  if(s.winding)return '蓄力中　'+Math.floor(s.sonic*100)+'%';
  if(!assist)return m.opened?'已露出'+(giant?'网扣':'尾链'):danger()?'留意危险范围':name+'在附近';
  if(danger()){
   if(!giant)return dist(s,m)<m.radius?'退到红圈外':'等尖刺收回';
   return (m.phase==='warn'?'避开灯光':'躲开冲撞')+(mark&&dist(s,mark)<25?'　已到位':'')
  }
  if(!s.guard)return '靠近'+name;
  if(s.weapon!==weapon)return '按 Q 换'+(giant?'声波炮':'鱼叉');
  if(canFire())return giant?'点按震开网扣':'按住挑开尾链';
  if(s.cooldown)return '收招中';
  if(m.phase==='drift')return giant?'当心头灯亮起':'当心尖刺鼓起';
  return '等下一轮'
 }
 return {s,m,id,giant,name,weapon,canFire,point,fire,follow,change,coach,pause,speed,tick,hint,waypoint,danger,
  draw:c=>d.draw(c,d.elapsed),get active(){return !paused&&!finished},get paused(){return paused},get result(){return finished},
  get assisted(){return assist},get slow(){return slow},get time(){return practiceTime},get elapsed(){return d.elapsed}}
}
const api={create,valid,names,gap,dodge,live,screen,onRing};
if(typeof module!=='undefined')module.exports=api;else root.TideRescueLesson=api
})(globalThis);

