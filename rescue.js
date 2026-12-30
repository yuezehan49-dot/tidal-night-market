/* 第四章的灯笼鮟鱇。灯先锁定玩家当时的位置，再冲刺。每次停下只露出一枚网扣。 */
((root)=>{
'use strict';
const {sin,cos,round,min,max,hypot}=Math;
const clamp=(v,a,b)=>max(a,min(v,b));
// 刺豚是可绕开的局部救援。靠近时它会鼓胀，缩回尖刺后可连续挑开三道尾链。
// 到达半径留出鼓胀、摆动和惯性滑行的距离。垂直靠近时略偏向身侧，给触屏的上栏和下方按键让位。
// 只在点选刺豚时改变接近方向，不替已经进圈的玩家闪避。
const pufferStop=121;
function approach(s,m){
 const x=m.homeX??m.x,y=m.homeY??m.y,dx=s.x-x,dy=s.worldY-y,d=hypot(dx,dy);
 if(d<=pufferStop)return null;
 // 先靠侧边，再收近。右侧留出岸壁，已在圈边时只收近最后一段。
 const side=dx<=0?-1:1,offset=side<0?96:84;
 if(Math.abs(dx)<offset-3&&Math.abs(dy)>78){
  return {x:x+side*offset,y:y+Math.sign(dy)*min(114,Math.abs(dy))}
 }
 return {x:x+side*offset,y}
}
// 未捞灯时，若沿直线接近巨鱼，扩大后的拾取圈正好覆盖第一轮冲撞前的停靠位置。
// 从浅水来时绕到灯左下方，留出刹车余量。已经接近或捞起灯时不改变目标。
function giantApproach(s,p){
 const lamp=s.lampPickup;
 if(!lamp||s.found||!s.lampNear&&(s.worldY>=lamp.y+108||p.y<=lamp.y+108))return p;
 const x=lamp.x-lamp.range-24;
 if(s.worldY>lamp.y+70&&s.x<=x+10)return p;
 return {x,y:lamp.y+116}
}
function puffer(x=524,y=795){
 return {x,y,homeX:x,homeY:y,big:false,name:'刺豚',hp:3,need:2,dir:-1,phase:'drift',
  timer:0,hit:0,opened:false,broken:0,round:0,bumps:0,radius:94,scale:1}
}
function pufferTick(m,s,t,dt,scene,quiet=false){
 const {relaxed,warn,impact,ready}=scene;
 m.timer+=dt;m.hit=max(0,m.hit-dt);
 if(!m.hp){
  // 获救后回身示意，再向浅水游去。
  m.x=m.fromX-118*max(0,m.timer-.48);
  m.y=m.fromY+4*sin(m.timer*14)-68*max(0,m.timer-.48);
  m.dir=-1;m.scale=1;return
 }
 const length=hypot(m.x-s.x,m.y-s.worldY);
 m.radius=relaxed?80:94;
 if(m.phase==='drift'){
  m.x=m.homeX+10*sin(t*.8);m.y=m.homeY+6*cos(t*1.4);m.dir=s.x>m.x?1:-1;
  if(quiet||s.rank<2||length>150||m.timer<.5||m.y-s.camera>335)return;
  m.phase='warn';m.timer=0;m.bump=false;m.round++;warn?.(m);return
 }
 if(m.phase==='warn'){
  const q=clamp(m.timer/(relaxed?2.15:1.45),0,1);
  m.scale=1+.88*q*q;
  if(q>=1){m.phase='burst';m.timer=0}
  return
 }
 if(m.phase==='burst'){
  m.scale=1.88+.1*sin(m.timer*22);
  if(!m.bump&&length<m.radius){m.bump=true;m.bumps++;impact?.(m,relaxed?2:4)}
  if(m.timer>=.46){m.timer=0;m.opened=true;m.phase='rest';ready?.(m)}
  return
 }
 m.scale=1+.88*max(0,1-m.timer/.2);
 if(m.timer>=(relaxed?4.2:2.8)){
  m.timer=0;m.phase='drift';m.opened=false
 }
}
function pufferRelease(m,weapon){
 if(m.big||weapon!==2||m.phase!=='rest'||!m.opened||!m.hp||m.hit>0)return false;
 m.hit=.17;m.hp--;m.broken++;
 if(!m.hp){m.phase='free';m.timer=0;m.opened=false;m.fromX=m.x;m.fromY=m.y}
 return true
}
function pufferGuide(m,s){
 const near=hypot(m.x-s.x,m.y-s.worldY)<m.radius;
 if(!m.hp)return '刺豚重获自由';
 if((m.phase==='warn'||m.phase==='burst')&&near)return '刺豚鼓胀 · 退到圈外';
 if(s.weapon!==2)return '救刺豚 · 按 Q 换鱼叉';
 if(m.opened)return '尾链亮起 · 长按断链';
 if(m.phase==='warn'||m.phase==='burst')return '已在圈外 · 等尖刺收起';
 return '刺豚 · 留意红圈'
}
function pufferRing(c,m,t,steady){
 if(m.phase!=='warn'&&m.phase!=='burst')return;
 const active=m.phase==='burst';
 c.save();c.translate(round(m.x),round(m.y));c.lineWidth=2;
 c.strokeStyle=active?'#ff8544':'#ffc26c';c.fillStyle=active?'#ff512547':'#ff98331f';
 c.beginPath();c.arc(0,0,m.radius,0,Math.PI*2);c.fill();c.stroke();
 for(let i=0;i<24;i++){
  c.rotate(Math.PI/12);
  const r=active?m.radius-8:(steady?m.radius-15:round(37+(m.radius-37)*((m.timer*1.55)%1)));
  c.fillStyle=active?'#fff8a9':'#ff8958';c.fillRect(r-7,-2,8,4);c.fillRect(r-2,-1,5,2)
 }
 c.restore()
}
function pufferTail(c,m){
 if(!m.hp)return;
 const x=round(m.x-14*m.dir*m.scale),y=round(m.y);
 const color=m.hit?'#ffffd8':m.opened?'#7dffd9':'#ffa659';
 c.save();
 for(let i=m.broken;i<3;i++){
  const side=i-1;
  for(let j=0;j<7;j++){
   const ax=x-round(j*3.3*m.dir),ay=y+round((6+2*j)*side);
   c.fillStyle='#152039';c.fillRect(ax-3,ay-2,7,5);
   c.fillStyle=j===6?color:'#cedada';c.fillRect(ax-2,ay-1,5,3);
   c.fillStyle='#39446b';c.fillRect(ax-1,ay,2,1)
  }
  const tx=x-22*m.dir,ty=y+18*side;
  c.fillStyle='#0d1d37';c.fillRect(tx-5,ty-5,11,11);c.fillStyle=color;c.fillRect(tx-3,ty-3,7,7);
  c.fillStyle='#173056';c.fillRect(tx-1,ty-1,3,3);
  if(i===m.broken&&m.opened){c.strokeStyle='#fff9bf';c.lineWidth=2;c.strokeRect(tx-7,ty-7,15,15)}
 }
 c.restore()
}

function giant(){
 return {name:'灯笼鮟鱇',x:308,y:984,homeX:308,homeY:984,big:true,
  hp:3,need:3,dir:-1,phase:'drift',timer:0,hit:0,round:0,opened:false,bumps:0,broken:0}
}
function bucklePoint(m,n=m.broken){return {x:round(m.x)-15+16*n,y:round(m.y)-45}}
function tick(m,s,t,dt,scene){
 if(s.winding&&s.guard===m&&m.opened)return;
 const {relaxed,warn,impact,ready}=scene;
 m.timer+=dt;m.hit=max(0,m.hit-dt);
 if(!m.hp){
  const p=clamp(m.timer/1.25,0,1),ease=1-(1-p)**3;
  m.dir=1;m.x=m.fromX+(266-m.fromX)*ease;m.y=m.fromY+(934-m.fromY)*ease+5*sin(t*1.5)*p;
  return
 }
 const range=hypot(m.x-s.x,m.y-s.worldY);
 if(m.phase==='drift'){
  m.x=m.homeX+15*sin(t*.8);m.y=m.homeY+8*cos(t*1.4);m.dir=s.x>m.x?1:-1;
  if(range>172||m.timer<.42||m.y-s.camera>=338)return;
  m.phase='warn';m.timer=0;m.round++;m.opened=false;m.bump=false;
  m.fromX=m.x;m.fromY=m.y;
  m.toX=clamp(s.x+m.dir*33,58,582);
  m.toY=clamp(s.worldY+Math.sign(s.worldY-m.y)*18,818,1044);
  warn?.(m);return
 }
 if(m.phase==='warn'){
  if(m.timer>=(relaxed?1.95:1.38)){m.phase='dash';m.timer=0}
  return
 }
 if(m.phase==='dash'){
  const q=min(1,m.timer/.56),p=q*q*(3-2*q);
  m.x=m.fromX+(m.toX-m.fromX)*p;m.y=m.fromY+(m.toY-m.fromY)*p;
  if(!m.bump&&hypot(m.x-s.x,m.y-s.worldY)<(relaxed?34:44)){
   m.bump=true;m.bumps++;impact?.(m,relaxed?4:7)
  }
  if(q>=1){m.phase='rest';m.timer=0;m.opened=true;m.dir*=-1;ready?.(m)}
  return
 }
 if(m.phase==='rest'){
  m.y=m.toY+3*sin(m.timer*4);
  if(m.timer>=(m.opened?(relaxed?3.25:2.05):.51)){
   m.opened=false;m.phase='return';m.timer=0;m.fromX=m.x;m.fromY=m.y
  }
  return
 }
 const p=min(1,m.timer/.95);
 m.x=m.fromX+(m.homeX+15*sin(t*.8)-m.fromX)*p;
 m.y=m.fromY+(m.homeY+8*cos(t*1.4)-m.fromY)*p;
 if(p>=1){m.phase='drift';m.timer=0}
}
function release(m,weapon){
 if(!m.big||!m.hp||![3,4].includes(weapon)||m.phase!=='rest'||!m.opened)return false;
 m.hp--;m.broken++;m.timer=0;m.opened=false;m.hit=.27;
 if(!m.hp){m.phase='free';m.fromX=m.x;m.fromY=m.y}
 return true
}
function guide(m,weapon){
 if(!m.hp)return '巨鱼照出了黑水管口';
 if(weapon<3)return '按 Q 换声波炮';
 if(m.opened)return '锁扣亮起 · 点按震扣';
 if(m.phase==='dash')return '冲撞 · 避开红圈';
 if(m.phase==='warn')return Math.abs(m.toX-m.fromX)>Math.abs(m.toY-m.fromY)?'灯亮了 · 上下闪避':'灯亮了 · 左右闪避';
 if(m.phase==='return'||m.phase==='rest')return '等下一次灯光';
 return '靠近巨鱼 · 留意头灯'
}
function overlay(c,m,t,steady){
 const x=round(m.x),y=round(m.y),bulb=x+39*m.dir,by=y-16;
 const box=(a,b,w,h,color)=>{c.fillStyle=color;c.fillRect(round(a),round(b),w,h)};
 const glow=(u,v,size,color)=>{
  const grad=c.createRadialGradient(u,v,1,u,v,size);grad.addColorStop(0,color);grad.addColorStop(1,'#ffeba400');box(u-size,v-size,size*2,size*2,grad)
 };
 const alpha=steady?1:.8+.18*cos(t*10);
 if(m.phase==='warn'){
  glow(bulb,by,round(68*alpha),'#ffffec');box(bulb-12,by-1,25,3,'#ffec9b');box(bulb-1,by-12,3,25,'#fffbe2');
  for(let j=0;j<2;j++){
   const size=(steady?26:round(19+(m.timer*34+j*14)%30));
   c.strokeStyle=j?'#ff907b':'#ffe8b7';c.lineWidth=1.7;c.beginPath();c.arc(m.toX,m.toY,size,0,Math.PI*2);c.stroke()
  }
 }
 if(!m.hp)return;
 for(let n=0;n<3;n++){
  const p=bucklePoint(m,n),v=p.x-6,u=p.y-4,active=n===m.broken&&m.opened,done=n<m.broken;
  if(active)glow(v+6,u+5,22,'#92ffe1');
  box(v,u,13,10,'#111f36');box(v+2,u+1,9,7,done?'#1c5964':active?'#5cfad0':'#bf4d38');
  if(done){box(v+4,u+4,3,2,'#88e5cc');box(v+6,u+3,3,2,'#88e5cc')}
  else{box(v+4,u-4,6,2,'#211b26');box(v+3,u-3,2,4,'#ffdf76');box(v+8,u-3,2,4,'#ffdf76');box(v+5,u+3,3,3,'#282741')}
 }
 if(m.opened)for(let k=0;k<4;k++){
  const a=(steady?.5:t)*3+k*Math.PI/2,dx=x+29*cos(a),dy=y+18*sin(a);box(dx-3,dy,7,1,'#a3fff2');box(dx,dy-3,1,7,'#a3fff2')
 }
}

function pipes(c,m,t,cleared=false,beaming=true,caption=true){
 if(!m||m.hp||m.timer<.24)return;
 c.save();
 c.globalAlpha=min(1,(m.timer-.24)/.8);
 const x=round(m.x)+39,y=round(m.y)-16;
 const paint=(u,v,w,h,f)=>{c.fillStyle=f;c.fillRect(round(u),round(v),w,h)};
 if(beaming){
 const cone=c.createLinearGradient(x,y,520,951);
 cone.addColorStop(0,'#fff9c9d9');cone.addColorStop(.69,'#f2ed9d5b');cone.addColorStop(1,'#e0dc8054');
 c.beginPath();c.moveTo(x-1,y);c.lineTo(560,875);c.lineTo(560,1029);c.closePath();c.fillStyle=cone;c.fill();
 }
 for(const [v,end] of [[897,522],[948,477],[992,536]]){
  paint(end,v-18,640-end,38,'#101f38');paint(end+3,v-15,640-end,32,'#565575');paint(end+3,v-12,640-end,6,'#81a6a5');paint(end+3,v+10,640-end,5,'#2c3450');
  for(let j=0;j<2;j++){
   const cx=end+45+j*67;paint(cx,v-20,12,41,'#201e31');paint(cx+2,v-18,8,37,'#893f33');paint(cx+2,v-14,8,5,'#ed9661');paint(cx+3,v,4,4,'#f3ae6c')
  }
  for(let i=-18;i<=18;i++){
   const w=round(13*Math.sqrt(1-i*i/324));paint(end-w,v+i,w*2+1,1,'#9f553e');
   if(w>4)paint(end-w+2,v+i,w*2-5,1,'#ffaf68');if(w>5)paint(end-w+4,v+i,w*2-9,1,'#121734')
  }
  for(let j=0;j<14;j++){
   const p=(t*.47+j/14)%1.0;
   const u=end-p*83,py=v+6*sin(p*8+j*2.5)-12*p*p;
   paint(u,py,round(13-p*9),round(7-4*p),cleared?'#c8faee94':j%2?'#272848be':'#201b38d2')
  }
 }
 if(caption){paint(442,853,131,21,'#091e39e6');c.fillStyle='#ffdda0';
 c.font='13px "Fusion Pixel 12px Proportional SC",sans-serif';c.textAlign='center';c.fillText(cleared?'排污已停':'发现线索 · 黑水管口',507,869)}
 c.restore()
}
// 触屏的下方两角是摇杆和攻击键。接近救援时，取景对准鱼的活动区，
// 不逐帧追着鱼摆头。即使从上方游来，玩家自己仍留在提示条以下。
function frame(s,foes,course=''){
 const base=s.worldY-177;
 if(s.mark||s.hand||s.chestNear||s.lampNear||s.zone!=='D')return base;
 const allowed=m=>m.hp>0&&s.rank>=m.need;
 const near=m=>hypot(m.homeX-s.x,m.homeY-s.worldY);
 const m=(s.guard&&allowed(s.guard)&&s.guard)||foes.find(o=>allowed(o)&&
   (course===(o.big?'giant':'puffer')||o.phase!=='drift')&&near(o)<242);
 if(!m)return base;
 const distance=near(m);
 let anchor=m.homeY-(m.big?224:165);
 if(m.big&&Number.isFinite(m.toY)&&(m.phase==='warn'||m.phase==='dash'||m.phase==='rest')){
  // 锁扣比鱼身高 45 格，预告向上冲时把露扣位置留在顶部文字下方。
  anchor=Math.min(anchor,m.toY-107)
 }
 const amount=clamp((240-distance)/68,0,1);
 const ease=amount*amount*(3-2*amount);
 return base+(clamp(anchor,s.worldY-236,s.worldY-76)-base)*ease
}
const api={frame,pufferStop,approach,giantApproach,puffer,pufferTick,pufferRelease,pufferGuide,pufferRing,pufferTail,giant,bucklePoint,tick,release,guide,overlay,pipes};
if(typeof module!=='undefined')module.exports=api;else root.TideRescue=api
})(globalThis);
