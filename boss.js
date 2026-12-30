/* 锈潮号。各阶段独立重试，战斗状态不改动港口库存。 */
((root)=>{
'use strict';
const {sin,cos,round,floor,hypot,abs,max,min,PI}=Math;
const clamp=(n,a,b)=>max(a,min(n,b));
// 船腹固定三闸。闸灯亮起到黑水灌满水道，船底核心也是同一节拍。
const gates=[320,134,506],warning=1.5,jetLength=.7,vent=warning+jetLength,cycle=5.05,layer=6,gapX=429,gapY=239;
const stageInfo=[
 {name:'打断两侧机械臂',hint:'船底三道闸门依次亮红灯。你有 1.5 秒移出红线，再靠近两侧发亮的关节。',units:['左臂','右臂'],hp:7},
 {name:'击碎拖网锁扣',hint:'先向右游，钻过海王撑开的金色网口。再绕开沉下来的废铁，击碎深浅不同的三把锁。',units:['左锁','中锁','右锁'],hp:5},
 {name:'击停排污核心',hint:'等红灯锁定再横移，提前游开会被重新瞄准。黑水一停就上浮开火，每次散热最多击穿一层，共三层。',units:['核心'],hp:18}
];
// 实战和航迹复盘共用同一套关节运动。
function setTarget(n,stage,i,t){
 if(stage===0){n.x=320+(i?1:-1)*(189+18*sin(t*1.63+i));n.y=164+19*sin(t*1.5+i*1.6)}
 if(stage===1){n.x=165+i*155+7*cos(1.75*t);n.y=[146,210,177][i]+9*sin(t*1.4+i)}
 if(stage===2){n.x=320;n.y=123+3*sin(t)}
}
// 仅在本阶段留存最近两秒多的战斗与实际扣甲片段。示范、旧成绩和存档不写入这些画面。
function copyBattle(s){
 return {...s,targets:s.targets.map(n=>({...n})),jets:s.jets.map(n=>({...n})),mines:s.mines.map(n=>({...n}))}
}
function recorder(s,frame){
 const recent=[],clips=[];
 let at=-1;
 function sample(){
  if(s.status!=='active'||s.time-at<1/24-1e-9)return;
  at=s.time;recent.push(frame());
  while(recent.length>1&&recent[1].state.time<at-2.42)recent.shift()
 }
 function hit(source,before){
  const t=s.time,jet=source.start!==undefined;
  const cast=jet?source.start:t-(source.y-102)/source.vy;
  // 尽量从红灯亮起或废铁入水时看。若贴得太近，至少留出一小段可练的时间。
  const last=clips.at(-1)?.at??-1;
  const from=max(last+.001,t-2.2,min(cast,t-.78));
  const past=recent.filter(f=>f.state.time>=from-1e-9&&f.state.time<t-1e-9);
  if(!past.length)return;
  const end=frame();
  const kind=jet?s.stage===2?'wave':'gate':'mine';
  const until=jet?max(t+.09,cast+vent+.04):t+.48;
  clips.push({kind,at:t,until,before,after:s.hp,source:{...source},start:past[0].state.time,frames:[...past,end]})
 }
 return {sample,hit,clips}
}
function createTideBattle({stage=0,tank=false,elite=false,relaxed=false,steady=false,onFail,onLastHit,onClear,sound,review=false}={},rehearsal=null){
 const spec=stageInfo[stage],armor=(tank?7:6)+(relaxed?3:0);
 const s={stage,spec,time:0,x:320,y:267,hp:armor,maxHp:armor,inv:0,cooldown:0,open:false,status:'active',
  targets:spec.units.map(label=>({label,hp:spec.hp,max:spec.hp,x:0,y:0,flash:0})),jets:[],mines:[],hits:0,blocked:0,outOfRange:0,firstHitAt:null,
  reach:relaxed?176:153,remaining:0,near:false,hint:'',alert:'',charge:0,
  trapped:stage===1,escapedAt:null,wave:0,floorHp:0,openings:0,hitsTaken:0,saves:0,overload:false};
 let endTime=0,dir=1,goal=null,vx=0,vy=0,shake=0,lastShot=null,sinceMiss=-5,jetClock=.42,jetNum=0,mineClock=2.15;
 const bits=[];
 const record=review?recorder(s,()=>({state:copyBattle(s),dir,vx,vy,jetClock,jetNum,mineClock,
  goal:goal&&{...goal},shot:lastShot&&{...lastShot}})):null;
 const dist=p=>hypot(p.x-s.x,p.y-s.y);
 const nearest=()=>s.targets.filter(v=>v.hp>0).sort((a,b)=>dist(a)-dist(b))[0];
 function align(){
  const t=s.time;
  s.open=!s.trapped;
  if(stage===2){
   const elapsed=t-(s.wave-1)*cycle;
   s.open=elapsed>=vent&&s.targets[0].hp>s.floorHp;
   s.charge=s.open?cycle-elapsed:elapsed<vent?vent-elapsed:cycle+vent-elapsed;
   s.overload=elapsed>=warning&&elapsed<vent
  }
  s.targets.forEach((n,i)=>setTarget(n,stage,i,t));
  s.remaining=s.targets.reduce((v,a)=>v+a.hp,0);
  let n=nearest();s.near=!s.trapped&&!!n&&dist(n)<=s.reach;
  s.hint=s.trapped?'向右游 → 钻出金色网口':!n?'成功击破':!s.near?(abs(n.x-s.x)>90?(n.x<s.x?'← 向左':'向右 →'):'↑ 上浮')+' · 靠近'+n.label:
    !s.open?'护板关闭 · '+s.charge.toFixed(1)+' 秒后散热':'已瞄准'+n.label+' · 按住空格';
  // 破层后到下一次红灯之间，核心还会跟踪玩家。这时提前躲开，下一波仍会瞄准新位置。
  if(stage===2&&s.remaining&&s.remaining===s.floorHp&&t<s.wave*cycle){
   s.hint='等红灯亮再横移 · '+(Math.ceil((s.wave*cycle-t)*10)/10).toFixed(1)+' 秒后锁定'
  }
  if(!stage&&elite&&!s.near&&s.x<=350&&s.x>186&&s.targets[0].hp&&s.jets.some(j=>j.cancel))
   s.hint='← 沿刺豚气泡靠近左臂';
  const threat=s.jets.find(j=>!j.cancel&&abs(j.x-s.x)<j.w&&j.age<vent);
  s.alert=!s.remaining?'':threat?'横移！'+(threat.age<warning?'黑水还有 '+(warning-threat.age).toFixed(1)+' 秒':'离开黑水带'):
   s.inv>.8?'护甲受损 · 快游开':'';
  if(s.trapped)s.alert='';
 }
 function burst(x,y,n,color,energy=1){
  for(let i=0;i<n;i++){
   const a=(i*2.37+s.time*2),v=(12+(i*31)%70)*energy;
   bits.push({x,y,vx:cos(a)*v,vy:sin(a)*v,life:.19+(i%7)*.055,color,size:1+i%3})
  }
 }
 function fire(){
  if(s.status!=='active'||s.cooldown>0||s.trapped)return false;
  const n=nearest();if(!n)return false;
  const d=dist(n),f=min(1,s.reach/max(1,d));
  dir=Math.sign(n.x-s.x)||dir;
  const tx=s.x+f*(n.x-s.x),ty=s.y+f*(n.y-s.y);
  lastShot={x:s.x,y:s.y,tx,ty,age:0,good:f===1&&s.open};
  s.cooldown=.29;
  if(f<1||!s.open){
   burst(tx,ty,5,'#75ccff');
   if(s.time-sinceMiss>.9){sound?.('net');sinceMiss=s.time}
   s.blocked++;if(f<1)s.outOfRange++;return false
  }
  s.firstHitAt??=s.time;s.hitId=s.targets.indexOf(n);sound?.('hit');n.hp--;s.hits++;n.flash=.13;burst(n.x,n.y,10,'#ffe378');
  if(stage===2&&n.hp===s.floorHp&&n.hp){burst(n.x,n.y,23,'#adfbff',1.35);shake=.16;sound?.('blast')}
  if(!n.hp){burst(n.x,n.y,46,'#ff7b31',1.8);shake=.2;sound?.('blast')}
  align();
  if(!s.remaining){
   s.status='won';s.clearedAt=s.time;s.jets.length=0;s.mines.length=0;endTime=.84;shake=.47;
   // 最后一击立刻确认胜负。击破动画播完才通知界面切场。
   onLastHit?.(stage)
  }
  return true
 }
 function hurt(damage,source){
  if(s.inv>0||s.status!=='active')return;
  const before=s.hp;
  s.hp=max(0,s.hp-damage);s.hitsTaken++;shake=.21;s.inv=1.45;burst(s.x,s.y,15,'#ff8d57');sound?.('bad');
  if(!s.hp){s.status='lost';endTime=.62}
  record?.hit(source,before)
 }
 function spawnJets(start){
  if(stage===0){
   const gate=jetNum++%3,cancel=!!elite&&gate===0;
   s.jets.push({x:gates[gate],w:45,age:0,start,cancel,gate});
   if(cancel)s.saves++
  }else{
   const x=clamp(round(s.x),58,582);
   s.wave++;
   // 破了一层就合闸。没打完的那一层保留损伤，下一轮再来。
   s.floorHp=floor((s.targets[0].hp-1)/layer)*layer;
   for(const offset of [-209,0,209]){
    const u=x+offset;
    if(u>-35&&u<675)s.jets.push({x:u,w:offset?57:62,age:0,start,cancel:false})
   }
  }
  if(start>0)sound?.('tap')
 }
 function spawnMines(){
  const x=clamp(round(s.x)+[0,111,-111][floor(s.time)%3],54,586);
  const a=Math.atan2(s.y-102,s.x-x);
  s.mines.push({x,y:102,vx:cos(a)*108,vy:max(50,sin(a)*108),dead:false,kind:floor(s.time*1.7)%3});
 }
 function tick(dt,input){
  s.time+=dt;s.inv=max(0,s.inv-dt);shake=max(0,shake-dt);s.cooldown=max(0,s.cooldown-dt);
  for(const n of s.targets)n.flash=max(0,n.flash-dt);
  for(let i=bits.length-1;i>=0;i--){const p=bits[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy-=23*dt;p.life-=dt;if(p.life<0)bits.splice(i,1)}
  if(lastShot){lastShot.age+=dt;if(lastShot.age>.18)lastShot=null}
  if(s.status!=='active'){
   endTime-=dt;
   if(endTime<=0&&s.status!=='done'){
    const win=s.status==='won';s.status='done';
    if(win)onClear?.(stage);else onFail?.(stage)
   }
   return
  }
  if(input.stop)goal=null;
  if(input.target)goal={x:clamp(input.target.x,26,614),y:clamp(input.target.y,110,293)};
  let dx=input.dx||0,dy=input.dy||0;
  if(dx||dy)goal=null;
  if(goal){
   const d=dist(goal);
   dx=(goal.x-s.x)/max(d,20);dy=(goal.y-s.y)/max(d,20);
   if(d<4){goal=null;dx=dy=0}
  }
  const speed=182/max(1,hypot(dx,dy)),k=1-Math.exp(-dt*15);
  vx+=(dx*speed-vx)*k;vy+=(dy*speed-vy)*k;
  if(abs(vx)>18)dir=Math.sign(vx);
  s.x=clamp(s.x+vx*dt,26,614);s.y=clamp(s.y+vy*dt,stage===2?180:112,293);
  if(s.trapped){
   s.x=max(178,s.x);s.y=max(gapY,s.y);
   if(s.x>=gapX){
    s.trapped=false;s.escapedAt=s.time;burst(gapX,gapY,14,'#ffdf79');sound?.('good')
   }
  }
  if(stage===0){
   if(s.time>=jetClock){spawnJets(jetClock);jetClock+=jetNum%3===0?2.42:1.62}
  }else if(stage===2){
   if(s.time>=s.wave*cycle)spawnJets(s.wave*cycle);
   if(s.time>=(s.wave-1)*cycle+vent&&s.openings<s.wave){
    s.openings=s.wave;burst(320,130,22,'#cafbff');sound?.('bell')
   }
  }
  for(const jet of s.jets){
   jet.age=s.time-jet.start;
   if(!jet.cancel&&jet.age>=warning&&jet.age<vent&&abs(s.x-jet.x)<jet.w){
    hurt(stage===2?2:1,jet);s.y=min(293,s.y+dt*94)
   }
  }
  s.jets=s.jets.filter(j=>j.age<vent+.16);
  if(stage===1){
   mineClock-=dt;
   if(mineClock<0){spawnMines();mineClock+=1.36}
   for(const m of s.mines){
    m.x+=m.vx*dt;m.y+=m.vy*dt;
    if(dist(m)<18){m.dead=true;hurt(1,m);burst(m.x,m.y,12,'#ffd254')}
   }
   s.mines=s.mines.filter(m=>!m.dead&&m.y<365&&m.x>-10&&m.x<650)
  }
  align();record?.sample()
 }
 function update(dt,input={}){
  if(!Number.isFinite(dt)||dt<=0)return;
  let time=min(dt,60);
  while(time>0&&s.status!=='done'){const d=min(time,1/60);tick(d,input);time-=d}
 }
 if(rehearsal){
  // 只在独立练习中读取样本。复制威胁、速度和发射时机，练习与原局不共享数组。
  Object.assign(s,copyBattle(rehearsal.state));
  ({dir,vx,vy,jetClock,jetNum,mineClock}=rehearsal);
  lastShot=rehearsal.shot&&{...rehearsal.shot}
 }else if(stage===2)spawnJets(0);
 align();record?.sample();
 const draw=(c,behind)=>render(c,s,dir,steady?0:shake,lastShot,bits,goal,elite,steady,behind);
 return {state:s,update,fire,draw,...(record?{impacts:record.clips}:{}),
  watch:(f,c)=>render(c,f.state,f.dir,0,f.shot,[],f.goal,elite,true),
  dodge:f=>createTideBattle({stage,tank,elite,relaxed,steady},f)}
}

function render(c,s,dir,shake,shot,bits,goal,elite,steady,behind){
 const t=s.time,stage=s.stage,dark='#101832',rust='#993f38',burn='#e87638',brass='#ffbc4e',aqua='#8efbe6';
 c.save();c.imageSmoothingEnabled=false;
 function r(x,y,w,h,color){c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))}
 function ring(x,y,rad,color,fill=true){
  for(let j=-rad;j<=rad;j++){
   const d=round(Math.sqrt((rad+.25)**2-j*j));
   if(fill)r(x-d,y+j,d*2+1,1,color);
   else {r(x-d,y+j,2,1,color);r(x+d-1,y+j,2,1,color)}
  }
 }
 function line(x,y,u,v,w,col){
  const n=max(1,Math.ceil(max(abs(u-x),abs(v-y))));for(let i=0;i<=n;i++)r(x+(u-x)*i/n-w/2,y+(v-y)*i/n-w/2,w,w,col)
 }
 function beam(x,y,u,v,w,col='#fffed3'){
  c.save();c.translate(round(x),round(y));c.rotate(Math.atan2(v-y,u-x));r(0,-w/2,hypot(u-x,v-y),w,col);c.restore()
 }
 function light(x,y,radius,col){
  const g=c.createRadialGradient(x,y,1,x,y,radius);g.addColorStop(0,col);g.addColorStop(1,'transparent');r(x-radius,y-radius,radius*2,radius*2,g)
 }
 function disk(x,y,size){
  ring(x,y,size+2,dark);ring(x,y,size,'#e88145');ring(x,y+1,size-2,'#793341');ring(x,y,size-5,dark);
  r(x-round(size*.45),y-round(size*.55),round(size*.6),2,'#ffdf9e');
  for(let i=0;i<6;i++){const a=i*PI/3;r(x+cos(a)*(size-2)-1,y+sin(a)*(size-2)-1,2,2,'#ffe09a')}
 }
 function pipe(x,y,w,len){
  r(x-2,y,w+4,len,dark);r(x,y,w,len,'#5e3543');r(x+2,y,w-7,len,'#bd5038');r(x+3,y,3,len,'#ff9851');r(x+w-5,y,3,len,'#762e34');
  for(let Y=y+8;Y<y+len;Y+=24){r(x-3,Y,w+6,6,dark);r(x-2,Y,w+4,3,'#b76541');r(x+1,Y,5,2,brass)}
 }
 function stripe(x,y,w){
  r(x,y,w,9,dark);for(let i=x+5;i<x+w-5;i+=11)for(let j=0;j<6;j++)r(i-j,y+1+j,5,1,'#ec9c37')
 }
 // 风暴里的吊机与被船身挡住的夕阳。
 const water=c.createLinearGradient(0,0,0,360);
 for(const [h,a] of [[0,'#401c4f'],[.18,'#dd6251'],[.26,'#ffaf67'],[.28,'#2794a9'],[.47,'#135b79'],[.75,'#113862'],[1,'#111d46']])water.addColorStop(h,a);
 r(0,0,640,360,water);
 for(let i=0;i<35;i++)r(((i*107+t*8)%770)-80,(i*17)%70,30+i%6*14,1+i%4,'#ffb67339');
 for(let j=0;j<18;j++){
  const x=j*39,y=48+j*47%32;
  r(x,y,32,42,'#4d3047');r(x+5,y-5,19,7,'#4d3047');r(x+9,y-11,3,11,'#4d3047');
  for(let i=0;i<4;i++)if((j+i)%3)r(x+3+i*7,y+7,3,5,'#ffa14e')
 }
 for(let i=0;i<98;i++){
  const x=(i*47+t*4)%678-24,y=91+i%7;
  r(x,y,7+i%9,1,i%3?'#ffb16a':'#ffdf99')
 }
 for(let j=0;j<17;j++){
  const x=j*52-122,y=105+5*sin(t*.8+j),a=36+15*sin(j+t*.7);
  beam(x,y,x-69,360,a,'#7eeac90b')
 }
 for(let j=0;j<80;j++){
  const x=(j*137+sin(j+t)*7)%650,y=361-((j*41+t*(8+j%9))%267);
  r(x,y,1+j%2,1+j%2,'#b4faff86');if(j%7===0)ring(x,y,3,'#91f8ff72',false);
 }
 for(const side of [0,1]){
  c.save();if(side){c.translate(640,0);c.scale(-1,1)}
  for(let i=0;i<6;i++){
   let x=i*16-7,y=229+13*i+32*sin(i*9);
   r(x,y,22,360-y,'#0d2745');r(x,y,20,4,'#18536a');
   if(i%2===0)for(let j=0;j<37;j++)r(x+12+3*sin(.2*j+t),y-j,3,1,'#1f706e');
  }
  c.restore()
 }
 const turn=stage===2&&s.status==='won';
 c.save();c.translate(shake>0?round(4*sin(t*96)):0,round(2*sin(t*1.6)+(shake>0?3*cos(t*97):0)));
 // 舰桥红屋顶、铁皮烟囱、信号灯。
 for(let k of [-1,1]){
  const x=320+k*104;
  for(let j=0;j<15;j++){
   const u=(j*.137+t*.49)%1;
   ring(x+round(22*u+4*sin(u*10)),24-u*42,round(5+u*11),j%2?'#342039':'#42223c')
  }
  pipe(x-13,20,26,48);r(x-16,18,32,6,dark);stripe(x-12,34,25);
  const mast=320+k*168;
  line(mast,20,mast,65,3,dark);line(mast,20,320+k*61,56,2,dark);line(mast,32,mast+k*72,57,2,dark);
  r(mast-4,19,8,4,'#e76839');r(mast-2,16,4,4,'#fff4a4');light(mast,19,17,'#ff5530aa')
 }
 r(311,4,18,27,dark);r(290,5,59,4,dark);r(296,6,41,1,brass);r(309,0,3,5,brass);
 r(266,21,108,40,dark);r(261,17,118,8,dark);r(265,19,110,3,burn);r(269,25,102,32,rust);
 for(let j=0;j<7;j++){
  const x=273+j*14,y=29;
  r(x,y,11,14,dark);r(x+1,y+1,9,10,turn?'#555975':j===3?'#ff652f':'#ffb542');r(x+2,y+2,7,3,'#ffdf83')
 }
 r(258,46,124,7,dark);stripe(262,46,116);
 for(let k=0;k<2;k++){
  c.save();if(k){c.translate(640,0);c.scale(-1,1)}
  for(let x=81;x<260;x+=13)r(x,48,2,17,dark);r(81,47,179,2,dark);r(81,53,179,1,dark);
  for(let i=0;i<3;i++){
   const x=104+i*41;r(x,37-i%2*10,35,25+i%2*10,dark);r(x+2,39-i%2*10,31,21+i%2*10,'#83383e');
   for(let j=0;j<5;j++)r(x+4+j*6,40-i%2*10,2,20+i%2*10,'#c75c3e')
  }
  c.restore()
 }
 for(let i=0;i<22;i++){
  let x=62+floor(i/2)*4;
  r(x,56+i*3,640-x*2,3,i<2||i>18?dark:i===2?brass:i<9?rust:i<11?burn:i<16?'#53273c':'#272039');
 }
 for(let x=87;x<559;x+=23){
  r(x,68,3,3,'#692638');r(x,68,2,1,'#fbad51');
  if(x<241||x>388){
   ring(x+5,78,6,dark);ring(x+5,78,4,'#47283e');ring(x+5,77,3,turn?'#433a56':'#ff9240');r(x+3,75,4,2,'#ffe27c')
  }
  if(x%3===0)r(x,86,5,4+x%13,'#9c3936');
 }
 r(252,57,136,30,dark);r(255,60,130,23,'#65293a');r(257,62,126,19,'#271e38');
 c.font='16px "Fusion Pixel 12px Proportional SC",sans-serif';c.fillStyle='#ffbd62';c.textAlign='center';c.fillText('锈 潮 号',320,78);
 for(let i=0;i<11;i++){
  const x=128+i*38;
  pipe(x-8,103,16,17);r(x-12,114,24,8,dark);r(x-10,115,20,3,'#6c4961')
 }
 if(stage<2){
  disk(320,110,22);r(298,103,44,14,dark);stripe(301,105,38);
 }
 c.restore();

 // 机械臂、拖网与护板是三个可分别破坏的实体。
 if(stage===0){
  for(const [i,p] of s.targets.entries()){
   const a=i?1:-1,x=320+a*111,y=98;
   const limb=(x,y,u,v)=>{
    beam(x,y,u,v,23,dark);beam(x,y,u,v,18,rust);beam(x,y-3,u,v-3,9,burn);beam(x,y-4,u,v-4,3,brass)
   };
   if(p.hp){
    limb(x,y,p.x,p.y);limb(p.x,p.y,p.x+16*a,p.y+42);disk(p.x+16*a,p.y+42,12);
    for(let k of [-1,1]){
     const cx=p.x+16*a,cy=p.y+44,h=k*(20+3*sin(t*3));
     beam(cx,cy,cx+h,cy+16,10,dark);beam(cx,cy,cx+h,cy+16,6,'#d65b3a');
     beam(cx+h,cy+16,cx+h*.54,cy+33,8,dark);beam(cx+h,cy+16,cx+h*.54,cy+33,4,'#ff9b4a')
    }
   }else for(let j=0;j<5;j++){let u=(t+j*.2)%1;ring(x+sin(u*9)*5,110+u*35,2,'#abeadf77',false)}
   disk(x,y,16);stripe(x-10,y-4,21)
  }
  for(const x of gates){
   const j=s.jets.find(q=>q.x===x),lamp=!j?'#8c5354':j.cancel?aqua:j.age>warning?'#592136':'#ff5139';
   r(x-20,99,40,19,dark);r(x-17,101,34,11,rust);stripe(x-15,104,30);
   r(x-23,116,46,9,dark);r(x-20,117,40,3,j?lamp:'#6f4a55');
   ring(x,101,9,dark);ring(x,101,6,lamp);if(j)light(x,101,26,j.cancel?'#77ffe4c2':'#ff5539e8');
   r(x-3,98,3,2,'#ffede6')
  }
 }else if(stage===1){
  const sinking=s.status==='won';
  c.save();
  if(sinking){c.translate(0,round(95*clamp((t-s.clearedAt)/.82,0,1)**2));c.globalAlpha=.42}
  const netY=x=>139+70*sin((x-75)/570*PI)+6*sin(t*1.4+x/43);
  for(let x=127;x<514;x+=9){
   const h=netY(x);
   line(x,109,x+10,h,1,'#ba96a4a6');line(x+10,109,x,h,1,'#7497bdb8');
   if(x%2)r(x,h-1,3,4,brass)
  }
  for(let j=0;j<10;j++)for(let i=125;i<515;i+=6)line(i,108+(netY(i)-108)*j/9,i+6,108+(netY(i+6)-108)*j/9,j===9?4:1,j===9?'#ffa649':'#473953cc');
  c.restore();
  const y=246+sin(t*2)*5;
  Art.sea(c,'king',530,y,-1,t,1.2);beam(515,y+10,417,196,4,brass);
  for(const offset of [-9,9]){beam(444,212,444+offset,212-offset,3,brass);beam(444+offset,212-offset,420+offset,197-offset,3,brass)}
  if(s.trapped||s.escapedAt!=null&&t-s.escapedAt<.6){
   const k=s.trapped?0:min(1,(t-s.escapedAt)/.6);
   c.save();c.globalAlpha=1-k;c.translate(0,k*80);
   for(let x=153;x<427;x+=12){
    line(x,173,x+12,231,1,'#ffc090aa');line(x+12,173,x,231,1,'#eab1ad92')
   }
   for(let j=0;j<8;j++)r(154,173+j*8,274,1,'#ffb36488');
   for(let u=229;u<303;u+=9){line(150,u,170,u+7,1,'#f9ac6f');line(170,u,150,u+7,1,'#f9ac6f')}
   beam(164,231,429,231,5,dark);beam(164,229,429,229,3,'#f4af55');
   beam(159,302,443,302,4,brass);beam(159,228,159,302,4,brass);
   light(439,264,68,'#ffe5717c');
   for(let k=0;k<3;k++){
    const x=402+14*k+7*sin(5*t);
    beam(x,251,x+9,262,4,'#fff689');beam(x,273,x+9,262,4,'#fff689')
   }
   c.restore()
  }
  if(sinking){
   const x=104+9*sin(t*6);Art.angler(c,x,225,1,t,1.3);
   c.fillStyle='#a3ffde97';c.beginPath();c.moveTo(x+37,195);c.lineTo(295,110);c.lineTo(348,157);c.fill();
   light(320,129,63,'#9effc6');disk(320,129,22);ring(320,129,12,burn);ring(320,129,8,'#fffb9a')
  }
 }else{
  const p=s.targets[0];
  Art.angler(c,78,213+sin(t*1.6)*7,1,t,.96);
  const open=s.open||!p.hp;
  if(s.open){
   for(let j=0;j<2;j++){
    const k=j?1:-1;
    for(let n=0;n<13;n++){
     const phase=(n*.17+t*1.8)%1;
     ring(p.x+k*(40+18*phase+sin(n+t*5)*6),p.y-14-phase*27,2+round(phase*3),'#bff8ff69')
    }
   }
  }
  c.fillStyle=open?'#aaffc347':'#ffe3721f';c.beginPath();c.moveTo(110,190);c.lineTo(p.x-5,p.y-23);c.lineTo(p.x+29,p.y+25);c.fill();
  disk(p.x,p.y,36);
  if(!open)ring(p.x,p.y,23,'#44516b');
  for(let k of [-1,1]){
   const x=p.x+(open?k*34:0)+(k<0?-30:0);
   r(x,p.y-25,30,51,dark);r(x+3,p.y-22,24,45,rust);
   for(let a=-18;a<23;a+=9){r(x+4,p.y+a,22,4,burn);r(x+5,p.y+a,19,1,'#ffae4c')}
   stripe(x+2,p.y-5,25)
  }
  for(let i=0;i<3;i++){
   const on=p.hp>i*layer,x=p.x+13*(i-1);
   r(x-5,p.y-36,10,6,dark);r(x-4,p.y-35,8,4,on?(s.open?aqua:'#ff7551'):'#354b64')
  }
 }
 for(const j of s.jets){
  const {x,w,age,cancel}=j,pre=age<warning;
  c.save();c.globalAlpha=clamp((vent+.16-age)*6.25,0,1);
  if(cancel){
   const u=clamp((age-.62)/1.35,0,1),px=age<.62?x+141*(1-age/.62):x-131*u;
   for(let i=0;i<24;i++){
    const k=i/24;if(k>u)break;
    ring(x-131*k,141+62*k+6*sin(i+t*3),2+i%3,aqua,false)
   }
   Art.puffer(c,px,138+58*u-5*sin(t*6),-1,t,age<.62?1.12:.95);
   r(x-23,116,46,4,aqua);light(x,128,38,'#6fffdba2')
  }else if(pre){
   const y=125;
   r(x-w,y,2*w,359-y,'#ff602d28');
   for(let u=y;u<360;u+=13){
    const col=steady||sin(t*12)>0?'#ff5947':'#ffb744';r(x-w,u,2,9,col);r(x+w-2,u,2,9,col)
   }
   light(x,127,32,'#ff5144b9');ring(x,140,11,dark);ring(x,140,9,'#ef402f');r(x-2,134,4,7,'#fff4ae');r(x-2,143,4,3,'#fff4ae');
   r(x-w,y,2*w*age/warning,3,'#ffd654')
  }else{
   for(let u=120;u<360;u+=4){
    const sw=w-8+7*sin(u*.17+t*16);
    r(x-sw,u,sw*2,4,'#130f29e8');r(x-sw-2,u,4,4,'#753353');r(x+sw-2,u,4,4,'#ae525b')
   }
   if(!steady)globalThis.TidePaint?.frame(c,'sludge',x,141,(age-warning)/jetLength,110,.95);
   for(let i=0;i<33;i++)r(x+sin(i*61)*w*.65,123+(i*47+t*330)%239,2+i%3,5+i%8,i%3?'#552445':'#753a52')
  }
  c.restore()
 }
 const n=s.targets.filter(p=>p.hp>0).sort((a,b)=>hypot(a.x-s.x,a.y-s.y)-hypot(b.x-s.x,b.y-s.y))[0];
 for(const p of s.targets){
  if(!p.hp)continue;
  const x=p.x,y=p.y,locked=p===n&&s.near&&s.open;
  if(s.open||s.trapped){
   const color=s.trapped?'#b3b1bb':locked?aqua:'#ffc253';
   light(x,y,44,locked?'#6fffec9a':'#ff9403ad');
   disk(x,y,stage===2?21:15);
   ring(x,y,stage===2?14:9,p.flash?'#fff9d2':'#f54334');
   ring(x,y,stage===2?10:6,p.flash?'#ffffff':color);
   r(x-2,y-4,4,8,'#fffce1');r(x-4,y-2,8,4,'#fffce1');
   const d=20+round(2*sin(5*t))+(stage===2?6:0);
   for(let i of [-1,1])for(let j of [-1,1]){r(x+i*d,y+j*d,2,7*-j,color);r(x+i*d,y+j*d,-i*7,2,color)}
  }
  const width=stage===2?72:42,sy=stage===2?y+34:y-29;
  r(x-width/2-2,sy-2,width+4,8,dark);r(x-width/2,sy,width*p.hp/p.max,4,s.open?'#ff7650':'#809ab8');
  for(let i=1;i<p.max;i++)r(x-width/2+i*width/p.max,sy,1,4,'#642b4882')
 }
 for(const m of s.mines){
  c.save();c.translate(round(m.x),round(m.y));c.rotate(steady?.3:t*2.4);
  if(m.kind===0){
   r(-15,-7,30,17,dark);stripe(-14,-6,28);r(-12,3,24,5,rust);r(-11,5,20,2,burn);r(-12,-5,24,1,'#fff2b2')
  }else if(m.kind===1){
   for(const a of [-1,0,1])for(const b of [-1,0,1])if(a||b)r(a*10-2,b*10-2,4,4,dark);
   disk(0,0,11);ring(0,0,6,'#52243b');ring(0,0,3,sin(t*9)>0?'#ff6347':'#ae3937');r(-2,-2,2,2,'#fff2b2')
  }else{
   r(-12,-14,24,28,dark);pipe(-8,-12,16,24);r(-11,-13,22,3,brass);r(-11,10,22,3,brass);r(-5,-9,2,18,'#d7e8ec80')
  }
  c.restore();ring(m.x,m.y,15,'#ff765699',false)
 }
 behind?.(c,s);
 if(goal){ring(goal.x,goal.y,6,aqua,false);r(goal.x-2,goal.y,5,1,aqua)}
 if(shot){
  const {x,y,tx,ty,age,good}=shot,prog=clamp(age/.19,0,1);
  if(good&&!steady){
   globalThis.TidePaint?.frame(c,'hit',tx,ty,prog,74,.88);
   globalThis.TidePaint?.frame(c,'sonic',tx,ty,prog,92,.64);
  }
  c.save();c.globalAlpha=1-prog;
  beam(x,y,tx,ty,10,'#6df3ff55');beam(x,y,tx,ty,4,'#98fff4aa');beam(x,y,tx,ty,2,good?'#ffffff':'#88c7eb');
  if(good){
   const cr=round(8+prog*16);
   r(tx-cr,ty-1,cr*2+1,2,'#fff9c4');r(tx-1,ty-cr,2,cr*2+1,'#fff9c4');
   ring(tx,ty,round(10+prog*26),'#ffe888',false)
  }
  for(let i=1;i<5;i++)ring(x+(tx-x)*i/5,y+(ty-y)*i/5,round(4+i+age*19),'#a0fff5',false);
  c.restore()
 }
 {
  const hurt=s.inv>1.12,casting=!!(shot&&shot.age<.16);
  const jx=!steady&&hurt?round(sin(t*70)*3):0,jy=!steady&&hurt?round(cos(t*64)*2):0;
  c.save();if(s.inv>0&&(steady||sin(t*33)>.07))c.globalAlpha=.6;
  light(s.x,s.y,hurt?44:35,hurt?'#ff6549a6':'#16e0ffa1');
  Art.diver(c,s.x+jx,s.y+jy,dir,t,1.09,hurt?'hurt':casting?'cast':'swim');
  if(hurt&&!steady)ring(s.x,s.y,round(18+(1.4-s.inv)*60),'#ff9473aa',false);
  r(s.x-4,s.y-23,9,2,aqua);r(s.x-2,s.y-21,5,2,aqua);r(s.x,s.y-19,1,1,aqua);
  if(n&&s.near&&s.open)beam(s.x-1,s.y+5,s.x+dir*22,s.y+5,4,'#a7f2ec');
  c.restore()
 }
 for(const p of bits)r(p.x,p.y,p.size,p.size,p.color);
 if(!steady&&s.inv>1.26)r(0,0,640,360,'#ff493539');
 c.restore()
}
// 个人航迹只还原游动和命中。标准示范另有独立演算的危险物位置。
function drawDrillRoute(c,f,behind){
 const {part,ms,count,x,y,dir}=f,stage=part.stage,spec=stageInfo[stage],time=ms/1000;
 const targets=spec.units.map((label,i)=>{
  const n={label,hp:spec.hp,max:spec.hp,flash:0};
  setTarget(n,stage,i,time);return n
 });
 let shot=null,face=dir;
 if(part.aim&&count){
  for(let i=0;i<count;i++)targets[part.aim[i][0]].hp--;
  const [id,px,py]=part.aim[count-1],age=(ms-part.marks[count-1])/1000;
  if(age<.18){
   const q={};setTarget(q,stage,id,time-age);face=Math.sign(q.x-px)||dir;
   targets[id].flash=max(0,.13-age);
   shot={x:px,y:py,tx:q.x,ty:q.y,age,good:true}
  }
 }
 const trapped=part.exit!=null&&ms<part.exit;
 const open=!trapped&&(stage!==2||time%cycle>=vent&&count<(1+floor(time/cycle))*layer);
 const s={stage,time,x,y,targets,trapped,escapedAt:part.exit!=null?part.exit/1000:null,open,status:'active',inv:0,jets:[],mines:[]};
 if(f.lesson){
  const l=f.lesson;
  s.jets=l.jets;s.mines=l.mines;s.trapped=l.trapped;s.open=l.open;s.x=l.x;s.y=l.y
 }
 render(c,s,face,0,shot,[],null,false,true,behind)
}
// 重开战后对白只重绘击破后的船底。不读取碰撞、计时或实战逐帧数据。
function battleBackdrop(stage,elite){
 const {state:s,draw}=createTideBattle({stage,elite,steady:true});
 Object.assign(s,{status:'done',x:[408,180,320][stage],y:194,remaining:0,open:false,trapped:false,
  hits:s.spec.hp*s.targets.length,alert:'',hint:'已击破',jets:[],mines:[]});
 for(const t of s.targets)t.hp=0;
 return {state:s,draw,fire:()=>false,update:()=>{}}
}
const api={createTideBattle,battleBackdrop,stageInfo,drawDrillRoute};
if(typeof module!=='undefined')module.exports=api;
else Object.assign(root,api);
})(globalThis);
