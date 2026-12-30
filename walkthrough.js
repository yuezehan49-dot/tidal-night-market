/* 多层小屋、长桌和灶台共用的行走控制。场景坐标独立于码头位置。 */
((root)=>{
'use strict';
const {abs,hypot,min,max,round}=Math;
const clamp=(v,lo,hi)=>max(lo,min(v,hi));
// 第四个和第五个点之间是楼梯，楼下的路从右往左走。
const routes={
 room:[[101,165],[147,179],[207,171],[257,155],[324,278],[252,296],[182,308],[106,326]],
 square:[[68,233],[578,233]],guests:[[63,231],[585,231]],counter:[[108,201],[523,201]],relay:[[123,251],[520,251]]
};
const objects=[
 {x:124,y:143,stand:[165,176]},
 {x:96,y:265,stand:[142,318]},
 {x:188,y:308,stand:[228,300]}
];
const seats={apron:321,reach:472,meal:235};
function rail(vertices){
 let length=0;
 const joints=vertices.map(([x,y],i)=>{
  if(i){const [x0,y0]=vertices[i-1];length+=hypot(x-x0,y-y0)}
  return {x,y,d:length}
 });
 function point(d){
  const next=joints.findIndex((o,i)=>i&&o.d>=d);
  if(next<0)return {...joints.at(-1)};
  const a=joints[next-1],b=joints[next],p=clamp((d-a.d)/(b.d-a.d),0,1);
  return {x:a.x+(b.x-a.x)*p,y:a.y+(b.y-a.y)*p,d}
 }
 function locate(x,y){
  let best=Infinity,out=0;
  for(let i=1;i<joints.length;i++){
   const a=joints[i-1],b=joints[i],len=b.d-a.d;
   const off=clamp(((x-a.x)*(b.x-a.x)+(y-a.y)*(b.y-a.y))/len,0,len);
   const p=point(a.d+off),away=hypot(x-p.x,y-p.y);
   if(away<best){best=away;out=p.d}
  }
  return out
 }
 return {point,locate,joints,length}
}
function make(kind,start,{steady=false,speed=212}={}){
 const track=rail(routes[kind]),{point,locate,joints,length}=track;
 const room=kind==='room';
 const dist=(x,y)=>locate(x,room?y:joints[0].y);
 let d=dist(...start),goal=null,finish=null;
 const actor={...point(d),dir:room?-1:1,walking:false,moved:false,kind,aim:null};
 function stop(){goal=null;finish=null;actor.aim=null;actor.walking=false}
 function place(next){
  const old=actor.x;
  d=clamp(next,0,length);
  Object.assign(actor,point(d));actor.walking=abs(actor.x-old)>.01;
  if(actor.walking)actor.dir=actor.x>old?1:-1
 }
 function stepTo(x,y,after){
  const q=dist(x,y);
  if(after&&(goal===q&&finish||abs(d-q)<6||steady)){
   place(q);stop();after();return
  }
  if(!after)actor.moved=true;
  goal=q;finish=after||null;actor.aim=point(q)
 }
 function tick(dt,x=0,y=0){
  if(!Number.isFinite(dt)||dt<=0)return;
  const advance=dt*speed;
  if(x||y){
   stop();actor.moved=true;
   if(!room){place(d+(x||-y)*advance);return}
   const top=joints[3].d,bottom=joints[4].d;
   if(y>0){if(d<bottom)place(min(bottom,d+advance));return}
   if(y<0){if(d>top)place(max(top,d-advance));return}
   if(d<=top)place(clamp(d+x*advance,0,top));
   else if(d>=bottom)place(clamp(d-x*advance,bottom,length));
   else place(clamp(d+x*advance,top,bottom));
   return
  }
  actor.walking=false;
  if(goal==null)return;
  const gap=goal-d;
  if(abs(gap)<=advance){
   const cb=finish;place(goal);stop();cb?.();return
  }
  place(d+Math.sign(gap)*advance)
 }
 function focus(guests){
  if(!actor.moved||guests.length<2)return guests[0];
  return guests.reduce((a,b)=>abs(a.x-actor.x)<=abs(b.x-actor.x)?a:b)
 }
 function placeName(){
  if(kind==='room')return d<=joints[3].d?'二楼':d>=joints[4].d?'一楼':actor.walking?(actor.dir===1?'正在下楼':'正在上楼'):'楼梯';
  if(kind==='counter')return actor.x>444?'碗架前':actor.x>=296?'老摊主身旁':'面锅边';
  if(kind==='square')return actor.x<296?'红棚摊外':actor.x>425?'船坞旁':'灯下';
  if(kind==='relay')return actor.x<242?'阿海身旁':actor.x>401?'老周身旁':'两张空凳';
  return ''
 }
 return {actor,stepTo,tick,focus,stop,placeName}
}
function draw(c,v,actor,t,steady){
 const {x,y,dir,walking,aim,kind}=actor,{r}=v;
 const scale=kind==='room'?(y>=268?1.54:1.39):kind==='relay'?2.56:1.18;
 if(aim){
  const w=4+(steady?0:round(2*Math.sin(t*5)));
  r(aim.x-w-3,aim.y+1,w*2+6,2,'#fff8a5');r(aim.x-w,aim.y+3,w*2,2,'#e07632')
 }
 r(x-12*scale,y-2,24*scale,4,'#0c142c73');r(x-9*scale,y+2,18*scale,2,'#0c142c62');
 if(kind==='room')v.light(x-6,y-21,45,'#ffb3604f');
 Art.person(c,'hero',round(x),round(y),dir,t,walking?'walk':'idle',scale);
 const u=y-scale*37-7;
 r(x-6,u-1,12,3,'#17273c');r(x-5,u,10,2,'#ffdf68');r(x-3,u+2,6,2,'#ffdf68');r(x-1,u+4,2,2,'#ffdf68')
}
// 关键动作的首尾与下一道具位置相接。动画不改背包与货币。
const lengths={apron:1.3,reach:1.56,meal:1.45};
function gesture(key,t){
 const p=clamp(t/lengths[key],0,1);
 const ease=n=>{const x=clamp(n,0,1);return x*x*(3-2*x)};
 const reach=ease(p/.38),lift=ease((p-.38)/.62),swing=Math.sin(lift*Math.PI);
 const result={p,end:p===1,kind:key};
 if(key==='reach'){
  const x=498-42*lift+39*swing,y=63+96*lift-11*swing;
  return {...result,x,y,handX:485+13*reach-35*lift+39*swing,handY:153-78*reach+96*lift-11*swing,
   tip:round(14*reach*(1-lift))}
 }
 if(key==='meal'){
  const place=ease((p-.1)/.84);
  return {...result,x:231+146*place,y:198-40*Math.sin(place*Math.PI)-2*place,step:round(73*place)}
 }
 const x=386-68*lift,y=140+64*lift-11*swing;
 return {...result,x,y,handX:343+32*reach-53*lift,handY:159-8*reach+53*lift-11*swing,fold:lift}
}
// 三种捎话的动作只改画面，道具不进库存。逐句进度取自剧本行号，续读时直接显示前一句的落点。
function familyPose(id,index,seconds=0,brief=false,steady=false){
 const ease=(from,length)=>{
  if(steady)return 1;
  const p=clamp((seconds-from)/length,0,1);
  return p*p*(3-2*p)
 };
 const act=(at,lag,duration)=>index>at?1:index===at?ease(lag,duration):0;
 const near=id==='3.2-挪碗',reply=id==='3.2-直说',ginger=id==='3.2-圆场';
 const move=near?act(0,.71,.62):0;
 const left=near?act(0,0,.44):0,right=near?act(0,.24,.45):0;
 const reach=near?act(0,1.27,.28)*(1-act(1,0,.34)):0;
 const coins=id==='3.1'?act(brief?4:8,0,.3):id==='3.2'||reply?1:0;
 const refund=reply?act(2,0,.78):0;
 const slices=ginger?act(1,0,.58):id==='3.3'?1:0;
 return {
  noodle:id!=='3.1'||index>=(brief?5:10),
  gap:round(141-78*move),stools:move<.89,
  bowls:[{x:round(199+80*left),y:round(201-23*Math.sin(left*Math.PI))},
         {x:round(441-80*right),y:round(201-23*Math.sin(right*Math.PI))}],
  sticks:near?act(0,.54,.27):0,reach,coins,refund,slices,
  clink:near&&reach>.94||reply&&refund>.96
 }
}
const api={routes,objects,seats,make,draw,rail,gesture,lengths,familyPose};
if(typeof module!=='undefined')module.exports=api;else root.TideWalk=api
})(globalThis);
