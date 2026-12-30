/* 鱼灯回游图。只从主场读取位置，选中路线不开始计时。 */
((host)=>{
'use strict';
const width=544,height=116;
const open=f=>!f.follow&&!f.home;
const seconds=n=>(Math.max(1,Math.ceil(n*10-1e-7))/10).toFixed(1)+' 秒';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const toX=(r,x)=>Math.round(13+(width-26)*x/r.length);
const toY=y=>Math.round(22+(height-36)*(Math.min(303,Math.max(52,y))-52)/251);
const project=(r,p)=>({x:toX(r,p.x),y:toY(p.y)});
// 0 是回游口，其余从左到右按出生位置固定编号。掉队只改位置和状态，不改编号。
function target(s,id){
 if(!Number.isInteger(id)||id<0||id>s.fish.length)return null;
 if(!id)return s.goals;
 const f=s.fish[id-1];return open(f)?f:null
}
function snapshot(run,pick){
 const s=run.state,q=run.report();
 if(s.done)return null;
 const {r,h,fish,goals}=s;
 const lost=fish.filter(f=>f.lost&&open(f)).sort((a,b)=>distance(h,a)-distance(h,b));
 const goal=target(s,pick)||s.course||lost[0]||q.target;
 const id=goal===goals?0:goal.i+1;
 const left=goal.x<h.x,sign=left?-1:1;
 const between=p=>sign*(p.x-h.x)>0&&sign*(goal.x-p.x)>0;
 const gates=s.gates.filter(between).sort((a,b)=>sign*(a.x-b.x));
 const jellies=s.jellies.filter(p=>between(p)||Math.min(distance(p,h),distance(p,goal))<66);
 const on=!!id&&run.reaches(goal),canCall=on&&s.cool<=0;
 const trail=[h,...gates,goal].map(p=>project(r,p));
 const seats=fish.map(f=>{
  const state=f.home?'home':f.follow?'with':f.lost?'lost':run.reaches(f)?'near':'free';
  const label={home:'到家',with:'跟随',lost:'掉队',near:'灯下',free:'待接'}[state];
  return {id:f.i+1,species:f.id,state,label,selectable:open(f),...project(r,f)}
 });
 const meters=Math.round(distance(h,goal)/16);
 const guide=canCall?'点灯会召来光圈里的 '+q.near+' 尾。':
  on?'离幼鱼很近，等灯回亮。':goal.wait>0?'幼鱼受惊，靠近后稍等再点灯。':
  !id&&q.following&&!q.missing?'抵达拱门，等整群幼鱼游进去。':
  !id&&q.following?'先把跟上的 '+q.following+' 尾送回，再折返。':
  !id?'先认路，幼鱼要跟上才会到家。':jellies.length?'粉色水母会惊鱼，经过时点灯。':'靠近光圈后点灯，让它跟上。';
 const direction=Math.abs(goal.x-h.x)<35?(goal.y<h.y?'上':'下'):left?'左':'右';
 const route=(meters?direction+' '+meters+' 米':'已靠近')+(gates.length?' · 过 '+gates.length+' 道网口':'');
 const lamp=s.light>0?'保护 '+seconds(s.light):s.cool>0?'回亮 '+seconds(s.cool):'鱼灯可用';
 return {id,seats,lamp,canCall,route,guide,lost:lost.length,following:q.following,home:q.home,total:q.total,ms:q.ms,
  trail,arch:project(r,goals),hero:project(r,h),jellies:jellies.length,gates:gates.length}
}
function choose(run,id,call=false){
 const s=run.state,goal=target(s,id);
 if(s.done||!goal)return false;
 if(call){
  if(!id||!run.reaches(goal)||!run.light())return false;
  run.stop();return true
 }
 return run.follow(goal)
}
function hit(model,x,y){
 if(!model||!Number.isFinite(x)||!Number.isFinite(y))return null;
 const p={x:x*width,y:y*height},spots=[...model.seats.filter(i=>i.selectable),{id:0,...model.arch}];
 let best=23,id=null;
 for(const m of spots){
  const d=Math.min(distance(p,m),distance(p,{x:m.x,y:m.y-11}));
  if(d<best){best=d;id=m.id}
 }
 return id
}
// 只画开图这一刻。网口高度与水母取实时值，沿途虚线经过玩家要穿过的每个网口。
function draw(canvas,run,model){
 const s=run.state,r=s.r,c=canvas.getContext('2d'),{round,floor,sin,PI}=Math;
 c.save();c.imageSmoothingEnabled=false;
 const rect=(x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(round(x),round(y),round(w),round(h))};
 const color={D:'#167d86',B:'#265a9b',C:'#3d558c'}[s.z];
 const grad=c.createLinearGradient(0,0,0,height);
 grad.addColorStop(0,color);grad.addColorStop(.64,'#0d394f');grad.addColorStop(1,'#071e3b');
 rect(0,0,width,height,grad);
 // 水纹、浅滩和流向
 for(let x=0;x<width;x+=4){
  rect(x,1+round(1.5*sin(x*.16)),4,2,'#9ce5df92');
  const top=height-5-3*sin(x*.03)-3*sin(x*.15);
  rect(x,top,4,14,'#10364a');rect(x,top,4,1,'#2b6263')
 }
 for(let i=0;i<62;i++)rect((i*2731+18)%width,7+(i*41)%99,1+i%3,1,'#87ebec47');
 for(const [a,b,f] of s.flow){
  const x=toX(r,a),w=toX(r,b)-x;
  rect(x,4,w,height-9,'#73dae31d');
  for(let k=0;k<4;k++)for(let i=-4;i<=4;i++)rect(x+w/2+i,14+26*k-Math.sign(f)*Math.abs(i),1,2,'#91e9ea97')
 }
 for(const gate of s.gates){
  const x=toX(r,gate.x),y=toY(gate.y),d=round(gate.half*(height-36)/251);
  for(const sign of [-1,1]){
   for(let j=d+1;j<height;j++){
    const v=y+sign*j;if(v<1||v>height-2)break;
    rect(x-3,v,7,1,'#092136');rect(x+Math.abs(j%10-5)-2,v,1,1,'#7faeaf');
    rect(x-Math.abs(j%10-5)+2,v,1,1,'#478697')
   }
   rect(x-5,y+sign*d-2,11,5,'#291f3b');rect(x-4,y+sign*d-1,9,3,'#eead59');
   rect(x-4,y+sign*d-1,9,1,'#ffeda3')
  }
 }
 for(const j of s.jellies){
  const {x,y}=project(r,j);
  rect(x-5,y-3,11,5,'#ff688e');rect(x-3,y-5,7,3,'#ff9ba1');rect(x-2,y-4,3,1,'#fff0ca');
  rect(x-6,y+1,13,2,'#ffafc0');
  for(let i=-1;i<=1;i++){rect(x+4*i,y+3,1,4,'#ffafc0');rect(x+4*i+1,y+6,1,2,'#fc7cb2')}
 }
 const arch=model.arch;
 rect(arch.x-9,arch.y-6,18,18,'#12374c');rect(arch.x-5,arch.y-10,11,3,'#77f4d8');
 for(const d of [-1,1]){
  rect(arch.x+d*8-1,arch.y-6,3,17,'#67c7be');rect(arch.x+d*6-1,arch.y-8,3,4,'#b4ffee')
 }
 host.Art.icon(c,'lamp',arch.x,arch.y,.84);
 for(let j=1;j<model.trail.length;j++){
  const a=model.trail[j-1],p=model.trail[j],n=Math.max(1,floor(distance(a,p)/6));
  for(let i=0;i<n;i++){
   const x=a.x+(p.x-a.x)*i/n,y=a.y+(p.y-a.y)*i/n;
   rect(x-1,y-1,4,4,'#2c2b43bb');rect(x,y,2,2,'#ffe584')
  }
 }
 const halo=(x,y,color)=>{for(let i=0;i<24;i++){
  const a=PI*i/12;rect(x+15*Math.cos(a)-1,y+11*Math.sin(a)-1,2,2,color)
 }};
 const h=model.hero;
 if(!model.id)halo(arch.x,arch.y,'#ffed99');
 for(const m of model.seats)if(m.state==='with'){
  rect(m.x-3,m.y-2,7,4,'#082b3e');rect(m.x-2,m.y-1,5,2,'#96fcdc')
 }
 host.Art.diver(c,h.x,h.y,s.h.dir,s.t,.68);
 rect(h.x-2,h.y-13,5,3,'#ffda76');rect(h.x-1,h.y-10,3,2,'#ffda76');
 c.font='bold 11px monospace';c.textAlign='center';c.textBaseline='middle';
 const selected=model.seats.filter(m=>m.selectable).sort((a,b)=>Number(a.id===model.id)-Number(b.id===model.id));
 for(const m of selected){
  const active=m.id===model.id,tone=m.state==='lost'?'#ff8d77':active?'#ffe06b':'#bcfcfc';
  if(active||m.state==='lost')halo(m.x,m.y,tone);
  host.Art.fish(c,m.species,m.x,m.y,s.fish[m.id-1].dir,s.t,.83);
  const y=m.y-15;
  rect(m.x-7,y-6,14,13,'#112036');rect(m.x-6,y-5,12,11,tone);
  c.fillStyle='#102438';c.fillText(String(m.id),m.x,y+1)
 }
 c.restore()
}
const api={width,height,snapshot,choose,hit,draw};
if(typeof module!=='undefined')module.exports=api;else host.TideFryChart=api
})(globalThis);
