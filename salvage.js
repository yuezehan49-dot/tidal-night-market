/* 净海图与逐段领航。路线只引用本次下潜的现存物件，回收仍由潜水碰撞判定。 */
((root)=>{
'use strict';
const N=typeof module!=='undefined'?require('./navigation'):root.TideNav;
const filters=['all','fixed','drift'];
const type=p=>p.point==null?'drift':'fixed';
const title=p=>p.bottle?'塑料瓶':'废渔网';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const origin=s=>({x:s.x,y:s.worldY});
const here=p=>({x:p.x,y:p.y});
const byDepth=(a,b)=>a.y-b.y||a.x-b.x;
function route(s,goods,first){
 const order=[],pool=goods.slice();
 let pos=origin(s),length=0;
 while(pool.length){
  let i=order.length?-1:pool.indexOf(first);
  if(i<0){
   i=0;
   for(let k=1;k<pool.length;k++)if(distance(pos,pool[k])<distance(pos,pool[i]))i=k
  }
  const p=pool.splice(i,1)[0];order.push(p);length+=distance(pos,p);pos=p
 }
 const air=Math.max(0,Math.floor(s.airTime*s.oxygen/100));
 const travel=Math.ceil(length/130+order.length*.15);
 return {order,travel,air,short:!!order.length&&air<travel+5}
}
// 相邻两件和本人可能重叠。优先横向错开编号，在原坐标与号码之间留短引线。
function positions(s,refs){
 const marks=[],busy=[N.marker(origin(s))];
 for(const p of refs){
  const m=N.marker(p);
  let spot=null;
  for(let i=0;!spot&&i<=12;i++){
   const offsets=i?[i*12,-i*12]:[0];
   for(const dx of offsets){
    const x=m.x+dx,y=m.y;
    if(x<44||x>290||busy.some(b=>Math.abs(b.x-x)<23&&Math.abs(b.y-y)<23))continue;
    spot={x,y};break
   }
  }
  if(!spot)spot=m;
  busy.push(spot);marks.push({ref:p,...spot,raw:m})
 }
 return marks
}
function plan(s,survey,filter='all',first=null){
 const all=survey.waste.filter(p=>!p.done).sort(byDepth);
 if(!filters.includes(filter))filter='all';
 const refs=all.filter(p=>filter==='all'||type(p)===filter);
 const legs=route(s,refs,first);
 return {...legs,filter,marks:positions(s,refs),counts:{all:all.length,fixed:all.filter(p=>p.point!=null).length,drift:all.filter(p=>p.drift!=null).length}}
}
function at(plan,x,y){
 const p={x,y};let best=17,found=null;
 for(const m of plan.marks){
  const d=distance(p,m);
  if(d<best){found=m.ref;best=d}
 }
 return found
}
function next(plan){return plan?.order.find(p=>!p.done)||null}
function status(plan,s){
 const p=next(plan);if(!p)return null;
 const index=plan.marks.findIndex(m=>m.ref===p)+1;
 const left=plan.order.filter(q=>!q.done).length;
 return {p,index,left,done:plan.order.length-left,moving:s.mark?.ref===p,
   name:(type(p)==='fixed'?'固定':'漂来')+' '+N.meters(p)+' 米',heading:N.heading(s,{...here(p),range:29})}
}
function paint(c,s,survey,path){
 N.plot(c,s,[],survey,null);
 const {marks,order}=path;
 c.save();const me=N.marker(origin(s));
 if(order.length){
  c.beginPath();c.moveTo(me.x,me.y);
  for(const p of order){const raw=N.marker(p);c.lineTo(raw.x,raw.y)}
  c.setLineDash([4,3]);c.lineWidth=2;c.strokeStyle='#ffdc7e';c.stroke();c.setLineDash([])
 }
 for(const {x,y,raw} of marks){
  if(x===raw.x)continue;
  c.strokeStyle='#c8faff';c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(raw.x,raw.y);c.stroke();
  c.fillStyle='#fff7e0';c.fillRect(raw.x-2,raw.y-2,4,4)
 }
 c.font='14px "Fusion Pixel 12px Proportional SC",sans-serif';c.textBaseline='middle';c.textAlign='center';
 marks.forEach(({ref,x,y},i)=>{
  x=Math.round(x);y=Math.round(y);
  const active=ref===order[0];
  const paint=(d,col)=>{c.fillStyle=col;c.fillRect(x-d,y-d,d*2,d*2)};
  if(active)paint(12,'#fff5a7');
  paint(10,'#092941');paint(8,active?'#ffc262':ref.point!=null?'#8cf2d7':'#e6c5ff');
  c.fillStyle='#10243a';c.fillText(i+1,x,y+1)
 });
 c.restore()
}
const api={filters,type,title,plan,at,next,status,paint};
if(typeof module!=='undefined')module.exports=api;else root.TideSalvage=api
})(globalThis);
