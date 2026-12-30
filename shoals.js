/* 码头鱼群图鉴与水下鱼群共用出生水层。岸上仅给出分布参考，水下按当前活鱼逐尾点名。 */
((root)=>{
'use strict';
const Coast=typeof module!=='undefined'?require('./coast.js'):root.TideCoast;
const Migration=typeof module!=='undefined'?require('./migration.js'):root.TideMigration;
const xp=[2,3,6,10],threshold=[0,0,10,30],height=1120;
const bands={
 D:['0100','0011','1000','0112','2012','1212','2123','3223','2313','3232'],
 B:['0110','0211','1212','2210','2121','1213','2123','2233','3232','3233'],
 C:['1101','1110','1121','2112','1222','2123','2133','3323','2333','3332']
};
const depth=y=>Math.max(0,Math.min(48,Math.round((y-60)/21)));
const regions=['0–11 米','12–23 米','24–35 米','36–48 米'];
const midpoint=(lo,hi)=>(lo+hi)/2;
function stock(zone,plan,firstNet=false,random=midpoint,make=(id,x,y,first=false)=>({id,x,y,first})){
 if(!Object.hasOwn(bands,zone))return [];
 const set=[make(0,338,133,true)];
 const rows=bands[zone];
 rows.forEach((band,row)=>{
  const y=103+row*(height-189)/(rows.length-1);
  for(let i=0;i<band.length;i++){
   const x=95+(row%2?-30:30)+i*150+random(-16,16);
   const f=make(+band[i],firstNet&&row===0&&i===1?164:x,y+random(-21,21));
   if(plan?.pressure&&f.id===0&&f.y<286&&f.x>256)continue;
   set.push(f)
  }
 });
 if(!plan)return set;
 for(const row of plan.shoals||[])set.push(make(...row));
 for(const index of plan.fixed){
  const [x,y]=Coast.sites[zone][index];
  set.push(make(y<307?(zone==='C'?1:0):y<515?1:y<770?2:3,x,y-13))
 }
 if(plan.fixed.length===Coast.sites[zone].length){
  const group=Migration.routes[zone];
  for(let j=0;j<Migration.number;j++){
   const f=make(group.kinds[j%3],107+j*72,group.y+Math.sin(j*1.4)*24);
   if(!firstNet)f.migrant=j;
   set.push(f)
  }
 }
 return set
}
function inspect(fish,id,player){
 if(!Number.isInteger(id)||id<0||id>3)return null;
 const result={id,xp:xp[id],required:threshold[id],rank:Math.max(1,id),short:Math.max(0,threshold[id]-player.xp),
  rows:regions.map(label=>({label,n:0,ref:null})),n:0,near:null};
 const d=f=>Math.hypot(player.x-f.x,player.worldY-f.y);
 for(const f of fish){
  if(f.caught||f.id!==id)continue;
  const row=result.rows[Math.min(3,Math.floor(depth(f.y)/12))];
  row.n++;result.n++;
  if(!row.ref||d(f)<d(row.ref))row.ref=f;
  if(!result.near||d(f)<d(result.near))result.near=f
 }
 return result
}
// 在水下可选择一层内的最近目标。追踪引用真实游动个体，不会重刷鱼群。
function unlockPath(fish,player){
 const seen=fish.filter(f=>!f.caught&&threshold[f.id]<=player.xp);
 if(!seen.length)return null;
 seen.sort((a,b)=>Math.hypot(player.x-a.x,player.worldY-a.y)-Math.hypot(player.x-b.x,player.worldY-b.y));
 return seen[0]
}
// 升级只计算本趟仍在水里的鱼，不为尚未救下的伙伴预支经验。
// 任意一步换成当前经验更高的鱼，后续解锁只会提早。用这个上界求最少尾数，
// 再在不增加尾数的候选中取就近的一尾。鱼篓不足时优先带回较多的经验。
function upgrade(fish,player,id,room,first=-1,orders=null){
 if(![2,3].includes(id)||!Number.isInteger(room)||room<0||!Number.isSafeInteger(player.xp)||player.xp<0)return null;
 const required=threshold[id],start=player.xp,stock=[[],[],[],[]];
 for(const f of fish)if(!f.caught&&Number.isInteger(f.id)&&stock[f.id])stock[f.id].push(f);
 const count=stock.map(a=>a.length);
 const best=(value,n,skip=-1)=>{
  const left=count.slice();if(skip>=0)left[skip]--;
  let cost=0;
  while(cost<n&&value<required){
   let j=id-1;
   while(j>=0&&(value<threshold[j]||!left[j]))j--;
   if(j<0)break;
   left[j]--;cost++;value+=xp[j]
  }
  return {value,cost}
 };
 const all=best(start,Infinity),limit=best(start,room);
 const needed=all.value<required?null:all.cost;
 const steps=[],tally=[0,0,0,0];
 let x=player.x,y=player.worldY,after=start;
 const distance=f=>(f.x-x)**2+(f.y-y)**2;
 function nearest(a){
  let pick=null;
  for(const f of a)if(!pick||distance(f)<distance(pick))pick=f;
  return pick
 }
 while(after<required&&steps.length<limit.cost){
  const options=[];
  for(let j=0;j<id;j++){
   if(!count[j]||threshold[j]>after)continue;
   const next=best(after+xp[j],limit.cost-steps.length-1,j);
   if(next.value>=Math.min(limit.value,required))options.push(nearest(stock[j]))
  }
  // 岸上点名或等玩家按 F 时先保留已显示的鱼种，仍以真实可追、没有额外尾数为前提。
  // 为备菜单练级时，只在不多占一格、经验目标不降低的路线间优先补缺。
  const wanted=orders&&nearest(options.filter(f=>orders[f.id]>tally[f.id]));
  const ref=(!steps.length&&options.find(f=>f.id===first))||wanted||nearest(options);if(!ref)break;
  const j=ref.id;
  after+=xp[j];count[j]--;tally[j]++;
  steps.push({id:j,ref,depth:depth(ref.y),after});
  stock[j].splice(stock[j].indexOf(ref),1);
  x=ref.x;y=ref.y
 }
 const spare=room-steps.length,ready=after>=required;
 const target=ready&&spare?nearest(stock[id]):null;
 return {id,start,required,room,needed,steps,tally,spare,ready,after,target,
  remaining:count[id],short:Math.max(0,required-start),next:steps[0]?.ref||target}
}
// 原海域底图和水中同一套像素精灵。只动展示鱼，不推进实际潜水时钟。
function draw(c,art,sea,id,t){
 const {width:w,height:h}=c.canvas;
 const color=c.createLinearGradient(0,0,0,h);
 color.addColorStop(0,id===3?'#19597b':'#288fa3');color.addColorStop(1,'#08264c');
 c.fillStyle=color;c.fillRect(0,0,w,h);
 if(sea?.complete&&sea.naturalWidth){
  const width=sea.naturalWidth,height=Math.min(sea.naturalHeight,width*h/w);
  c.globalAlpha=.38;c.drawImage(sea,0,(sea.naturalHeight-height)*[.17,.25,.54,.81][id],width,height,0,0,w,h);c.globalAlpha=1
 }
 for(let j=0;j<3;j++){
  const x=42+j*74+5*Math.sin(t*.54+j);
  c.fillStyle='#bdeeff12';c.beginPath();c.moveTo(x,0);c.lineTo(x+14,0);c.lineTo(x-27,h);c.lineTo(x-74,h);c.fill()
 }
 for(let j=0;j<18;j++){
  const u=Math.round(7+(j*81)%193+3*Math.sin(t*1.3+j)),v=Math.round(h-(t*(5+j%6)+j*43)%(h+8));
  c.fillStyle='#c0fff687';c.fillRect(u,v,2,1);
  if(j%4===0){c.fillRect(u-1,v+1,1,2);c.fillRect(u,v+3,2,1);c.fillRect(u+2,v+1,1,2)}
 }
 art.fish(c,id,Math.round(w*.5+12*Math.sin(t*.92)),Math.round(h*.51+5*Math.sin(t*1.28)),1,t,id===3?3.45:3.95)
}
const api={xp,threshold,height,depth,stock,inspect,unlockPath,upgrade,draw};
if(typeof module!=='undefined')module.exports=api;else root.TideShoals=api
})(globalThis);
