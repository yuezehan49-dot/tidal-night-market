/* 手抛网。瞄准和收口都使用潜水中的真实坐标。只在网口合拢的一刻返回候选鱼，交由原捕捞方法入篓。 */
((host)=>{
'use strict';
const Hunt=typeof module!=='undefined'?require('./fishHunt.js'):host.TideHunt;
const {min,max,hypot,round,PI,sin,cos}=Math;
const clamp=(v,lo,hi)=>max(lo,min(hi,v));
const filters=(rank,need)=>[-1,...(need.some(Boolean)?[-2]:[]),...Array.from({length:rank+1},(_,i)=>i)];
const total=bag=>bag.reduce((n,v)=>n+v,0);
function create(s,{need=[0,0,0,0],orders=false,target=null,relaxed=false,upgraded=false,dir=1}={}){
 const room=s.capacity-total(s.bag);
 if(room<=0)return null;
 const modes=filters(s.rank,need);
 const h={
  phase:'aim',age:0,rank:s.rank,room,need:need.slice(),modes,
  filter:orders&&modes.includes(-2)?-2:-1,relaxed,
  ox:s.x,oy:s.worldY,cam:s.camera,x:s.x,y:s.worldY,
  reach:140+Number(upgraded)*22,r:0,wide:76+Number(upgraded)*6+Number(relaxed)*10,
  flight:0,opening:relaxed?.92:.68,hold:relaxed?1.12:.51,closing:relaxed?1.65:1.15,haul:.54,
  queued:false,haulFish:[],eligible:[],glow:false
 };
 h.r=h.wide;place(h,target?.x??s.x+dir*62,target?.y??s.worldY);
 return h
}
function place(h,x,y){
 if(h.phase!=='aim'||!Number.isFinite(x)||!Number.isFinite(y))return false;
 const dx=clamp(x,20,620)-h.ox,dy=clamp(y,max(56,h.cam+21),min(1084,h.cam+338))-h.oy;
 const f=min(1,h.reach/max(1,hypot(dx,dy)));
 h.x=h.ox+dx*f;h.y=h.oy+dy*f;return true
}
function cycle(h){
 if(h.phase!=='aim')return false;
 h.filter=h.modes[(h.modes.indexOf(h.filter)+1)%h.modes.length];return true
}
function targets(h,fish){
 const dist=f=>hypot(h.x-f.x,h.y-f.y);
 const possible=fish.filter(f=>!f.caught&&f.id<=h.rank&&(h.filter<0||h.filter===f.id)&&
  f.y-h.cam>20&&f.y-h.cam<338&&dist(f)<=h.r&&(!f.ai||Hunt.available(null,f,true,h.glow)));
 possible.sort((a,b)=>dist(a)-dist(b));
 const result=[],need=h.need.slice();
 for(const f of possible){
  if(h.filter===-2){if(!need[f.id])continue;need[f.id]--}
  result.push(f);if(result.length===h.room)break
 }
 return result
}
function toss(h){
 if(h.phase!=='aim')return false;
 h.phase='flight';h.age=0;h.flight=.2+hypot(h.x-h.ox,h.y-h.oy)/680;
 h.eligible=[];h.r=14;return true
}
function close(h,fish){
 if(h.phase==='flight'){h.queued=true;return null}
 if(h.phase!=='open')return null;
 h.wideCatch=h.glow;h.haulFish=targets(h,fish);h.phase='haul';h.age=0;h.eligible=[];h.glow=false;return h.haulFish
}
function step(h,dt,input,fish){
 if(!Number.isFinite(dt)||dt<=0||h.phase==='stowed')return null;
 h.age+=dt;
 if(h.phase==='aim'){
  if(input.target)place(h,input.target.x,input.target.y+h.cam);
  const x=input.dx||0,y=input.dy||0,gain=dt*(h.relaxed?124:170)/max(1,hypot(x,y));
  if(x||y)place(h,h.x+x*gain,h.y+y*gain);
  h.eligible=targets(h,fish);return null
 }
 if(h.phase==='flight'&&h.age>=h.flight){h.age-=h.flight;h.phase='open'}
 if(h.phase==='open'){
  const growing=clamp(h.age/h.opening,0,1);
  const fading=clamp((h.age-h.opening-h.hold)/h.closing,0,1);
  h.r=18+(h.wide-18)*sin(growing*PI/2)*(1-fading*fading);
  h.glow=h.r>=h.wide*.935;
  if(fading>=1||h.queued)return close(h,fish);
  h.eligible=targets(h,fish)
 }
 if(h.phase==='haul'&&h.age>=h.haul)h.phase='stowed';
 return null
}

// 移动网圈、撒开、收紧和拖回共用同一套大小与位置。先画网线，再画玩家。
function draw(c,h,t,steady,line,pixel,glint,art){
 const tau=PI*2,phase=h.phase,aim=phase==='aim',active=phase==='open';
 const flight=phase==='flight'?min(1,h.age/h.flight):1;
 const pull=phase==='haul'?min(1,h.age/h.haul):0;
 const p=flight*(1-pull*pull),dx=h.x-h.ox,dy=h.y-h.oy,face=dx<0?-1:1;
 const x=round(h.ox+dx*p),y=round(h.oy+dy*p-(steady?0:19*sin(PI*flight)));
 const r=max(5,phase==='flight'?7+flight*9:h.r*(1-pull)**2);
 const color=h.glow?'#ffdf73':h.filter===-2?'#a4ffb4':'#78ede9';
 const knot=(x,y,c1='#fff1a2')=>{c.fillStyle='#09355d';pixel(c,x-3,y-3,7,7);c.fillStyle=c1;pixel(c,x-2,y-2,5,5);c.fillStyle='#ffffff';pixel(c,x-1,y-2,2,2)};
 const ring=(x,y,r,n,dashed)=>{
  for(let i=0;i<n;i++){
   const a=i*tau/n,b=(i+(dashed?.63:1))*tau/n;
   const u=x+r*cos(a),v=y+r*sin(a),u2=x+r*cos(b),v2=y+r*sin(b);
   c.fillStyle='#0f3459';line(c,u,v+1,u2,v2+1);
   c.fillStyle=color;line(c,u,v,u2,v2);
   if(i%(n/8)===0)knot(u,v,h.glow?'#fff894':i%(n/4)===0?'#f28e48':'#e5fff7')
  }
 };
 c.save();
 if(aim){
  for(let i=0;i<96;i++){
   const a=tau*i/96;
   c.fillStyle=i%4?'#79f9e977':'#9cfff2b0';
   pixel(c,h.ox+cos(a)*h.reach,h.oy+sin(a)*h.reach,2,2)
  }
 }
 let px=h.ox+face*17,py=h.oy+5;
 for(let i=1;i<=22;i++){
  const f=i/22,u=round(h.ox+face*17*(1-f)+(x-h.ox)*f),v=round(h.oy+5*(1-f)+(y-h.oy)*f+sin(f*PI)*(7+flight*4));
  if(!aim||i%2){
   c.fillStyle='#123752';line(c,px,py+1,u,v+1);c.fillStyle=aim?'#b5fefe8a':'#f7d081';line(c,px,py,u,v)
  }
  px=u;py=v
 }
 if(!aim){
  c.fillStyle=h.glow?'#fff1b964':'#a6efe584';
  for(let j=-5;j<=5;j++){
   const u=r*j/6/Math.SQRT2,v=Math.sqrt(max(0,r*r/2-u*u));
   line(c,x+u-v,y+u+v,x+u+v,y+u-v);line(c,x+u+v,y-u+v,x+u-v,y-u-v)
  }
 }
 if(active||aim){
  for(const f of h.eligible){
   c.fillStyle='#fff282';glint(c,f.x+f.dir*11,f.y-9,2);
   c.fillStyle='#a6fff3';
   for(const a of [-1,1])for(const b of [-1,1]){
    pixel(c,f.x+a*19,f.y+b*10,-a*5,-b*2);pixel(c,f.x+a*19,f.y+b*10,-a*2,-b*5)
   }
  }
  c.fillStyle='#0c2846';pixel(c,x-8,y-1,17,3);pixel(c,x-1,y-8,3,17);
  c.fillStyle='#ffed8c';pixel(c,x-7,y,15,1);pixel(c,x,y-7,1,15)
 }
 ring(x,y,r,48,aim);
 if(active){
  const left=clamp((h.opening+h.hold+h.closing-h.age)/(h.opening+h.hold+h.closing),0,1);
  const base=round(clamp(y+r+9,h.cam+27,h.cam+310));
  c.fillStyle='#082642';pixel(c,x-27,base,55,6);
  c.fillStyle=left<.22?'#fa8f65':color;pixel(c,x-25,base+2,round(left*51),2)
 }
 if(pull){
  const k=min(1,2.6*pull);
  for(const f of h.haulFish)art.fish(c,f.id,round(x+(f.x-h.x)*(1-k)),round(y+(f.y-h.y)*(1-k)),f.dir,t*2)
 }
 c.restore()
}
const api={create,place,cycle,targets,toss,close,step,draw};
if(typeof module!=='undefined')module.exports=api;else host.TideCastNet=api
})(globalThis);
