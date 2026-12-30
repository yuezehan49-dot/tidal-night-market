/* 鱼灯引路。全程只读岸上的存档。幼鱼由游动与灯光带回，全部抵达后才记一次成绩。 */
((root)=>{
'use strict';
const E=typeof module!=='undefined'?require('./coast'):root.TideCoast;
const {min,max,abs,round,hypot,sin,cos}=Math;
const clamp=(x,a,b)=>max(a,min(x,b)),distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const tracks={
 D:{name:'旧街桥洞',title:'穿过旧网',length:1320,exit:180,depth:148,
  shoal:[[183,152,0],[317,105,1],[555,232,0],[759,142,1],[1015,258,0]],
  gates:[[405,137,66,10,.95],[869,222,63,14,.9]],
  jellies:[[663,192,90,1.25]],flow:[]},
 B:{name:'邮灯水道',title:'借道潮流',length:1630,exit:156,depth:306,
  shoal:[[176,214,1],[311,127,2],[532,263,1],[702,118,0],[1030,246,2],[1336,128,1]],
  gates:[[396,210,61,19,1.1],[809,122,55,18,1.3],[1198,207,59,21,1.45]],
  jellies:[[949,181,95,1.32]],flow:[[516,733,58],[1268,1443,-66]]},
 C:{name:'珊瑚迷廊',title:'避开水母',length:1930,exit:208,depth:494,
  shoal:[[176,136,3],[314,216,1],[546,117,0],[702,242,3],[1025,131,2],[1230,229,3],[1554,117,1]],
  gates:[[407,151,57,28,1.34],[820,226,50,26,1.38],[1120,146,53,31,1.45],[1608,205,48,32,1.43]],
  jellies:[[615,181,92,1.5],[951,195,83,1.34],[1376,181,96,1.54],[1688,177,84,1.4]],
  flow:[[463,684,-48],[1309,1514,59]]}
};
const open=(g,z)=>!!g.route&&E.open(g,z);
const fresh=()=>Object.fromEntries(E.zones.map(z=>[z,{count:0,intact:0,best:0,relaxed:0,day:0}]));
function read(value,g){
 const bad=()=>{throw TypeError('鱼灯引路记录不完整')};
 const book=fresh();
 for(const z of E.zones){
  const row=book[z],data=value?.[z];
  if(!data||Array.isArray(data))bad();
  for(const k in row){
   if(!Number.isSafeInteger(data[k])||data[k]<0||data[k]>999999999)bad();
   row[k]=data[k]
  }
  const records=Number(!!row.best)+Number(!!row.relaxed);
  if(row.day>g.day||!!row.day!==!!row.count||row.intact>row.count||!!records!==!!row.count||records>row.count||
     row.count&&!open(g,z)||row.best&&row.best<1000||row.relaxed&&row.relaxed<1000)bad()
 }
 return book
}
const format=ms=>{
 if(!ms)return '—';
 const tenths=Math.floor(ms/100);
 return Math.floor(tenths/600)+'分'+String(Math.floor(tenths/10)%60).padStart(2,'0')+'.'+(tenths%10)+'秒'
};
function create(g,z,options={}){
 if(!open(g,z))return null;
 const r=tracks[z],relaxed=!!options.relaxed,restored=E.restored(g,z);
 const h={x:84,y:181,vx:0,vy:0,dir:1};
 const fish=r.shoal.map(([x,y,id],i)=>({x,y,id,i,ox:x,oy:y,vx:0,vy:0,dir:i%2?1:-1,follow:false,home:false,lost:false,order:0,wait:0}));
 const goals={x:r.length-86,y:r.exit,arch:true};
 const s={z,r,relaxed,restored,h,fish,goals,cam:0,t:0,age:0,started:false,done:false,recorded:false,
  course:null,pointer:null,path:[{x:h.x,y:h.y}],rings:[],message:'',note:0,light:0,cool:0,calls:0,drops:0,safe:0,joined:0,
  radius:106+(restored?18:0)+(relaxed?28:0),cycle:relaxed?1.7:2.5,protection:1.38+(restored?.25:0)+(relaxed?.48:0),
  gates:r.gates.map(([x,y,half,amp,rate])=>({x,y,cy:y,half:half+(relaxed?15:0),amp,rate})),
  jellies:r.jellies.map(([x,y,amp,rate])=>({x,y,ox:x,oy:y,amp,rate})),flow:r.flow};
 const cue=(message,kind='bell',time=1.28)=>{s.message=message;s.note=time;options.sound?.(kind)};
 const emit=(a,style)=>s.rings.push({x:a.x,y:a.y,age:0,style});
 // 返身接落单幼鱼时，先过玩家身边的网口，不能隔着几道网直奔最左端。
 const band=(a,b)=>{
  const step=b.x<a.x?-1:1;
  for(let i=step<0?s.gates.length-1:0;i>=0&&i<s.gates.length;i+=step){
   const p=s.gates[i];if((p.x-a.x)*step>0&&(b.x-p.x)*step>0)return p
  }
  return null
 };
 // 光线在网孔内可以通过，网布另一侧的幼鱼需要先游到开口再招呼。
 function reaches(f){
  if(f.home||f.follow||f.wait>0||distance(f,h)>s.radius)return false;
  const gate=band(f,h);
  return !gate||abs(f.y+(h.y-f.y)*(gate.x-f.x)/(h.x-f.x)-gate.y)<gate.half-2
 }
 function focus(){
  let found=null,best=Infinity;
  for(const f of fish)if(!f.follow&&!f.home){
   const d=distance(h,f)+(f.lost?-165:0);
   if(d<best){found=f;best=d}
  }
  return found||goals
 }
 function invite(){
  let n=0;
  for(const f of fish)if(reaches(f)){
   f.follow=true;f.lost=false;f.order=++s.joined;f.vx*=.45;f.vy*=.45;n++;
   if(s.course===f)s.course=null;
   emit(f,'friend')
  }
  if(n)cue(n+' 尾跟上了','good');
  return n
 }
 function light(){
  if(s.done||s.cool>0)return false;
  s.started=true;s.calls++;s.cool=s.cycle;s.light=s.protection;
  emit(h,'lamp');
  if(!invite())cue('灯光护住鱼群','wave',.8);
  return true
 }
 function follow(f){
  if(s.done)return false;
  if(s.course&&!f){s.course=null;s.pointer=null;s.note=0;return false}
  s.started=true;s.pointer=null;s.note=0;
  s.course=f||focus();
  return true
 }
 function point(x,y,touch=false){
  if(s.done)return;
  const p={x:clamp(x+s.cam,28,r.length-32),y:clamp(y,52,305)};
  const nearest=fish.find(f=>!f.home&&!f.follow&&distance(f,p)<(touch?28:22));
  if(nearest){if(reaches(nearest)&&s.cool<=0)light();else follow(nearest);return}
  if(distance(goals,p)<36){follow(goals);return}
  s.started=true;s.course=null;s.pointer=p
 }
 function stop(){s.pointer=null;s.course=null}
 function drift(a){
  if(s.light>0)return 0;
  let v=0;
  for(const [x,end,amount] of s.flow)if(a.x>x&&a.x<end)v+=amount*sin((a.x-x)*Math.PI/(end-x));
  return v*(s.relaxed?.5:1)
 }
 function guide(a,b,body=0){
  const g=band(a,b);
  if(!g)return b;
  const d=abs(a.x-g.x),sign=a.x<g.x?1:-1;
  if(d>92)return {x:g.x-sign*38,y:g.y};
  if(d>body+10&&abs(a.y-g.y)>g.half-body-8)return {x:g.x-sign*(body+6),y:g.y};
  return {x:g.x+sign*35,y:g.y}
 }
 function move(a,dt,ix,iy,speed,radius){
  const flow=drift(a);
  const blend=1-Math.exp(-dt*(radius>5?14:11));
  a.vx+=(ix*speed-a.vx)*blend;a.vy+=(iy*speed+flow-a.vy)*blend;
  if(abs(a.vx)>4)a.dir=Math.sign(a.vx);
  const old=a.x;
  a.x=clamp(a.x+dt*a.vx,25,r.length-27);
  a.y=clamp(a.y+dt*a.vy,52,303);
  for(const gate of s.gates){
   if(abs(a.x-gate.x)>=radius+3)continue;
   const gap=gate.half-radius;
   if(abs(a.y-gate.y)<=gap)continue;
   if(abs(old-gate.x)<radius+3){
    a.y=clamp(a.y,gate.y-gap,gate.y+gap);a.vy=0
   }else{
    a.x=gate.x+Math.sign(old-gate.x)*(radius+3);a.vx=0
   }
  }
 }
 function steer(a,b,speed){
  const dx=b.x-a.x,dy=b.y-a.y;
  const d=hypot(dx,dy),v=max(1,d);
  return [dx/v,dy/v,min(speed,d*6)]
 }
 function trace(n){
  const j=max(0,s.path.length-n-1),p=s.path[j];
  return {x:p.x,y:p.y}
 }
 function tick(dt,input){
  const index=s.relaxed?.68:1;
  s.t+=dt;s.note=max(0,s.note-dt);s.safe=max(0,s.safe-dt);
  s.cool=max(0,s.cool-dt);s.light=max(0,s.light-dt);
  for(const ring of s.rings)ring.age+=dt;
  s.rings=s.rings.filter(r=>r.age<.72);
  for(const [i,g] of s.gates.entries())g.y=g.cy+g.amp*sin(s.t*g.rate*index+i*1.42);
  for(const [i,j] of s.jellies.entries()){
   j.x=j.ox+18*cos(s.t*.8*index+i*2.7);j.y=j.oy+j.amp*sin(s.t*j.rate*index+i*1.96)
  }
  let dx=input.dx||0,dy=input.dy||0,v=156;
  const mag=hypot(dx,dy);
  if(mag>.025){stop();s.started=true;dx/=max(1,mag);dy/=max(1,mag)}
  else if(s.pointer||s.course){
   const u=s.course||s.pointer;
   if(s.course?(u.arch?distance(h,u)<14:reaches(u)&&distance(h,u)<min(60,s.radius*.58)):distance(h,u)<5)stop();
   else [dx,dy,v]=steer(h,guide(h,u,10),v)
  }
  if(s.started)s.age+=dt;
  move(h,dt,dx,dy,v,10);
  if(distance(h,s.path.at(-1))>3){s.path.push({x:h.x,y:h.y});if(s.path.length>54)s.path.shift()}
  s.cam+=(clamp(h.x-238,0,r.length-640)-s.cam)*(1-Math.exp(-dt*7));
  const tail=fish.filter(f=>f.follow&&!f.home).sort((a,b)=>a.order-b.order);
  for(const f of fish){
   f.wait=max(0,f.wait-dt);
   const phase=f.i*1.78;
   if(f.home)continue;
   if(!f.follow){
    f.x=f.ox+(f.lost?5:12)*sin(phase+s.t*1.04);f.y=clamp(f.oy+8*cos(phase+s.t*1.76),52,303);
    f.dir=cos(phase+s.t*1.04)>0?1:-1;continue
   }
   const seat=tail.indexOf(f),nearArch=!band(f,goals)&&distance(h,goals)<52;
   const p=nearArch?goals:trace(5+seat*3);
   let goal=nearArch?p:{x:p.x-(seat<2?11:5)*h.dir,y:clamp(p.y+(seat%2?-1:1)*(10+seat*.95)+3*sin(s.t*3+phase),54,302)};
   if(!nearArch&&distance(f,h)>126)goal=h;
   const target=guide(f,goal,5);
   const a=steer(f,target,distance(f,h)>95?212:177);
   move(f,dt,...a,5);
   if(nearArch&&distance(f,goals)<22){
    f.home=true;emit(f,'home');options.sound?.('coin');continue
   }
   if(!s.light&&!s.safe&&s.jellies.some(j=>distance(j,f)<(s.relaxed?13:23))){
    f.follow=false;f.lost=true;f.wait=.5;f.ox=f.x;f.oy=f.y;f.dir=-1;s.safe=1.45;s.drops++;
    if(s.course)s.course=f;
    emit(f,'drop');cue('有幼鱼掉队了 · 回头点灯','bad',1.45)
   }
  }
  if(s.light>0)invite();
  if(fish.every(f=>f.home)){
   s.done=true;s.course=null;s.pointer=null;s.note=0;options.sound?.('stamp')
  }
 }
 function update(dt,input={}){
  if(s.done||!Number.isFinite(dt)||dt<=0)return;
  if(input.stop)stop();
  let remaining=min(dt,.5);
  while(remaining>.00001&&!s.done){
   const step=min(1/90,remaining);tick(step,input);remaining-=step
  }
 }
 function report(){
  const following=fish.filter(f=>f.follow&&!f.home).length,home=fish.filter(f=>f.home).length,near=fish.filter(reaches).length;
  const target=s.course||focus();
  return {following,home,near,target,total:fish.length,missing:fish.length-following-home,
   ms:round(s.age*1000),direction:abs(target.x-h.x)<42?(target.y<h.y?'↑':'↓'):target.x<h.x?'←':'→',
   distance:round(distance(h,target)/16),gate:band(h,target),flow:drift(h)}
 }
 return {state:s,update,light,point,stop,follow,report,reaches}
}
function record(g,run){
 const s=run?.state;if(!s?.done||s.recorded||!open(g,s.z))return null;
 const {ms,home}=run.report();
 if(home!==tracks[s.z].shoal.length||!Number.isSafeInteger(ms)||ms<1000||ms>999999999)return null;
 const row=g.escort[s.z],key=s.relaxed?'relaxed':'best',previous=row[key];
 const better=!previous||ms<previous;
 row.count++;row.day=g.day;if(s.drops===0)row.intact++;
 if(better)row[key]=ms;
 s.recorded=true;
 return {z:s.z,total:home,ms,drops:s.drops,calls:s.calls,better,previous,best:row[key],first:row.count===1}
}
const api={tracks,create,record,open,fresh,read,format};
if(typeof module!=='undefined')module.exports=api;else root.TideEscort=api
})(globalThis);

