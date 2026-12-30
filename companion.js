/* 旧街的灯笼鮟鱇。同行仅属于这一趟潜水。灯跟随真实废物坐标，回收仍由潜水员完成。 */
((root)=>{
'use strict';
const {max,min,hypot,abs,exp,round,sin,cos,PI}=Math;
const berth={x:266,y:934},range=110;
const clamp=(n,lo,hi)=>max(lo,min(n,hi));
const dist=(s,o)=>hypot(o.x-s.x,o.y-s.worldY);
function create(s,canMeet){
 if(!canMeet||s.zone!=='D')return null;
 const body=s.beacons?.find(b=>b.big&&b.hp===0&&b.phase==='free');
 if(!body)return null;
 return {body,mode:'rest',side:-1,vx:0,vy:0,shine:0,focus:null,wake:[],trail:0}
}
function waking(s){
 return !!(s.partner&&!s.hand&&!s.guard&&!s.entering&&!s.charging&&!s.winding)
}
function within(s){
 return !!(s.partner&&dist(s,s.partner.body)<=range)
}
function available(s){
 return waking(s)&&(s.partner.mode==='along'||within(s))
}
function locate(s){
 const p=s.partner;
 if(!p)return null;
 const home=p.mode==='back'&&!within(s),at=home?berth:p.body;
 return {key:'buddy',name:p.mode==='along'?'同行的巨鱼':'灯笼鮟鱇 · 同游',x:at.x,y:at.y,depth:p.mode==='rest'||home?42:undefined,range:76,icon:'lamp',
  tip:p.mode==='along'?'灯光指向漂浮的杂物。按 F 游过去，C 可以合影。':'按 K 或点「邀巨鱼同游」，巨鱼会照出废物。'}
}
// 保持当前灯光，只有更近的目标明显占优时才切换。主动标出的废物始终优先。
function find(s,items){
 if(!s.partner||s.partner.mode!=='along')return null;
 if(s.mark?.id===-1&&!s.mark.ref.done&&items.includes(s.mark.ref))return s.mark.ref;
 const held=s.partner.focus;
 let best=null,score=Infinity;
 for(const o of items){
  if(o.done)continue;
  const d=dist(s,o)-(o===held?42:0);
  if(d<score){score=d;best=o}
 }
 return best
}
function switchMode(s,items){
 if(!available(s))return '';
 const p=s.partner,m=p.body;
 p.mode=p.mode==='along'?'back':'along';
 p.side=m.x<s.x?-1:1;
 p.focus=find(s,items);p.shine=1;
 return p.mode
}
function tick(s,t,dt,items,steady=false){
 const p=s.partner;
 if(!p||p.mode==='rest'||!Number.isFinite(dt)||dt<=0)return;
 const m=p.body,here=p.mode==='along',anim=steady?0:t;
 p.shine=max(0,p.shine-dt);
 p.focus=find(s,items);
 if(s.x<153)p.side=1;
 if(s.x>487)p.side=-1;
 const x=here?clamp(s.x+p.side*(102+5*sin(anim*1.61)),53,587):berth.x;
 // 贴近海床时逐渐抬高，不在一条等深线上反复转身。
 const descent=clamp((s.worldY-864)/156,0,1),lift=78*descent*descent*(3-2*descent);
 const y=here?clamp(s.worldY+27-lift+7*cos(anim*1.14),108,1010):berth.y;
 const dx=x-m.x,dy=y-m.y,d=hypot(dx,dy);
 if(!here&&d<3&&hypot(p.vx,p.vy)<15){
  p.mode='rest';m.x=berth.x;m.y=berth.y;m.dir=1;p.vx=p.vy=0;p.wake.length=0;return
 }
 const speed=min(214,d*5.65),factor=1-exp(-dt*10.4);
 p.vx+=(dx/max(d,1)*speed-p.vx)*factor;p.vy+=(dy/max(d,1)*speed-p.vy)*factor;
 m.x=clamp(m.x+dt*p.vx,48,592);m.y=clamp(m.y+dt*p.vy,93,1027);
 const face=abs(p.vx)>69?p.vx:here?(p.focus&&abs(p.focus.x-m.x)>40?p.focus.x:s.x)-m.x:dx;
 if(abs(face)>11)m.dir=face>0?1:-1;
 if(!steady){
  p.trail-=dt;
  if(p.trail<=0&&hypot(p.vx,p.vy)>60){
   p.trail=.09;p.wake.push({x:m.x-32*m.dir,y:m.y+6*sin(t*5.1),time:t})
  }
  while(p.wake.length&&t-p.wake[0].time>.76)p.wake.shift()
 }
}
function beam(c,s,t,steady=false){
 const p=s.partner;if(!p||p.mode==='rest')return;
 const m=p.body,f=p.focus,anim=steady?1.5:t;
 const ux=round(m.x+39*m.dir),uy=round(m.y-16);
 const dot=(x,y,r,color)=>{c.fillStyle=color;c.fillRect(round(x),round(y),r,r)};
 c.save();
 for(const b of p.wake){
  const age=t-b.time;
  c.globalAlpha=max(0,.78-age);
  dot(b.x+4*cos(age*7),b.y-13*age,2,'#fff5a9');dot(b.x+7,b.y+4-age*8,2,'#90f5ec')
 }
 c.globalAlpha=1;
 if(p.mode==='along'){
  const glow=c.createRadialGradient(ux,uy,0,ux,uy,63);
  glow.addColorStop(0,'#fffabcaa');glow.addColorStop(1,'#ffe59b00');
  c.fillStyle=glow;c.fillRect(ux-64,uy-64,128,128);
  if(f&&!f.done){
   const dx=f.x-ux,dy=f.y-uy,len=hypot(dx,dy);
   if(len>1){
    const length=min(len+13,308),x=ux+dx*length/len,y=uy+dy*length/len;
    const w=min(39,length*.195),nx=dy*w/len,ny=-dx*w/len;
    const ray=c.createLinearGradient(ux,uy,x,y);
    ray.addColorStop(0,'#fffad4a5');ray.addColorStop(.6,'#e4f4be42');ray.addColorStop(1,len<270?'#addcb521':'#72efcb00');
    c.fillStyle=ray;c.beginPath();c.moveTo(ux,uy);c.lineTo(x+nx,y+ny);c.lineTo(x-nx,y-ny);c.closePath();c.fill();
    for(let k=0;k<9;k++){
     const z=(anim*.61+k/9)%1,u=sin(7*k+anim*2)*z*.36;
     dot(ux+(x-ux)*z+u*nx,uy+(y-uy)*z+u*ny,2,k%3?'#9cecd891':'#fff2a5c2')
    }
   }
   if(abs(f.y-s.camera-180)<215&&len<320){
    for(let j=0;j<14;j++){
     const a=j*PI/7+anim*.81;
     dot(f.x+22*sin(a),f.y+19*cos(a),2,j%2?'#8bfceb':'#fff5a7')
    }
   }
  }
 }
 if(p.shine>0){
  for(let i=0;i<14;i++){
   const a=i*PI/7,r=15+28*(1-p.shine);
   dot(ux+r*sin(a),uy+r*cos(a),2,'#ffe48e')
  }
 }
 c.restore()
}
const api={create,available,within,locate,find,switchMode,tick,beam};
if(typeof module!=='undefined')module.exports=api;else root.TideCompanion=api
})(globalThis);
