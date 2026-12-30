/* 海底相册。保留定格时的海域、视野和实际入镜生物，不储存位图和外部链接。 */
((root)=>{
'use strict';
const migration=typeof module!=='undefined'?require('./migration.js'):root.TideMigration;
const coast=typeof module!=='undefined'?require('./coast.js'):root.TideCoast;
const limit=9,zooms=[1,1.5,2,3,4],bounds=[16,16,17,18,34,26,23,44];
const W=640,H=360,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const labels=['银鳞鱼','晚霞鲷','月光鱿','金灯鱼','海王','海龟邮差','刺豚','灯笼鮟鱇'];
const isInt=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
// 鱼贴近左上边缘时，负的小数会舍入为 -0。与 JSON 存档保持同一个零。
const normalized=n=>n===0?0:n;
function aim(p,x=p.x,y=p.y,z=p.z){
 z=clamp(Math.round(z),0,zooms.length-1);
 const w=Math.ceil(W/zooms[z]/2),h=Math.ceil(H/zooms[z]/2);
 return {...p,x:clamp(Math.round(x),w,W-w),y:clamp(Math.round(y),h,H-h),z}
}
function frame(p){
 const mag=zooms[p.z],w=W/mag,h=H/mag;
 return {x:p.x-w/2,y:p.y-h/2,w,h,mag}
}
function find(p){
 const {x,y,w,h,mag}=frame(p);
 const visible=p.life.map(a=>{
  const [id,u,v]=a,rx=bounds[id],ry=id<4?11:rx*.84;
  const margin=Math.min((w/2-Math.abs(u-p.x))/rx,(h/2-Math.abs(v-p.y))/ry);
  const delta=Math.hypot((u-p.x)/w,(v-p.y)/h);
  return {id,a,margin,delta,px:(u-x)*mag,py:(v-y)*mag,depth:id===4?10:id===5?15:clamp(Math.round((p.cam+v-60)/21),0,48)}
 }).filter(o=>o.margin>0).sort((a,b)=>a.delta-b.delta);
 const subject=visible[0];
 const stars=subject?1+Number(subject.margin>=1)+Number(subject.margin>=1&&subject.delta<.105&&mag>=1.5):0;
 const names=[...new Set(visible.map(o=>labels[o.id]))];
 return {subject,stars,names,visible}
}
// 每个对象依次为图鉴编号、镜头坐标、朝向、相位与外观。相位按百分之一弧度记录。
// 回游只统计整尾在取景框内的成员。一般同框和主角星级仍按原办法计算。
function shoal(p){
 const fish=p.life.filter(migration.member);
 if(!fish.length)return null;
 const {w,h,mag}=frame(p);
 const count=fish.filter(([id,u,v])=>Math.abs(u-p.x)+bounds[id]<=w/2&&Math.abs(v-p.y)+11<=h/2).length;
 const full=count===migration.number;
 const xs=fish.map(f=>f[1]),ys=fish.map(f=>f[2]);
 return {name:migration.routes[p.zone].name,found:fish.length,count,full,mag,
  u:(Math.min(...xs)+Math.max(...xs))/2,v:(Math.min(...ys)+Math.max(...ys))/2}
}
function centerShoal(p,z=2){
 const group=shoal(p);
 if(!group)return p;
 return aim(p,group.u,group.v,z)
}
function collection(photos){
 const table={D:null,B:null,C:null};
 for(const [i,p] of photos.entries()){
  const group=shoal(p);
  if(!group?.full)continue;
  const last=table[p.zone];
  if(!last||group.mag>last.mag)table[p.zone]={i,mag:group.mag}
 }
 return table
}
function pose(s,time){
 const a=s.pufferPose;
 return a?.until>time?a.style:0
}
function scene(g,s,school,time,guests=[],visitors=[],steady=false){
 const cam=clamp(Math.round(s.camera),0,760);
 const p={day:g.day,zone:s.zone,cam,x:320,y:180,z:0,t:Math.round(clamp(time,0,200)*100),
  clarity:coast.clarity(s,g.heart),life:[]};
 const add=(id,x,y,dir,t,style=0)=>{
  x=normalized(Math.round(x));y=normalized(Math.round(y-cam));
  if(id<0||x<0||x>=W||y<0||y>=H||p.life.length>=72)return;
  p.life.push([id,x,y,dir<0?-1:1,Math.round(((t%6.2832)+6.2832)%6.2832*100),style])
 };
 for(const f of school.fish)if(!f.caught)add(f.id,f.x,f.y,f.dir,time+f.phase,s.migration&&f.migrant!=null?migration.style:+(f.lampIndex!=null));
 for(const o of s.beacons||[]){
  if(!o.big&&!o.hp&&o.timer>2.5)continue;
  add(o.big?7:6,o.x,o.y,o.dir,time,+(o.hp>0))
 }
 const who={king:4,turtle:5,side4A:4,side4B:5,side4C:6};
 for(const o of [...visitors,...guests]){
  const id=who[o.k||o.key];if(!Number.isInteger(id))continue;
  add(id,o.x,o.y+(steady?0:3*Math.sin(time*2)),o.x>320?-1:1,steady?0:time,o.pose?pose(s,time):+(o.k==='king'))
 }
 return p
}
// 点屏幕锁定附近生物；“下一个”依次浏览不同个体，开放给键盘和单指操作。
function lock(p,n){
 if(!p.life.length)return p;
 const [id,u,v]=p.life[(n%p.life.length+p.life.length)%p.life.length];
 return aim(p,u,v,id===7?2:Math.max(3,p.z))
}
function tap(p,u,v){
 const rect=frame(p),x=rect.x+u*rect.w,y=rect.y+v*rect.h;
 let n=-1,d=48;
 p.life.forEach(([,a,b],i)=>{const r=Math.hypot(a-x,b-y);if(r<d){d=r;n=i}});
 return n<0?aim(p,x,y,Math.max(2,p.z)):lock(p,n)
}
// 取景框中的触点以画面宽高为单位。双指夹住的水下位置跟着中点移动，
// 倍率仍按原有五档保存。两个切换阈值错开，防止在两档之间反复跳动。
function gestures(){
 const points=new Map(),minSpan=22;
 let single=null,pair=null;
 const valid=q=>q&&Number.isFinite(q.x)&&Number.isFinite(q.y);
 function measure(){
  const [a,b]=points.values();
  return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,span:Math.hypot((a.x-b.x)*W,(a.y-b.y)*H)}
 }
 function anchor(p,q){
  const r=frame(p);
  return {x:r.x+r.w*q.x,y:r.y+r.h*q.y,span:q.span,mag:r.mag,z:p.z}
 }
 function down(p,id,q,type='touch'){
  if(!valid(q)||points.has(id)||points.size>=2||points.size&&(type!=='touch'||single.type!=='touch'))return false;
  points.set(id,{x:q.x,y:q.y});
  if(points.size===1)single={type,q,p,moved:false};
  else{
   const pos=measure();pair=pos.span<minSpan?null:anchor(p,pos);
   single.moved=true
  }
  return true
 }
 function move(p,id,q){
  if(!points.has(id)||!valid(q))return null;
  points.set(id,{x:q.x,y:q.y});
  if(points.size===1){
   const o=single.p,r=frame(o),dx=single.q.x-q.x,dy=single.q.y-q.y;
   if(!single.moved&&Math.hypot(dx,dy)<.017)return null;
   single.moved=true;
   return aim(o,o.x+r.w*dx,o.y+r.h*dy,single.afterPinch?o.z:o.z||1)
  }
  const pos=measure();
  if(!pair){if(pos.span>=minSpan)pair=anchor(p,pos);return null}
  const ideal=pair.mag*pos.span/pair.span;
  let z=pair.z;
  while(z<zooms.length-1&&ideal>Math.sqrt(zooms[z]*zooms[z+1])*1.04)z++;
  while(z>0&&ideal<Math.sqrt(zooms[z-1]*zooms[z])*.96)z--;
  pair.z=z;
  const x=pair.x-(pos.x-.5)*W/zooms[z],y=pair.y-(pos.y-.5)*H/zooms[z];
  return aim(p,x,y,z)
 }
 function up(p,id,canceled=false){
  if(!points.delete(id))return null;
  pair=null;
  // 两根手指不同时离开，留下的那根可以继续平移，但不能触发点按对焦。
  if(points.size){
   single={type:'touch',q:points.values().next().value,p,moved:true,afterPinch:true};return null
  }
  const old=single;single=null;
  return canceled||old.moved?null:tap(p,old.q.x,old.q.y)
 }
 function clear(){points.clear();single=null;pair=null}
 return {down,move,up,clear}
}
function cut(p){
 const {x,y,w,h}=frame(p);
 const life=p.life.filter(([id,a,b])=>a>=x-bounds[id]&&a<=x+w+bounds[id]&&b>=y-bounds[id]&&b<=y+h+bounds[id]).map(a=>a.slice());
 return {...p,life}
}
function read(photos,g){
 const fail=()=>{throw new TypeError('相册数据不完整')};
 if(!Array.isArray(photos)||photos.length>limit)fail();
 return Array.from(photos,v=>{
  if(!v||typeof v!=='object')fail();
  const {day,zone,cam,x,y,z,t,clarity,life}=v;
  if(!isInt(day,1,g.day)||!['D','B','C'].includes(zone)||zone!=='D'&&!g.endings.includes(zone)||
    !isInt(cam,0,760)||!isInt(x,0,W)||!isInt(y,0,H)||!isInt(z,0,zooms.length-1)||
    !isInt(t,0,20000)||!isInt(clarity,0,2)||!Array.isArray(life)||!life.length||life.length>72)fail();
  const p={day,zone,cam:normalized(cam),x,y,z:normalized(z),t:normalized(t),clarity:normalized(clarity),life:Array.from(life,a=>{
   if(!Array.isArray(a)||a.length!==6||!isInt(a[0],0,zone==='D'?7:3)||!isInt(a[1],0,639)||
     !isInt(a[2],0,359)||![-1,1].includes(a[3])||!isInt(a[4],0,629)||(!isInt(a[5],0,a[0]===6&&g.elite?3:1)&&!migration.member(a)))fail();
   return a.map(normalized)
  })};
  if(p.life.some(migration.member)&&(!g.coast||!g.waste||!coast.restored(g,zone)||!migration.proper(p.life,zone)))fail();
  if(aim(p).x!==x||aim(p).y!==y||!find(p).subject)fail();
  return cut(p)
 })
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function keep(g,s,p,slot=g.photos.length){
 const a=g.photos;
 if(!s||s.zone!==p.zone||p.day!==g.day||!find(p).subject||!isInt(slot,0,Math.min(a.length,limit-1))||
    slot<a.length&&a.length<limit)return false;
 const take=read([p],g)[0];
 if(a.some(o=>same(take,o)))return false;
 a[slot]=take;s.photoChanges=(s.photoChanges||0)+1;
 (s.photoSlots??=[])[slot]=true;return true
}
function delta(a,b){
 return (b.photos||[]).filter((o,i)=>!same(o,a.photos?.[i])).length
}
function matches(a,b,zone){
 if(!a.photos&&!b.photos)return true;
 return !!a.photos&&!!b.photos&&a.photos.length<=b.photos.length&&
  b.photos.every((o,i)=>same(o,a.photos[i])||(!a.photos[i]||b.photos.length===limit)&&o.zone===zone&&o.day===a.day)
}
// 每一格只计算一次同框记录。主角、三星和海域都以相册目前留下的照片为准。
function catalog(photos){
 const species=labels.map((label,id)=>({id,label,slots:[],lead:[],best:-1,stars:0})),areas={D:0,B:0,C:0};
 photos.forEach((p,i)=>{
  const a=find(p);areas[p.zone]++;
  const seen=new Set(a.visible.map(o=>o.id));
  for(const n of seen){
   const row=species[n],lead=a.subject.id===n;
   row.slots.push(i);
   if(lead)row.lead.push(i);
   if(row.best<0||lead&&a.stars>row.stars){row.best=i;row.stars=lead?a.stars:0}
  }
 });
 return {species,areas,total:species.filter(s=>s.slots.length).length,leads:species.filter(s=>s.lead.length).length,
  triple:species.filter(s=>s.stars===3).length,zones:Object.values(areas).filter(Boolean).length}
}
function leaving(photos,slot,shot){
 const from=catalog(photos),to=catalog(photos.map((p,n)=>n===slot?shot:p));
 const lost=[],lead=[],triple=[];
 for(const s of from.species){
  const q=to.species[s.id];
  if(s.slots.length&&!q.slots.length)lost.push(s.label);
  else if(s.lead.length&&!q.lead.length)lead.push(s.label);
  else if(s.stars===3&&q.stars<3)triple.push(s.label)
 }
 return {lost,lead,triple,area:Object.keys(from.areas).find(k=>from.areas[k]&&!to.areas[k])||''}
}
// 在按下 C 时实际留下的画面中找主角。边缘目标需重试焦距，不能把离镜头更近的邻鱼算作已对焦。
function targets(p){
 const rows=labels.map((_,id)=>({id,count:0,frames:[]}));
 p.life.forEach(([id,x,y],i)=>{
  const r=rows[id];r.count++;
  let best=null;
  const inspect=(u,v,z)=>{
   const q=aim(p,u,v,z),a=find(q);
   if(a.subject?.a!==p.life[i])return;
   const score=a.stars*100-a.subject.delta*30-Math.abs((id===7?2:3)-z)*.5;
   if(!best||score>best.score)best={q,score,i,stars:a.stars,depth:a.subject.depth}
  };
  inspect(x,y,id===7?2:3);
  if(!best||best.stars<3)inspect(x,y,4);
  if(!best||best.stars<3)inspect(x,y,2);
  if(!best)inspect(x,y,1);
  if(best)r.frames.push(best)
 });
 for(const row of rows)row.frames.sort((a,b)=>b.score-a.score||a.i-b.i);
 return rows
}
function choose(rows,id,previous=-1){
 const a=rows[id]?.frames;
 if(!a?.length)return null;
 return a[(a.findIndex(f=>f.i===previous)+1)%a.length]
}
const api={gestures,collection,shoal,centerShoal,catalog,leaving,targets,choose,labels,bounds,limit,pose,aim,frame,find,scene,lock,tap,cut,read,keep,delta,matches};
if(typeof module!=='undefined')module.exports=api;else root.TideLens=api
})(globalThis);
